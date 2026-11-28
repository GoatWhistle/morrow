import json
from dataclasses import dataclass, field
from typing import Protocol

from app.domain.inference import Usage
from app.usecase.agent_actions import QUESTION_FIELDS, InvalidAgentAction, bounded_text, ids_from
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
from app.usecase.manager_handoff import HANDOFF_REASONS

type Action = dict[str, object]


@dataclass(frozen=True, slots=True)
class Evidence:
    claim: Claim
    offer_id: str | None = None


@dataclass
class TurnEvidence:
    customer_purchases: list[dict[str, object]] | None = None
    context: list[dict[str, object]] = field(default_factory=list)
    claims: dict[str, Evidence] = field(default_factory=dict)
    offers: dict[str, Offer] = field(default_factory=dict)
    candidates: set[str] = field(default_factory=set)
    usages: list[Usage] = field(default_factory=list)
    requests: int = 0

    def resolve(self, raw: object) -> list[Evidence]:
        ids = ids_from(raw)
        if not ids or any(key not in self.claims for key in ids):
            raise InvalidAgentAction("Unknown or missing evidence")
        return [self.claims[key] for key in dict.fromkeys(ids)]

    def prompt(
        self, dialogue: Dialogue, message: str, locale: Locale, feedback: str | None = None
    ) -> str:
        payload: dict[str, object] = {
            "locale": locale,
            "message": message,
            "dialogue": dialogue.prompt_context(),
            "tool_results": self.context,
        }
        if self.customer_purchases is not None:
            payload["customer_purchases"] = self.customer_purchases
        if feedback is not None:
            payload["validation_feedback"] = feedback
        return json.dumps(payload, ensure_ascii=False)


class ConsultationAgent(Protocol):
    async def run(
        self, dialogue: Dialogue, message: str, locale: Locale, evidence: TurnEvidence
    ) -> Result: ...


class TurnActions:
    def __init__(
        self,
        catalog: Catalog,
        dialogue: Dialogue,
        locale: Locale,
        evidence: TurnEvidence,
        *,
        handoff: bool,
    ) -> None:
        self._catalog = catalog
        self._dialogue = dialogue
        self._locale = locale
        self._evidence = evidence
        self._handoff = handoff

    async def call(self, action: Action) -> object:
        dialogue, locale, evidence = self._dialogue, self._locale, self._evidence
        match action.get("name"):
            case "search_catalog":
                query = optional_text(action.get("query"), limit=220)
                category = optional_text(action.get("category"), limit=80)
                if query is None and category is None:
                    raise InvalidAgentAction("Catalog query or category required")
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
                raise InvalidAgentAction("Unknown tool")

    async def finish(self, action: Action) -> Result:
        dialogue, locale, evidence = self._dialogue, self._locale, self._evidence
        match action.get("type"):
            case "ask_question":
                field = action.get("field")
                if not isinstance(field, str) or field not in QUESTION_FIELDS:
                    raise InvalidAgentAction("Unknown question field")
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
                    raise InvalidAgentAction("Unverified recommendation")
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
            case "handoff" if self._handoff:
                reason = action.get("reason")
                if reason not in HANDOFF_REASONS:
                    raise InvalidAgentAction("Unknown handoff reason")
                dialogue.clear_question()
                dialogue.handoff_reason = reason
                return Result("handoff", "", handoff_reason=dialogue.handoff_reason)
            case "no_match":
                message = bounded_text(action.get("message"), limit=460)
                dialogue.clear_question()
                dialogue.selected_offer_id = None
                return Result("no_match", message)
            case _:
                raise InvalidAgentAction("Unknown action")


def optional_text(value: object, *, limit: int) -> str | None:
    if value is None or (isinstance(value, str) and not value.strip()):
        return None
    return bounded_text(value, limit=limit)
