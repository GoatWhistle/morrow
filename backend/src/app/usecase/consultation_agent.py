import asyncio
import json
from dataclasses import dataclass, field

from app.domain.inference import StructuredRequest, Usage
from app.usecase.agent_actions import (
    NEXT_ACTION_SCHEMA,
    QUESTION_FIELDS,
    SCHEMA,
    SYSTEM,
    apply_update,
    bounded_text,
    ids_from,
)
from app.usecase.consultation_tools import (
    Offer,
    compatible,
    identifier,
    offer_card,
    offer_facts,
    offer_for_quantity,
    offers_in,
    source_from,
)
from app.usecase.consultation_types import Catalog, Claim, Dialogue, Locale, Question, Result
from app.usecase.interface import LanguageModel

type Action = dict[str, object]


@dataclass(frozen=True, slots=True)
class Evidence:
    claim: Claim
    offer_id: str | None = None


@dataclass
class TurnEvidence:
    context: list[dict[str, object]] = field(default_factory=list)
    claims: dict[str, Evidence] = field(default_factory=dict)
    offers: dict[str, Offer] = field(default_factory=dict)
    candidates: set[str] = field(default_factory=set)
    usages: list[Usage] = field(default_factory=list)

    def resolve(self, raw: object) -> list[Evidence]:
        ids = ids_from(raw)
        if not ids or any(key not in self.claims for key in ids):
            raise ValueError("Unknown or missing evidence")
        return [self.claims[key] for key in dict.fromkeys(ids)]


class AgentTurn:
    def __init__(self, catalog: Catalog, model: LanguageModel, timeout_s: float = 15) -> None:
        self._catalog = catalog
        self._model = model
        self._timeout_s = timeout_s

    async def run(
        self, dialogue: Dialogue, message: str, locale: Locale, evidence: TurnEvidence
    ) -> Result:
        calls: set[str] = set()
        async with asyncio.timeout(self._timeout_s):
            for step in range(4):
                completion = await self._model.complete(
                    StructuredRequest(
                        SYSTEM,
                        json.dumps(
                            {
                                "locale": locale,
                                "message": message,
                                "dialogue": dialogue.snapshot(),
                                "tool_results": evidence.context,
                            },
                            ensure_ascii=False,
                        ),
                        SCHEMA if step == 0 else NEXT_ACTION_SCHEMA,
                    )
                )
                evidence.usages.append(completion.usage)
                if step == 0:
                    apply_update(
                        dialogue,
                        completion.output.get("new_task"),
                        completion.output.get("question_resolved"),
                        completion.output.get("requirement_updates"),
                    )
                elif (
                    completion.output.get("new_task", False) is not False
                    or completion.output.get("question_resolved", False) is not False
                    or completion.output.get("requirement_updates", []) != []
                ):
                    raise ValueError("Dialogue update after first action")
                action = completion.output.get("action")
                if not isinstance(action, dict):
                    raise TypeError("Invalid action")
                if action.get("type") != "tool":
                    return await self._finish(action, dialogue, locale, evidence)
                if step == 3:
                    break
                call = json.dumps(action, sort_keys=True)
                if call not in calls:
                    result = await self._call(action, dialogue, locale, evidence)
                    calls.add(call)
                    evidence.context.append({"tool": action["name"], "result": result})
        raise ValueError("Tool budget exhausted")

    async def _call(
        self, action: Action, dialogue: Dialogue, locale: Locale, evidence: TurnEvidence
    ) -> object:
        match action.get("name"):
            case "search_catalog":
                query = optional_text(action.get("query"), limit=220)
                category = optional_text(action.get("category"), limit=80)
                if query is None and category is None:
                    raise ValueError("Catalog query or category required")
                result = await self._catalog.search(query or "", dialogue.requirements, category)
                dialogue.category = category
                dialogue.candidate_offer_ids = [identifier(offer) for offer in offers_in(result)]
                evidence.candidates = set(dialogue.candidate_offer_ids)
                return result
            case "get_offer":
                offer_id = bounded_text(action.get("offer_id"), limit=60)
                offer = await self._catalog.get_offer(offer_id)
                if offer is None:
                    return None
                offer = offer_for_quantity(offer, dialogue)
                facts, claims = offer_facts(offer, locale)
                evidence.offers[offer_id] = offer
                evidence.claims.update(
                    {key: Evidence(claim, offer_id) for key, claim in claims.items()}
                )
                return {"offer": offer, "facts": facts}
            case "search_knowledge":
                query = bounded_text(action.get("query"), limit=220)
                family_key = bounded_text(action.get("family_key"), limit=150)
                edition = optional_text(action.get("edition"), limit=100)
                fragments = await self._catalog.search_knowledge(query, family_key, edition)
                results = []
                for fragment in fragments:
                    key = f"knowledge:{fragment['id']}"
                    source = source_from(fragment["title"], fragment["url"])
                    evidence.claims[key] = Evidence(Claim(fragment["text"], [source]))
                    results.append({**fragment, "id": key})
                return results
            case _:
                raise ValueError("Unknown tool")

    async def _finish(
        self, action: Action, dialogue: Dialogue, locale: Locale, evidence: TurnEvidence
    ) -> Result:
        match action.get("type"):
            case "ask_question":
                field = action.get("field")
                if not isinstance(field, str) or field not in QUESTION_FIELDS:
                    raise ValueError("Unknown question field")
                options = list(
                    dict.fromkeys(
                        bounded_text(option, limit=70)
                        for option in ids_from(action.get("options"), limit=4)
                    )
                )
                question = bounded_text(action.get("question"), limit=300)
                dialogue.pending_field = field
                dialogue.pending_options = options
                return Result("clarify", question, question=Question(field, options))
            case "recommend":
                offer_id = bounded_text(action.get("offer_id"), limit=60)
                offer = evidence.offers.get(offer_id)
                references = evidence.resolve(action.get("reason_fact_ids"))
                if (
                    offer is None
                    or offer_id not in evidence.candidates
                    or not compatible(offer, dialogue)
                    or any(reference.offer_id != offer_id for reference in references)
                ):
                    raise ValueError("Unverified recommendation")
                return offer_card(dialogue, offer, locale, [ref.claim for ref in references])
            case "answer":
                references = evidence.resolve(action.get("evidence_ids"))
                subjects = {ref.offer_id for ref in references if ref.offer_id is not None}
                offer = None
                if len(subjects) == 1:
                    offer = evidence.offers[next(iter(subjects))]
                elif not subjects and dialogue.selected_offer_id:
                    selected = await self._catalog.get_offer(dialogue.selected_offer_id)
                    if selected is not None:
                        offer = offer_for_quantity(selected, dialogue)
                return Result("answer", "", [ref.claim for ref in references], offer)
            case "reply":
                return Result("answer", bounded_text(action.get("message"), limit=460))
            case "no_match":
                dialogue.clear_question()
                dialogue.selected_offer_id = None
                return Result("no_match", bounded_text(action.get("message"), limit=460))
            case _:
                raise ValueError("Unknown action")


def optional_text(value: object, *, limit: int) -> str | None:
    return None if value is None else bounded_text(value, limit=limit)
