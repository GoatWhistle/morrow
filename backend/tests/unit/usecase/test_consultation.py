import json

import pytest

from app.domain.inference import Completion, StructuredRequest, Usage
from app.usecase.consultation_actions import TurnEvidence
from app.usecase.consultation_agent import AgentTurn
from app.usecase.consultation_types import Dialogue, Requirements


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


class ReferenceCatalog:
    def __init__(self, *candidate_ids: str) -> None:
        self.searches: list[tuple[str, Requirements, str | None]] = []
        self.candidate_ids = candidate_ids

    async def search(
        self, query: str, requirements: Requirements, category: str | None = None
    ) -> dict[str, object]:
        self.searches.append((query, requirements.copy(), category))
        offers = [await self.get_offer(offer_id) for offer_id in self.candidate_ids]
        return {"families": [{"variants": offers}], "alternatives": []}

    async def get_offer(self, offer_id: str) -> dict[str, object] | None:
        return {
            "offer_id": offer_id,
            "family_key": "mdaemon",
            "name": f"MDaemon {offer_id}",
            "url": f"https://example.com/mdaemon/{offer_id}",
            "price_rub": "1000" if offer_id == "19590" else "1500",
            "term_months": 12,
            "available": False,
        }

    async def search_knowledge(
        self, query: str, family_key: str, edition: str | None = None
    ) -> list[dict[str, str]]:
        assert family_key == "pro32-endpoint"
        return [
            {
                "id": "app_control",
                "text": "Advanced includes application control.",
                "title": "PRO32",
                "url": "https://pro32.com/",
            }
        ]


class ReferenceModel:
    def __init__(self, *outputs: dict[str, object]) -> None:
        self._outputs = iter(outputs)
        self.prompts: list[dict[str, object]] = []
        self.required_fields: list[list[str]] = []

    async def complete(self, request: StructuredRequest) -> Completion:
        self.prompts.append(json.loads(request.prompt))
        self.required_fields.append(request.schema["required"])
        return Completion(next(self._outputs), Usage("test"))


def output(
    action: dict[str, object],
    *,
    new_task: bool = False,
    question_resolved: bool = False,
    **updates: str | int | None,
) -> dict[str, object]:
    return {
        "new_task": new_task,
        "question_resolved": question_resolved,
        "requirement_updates": [{"field": key, "value": value} for key, value in updates.items()],
        "action": action,
    }


@pytest.mark.anyio
@pytest.mark.parametrize("evidence_id", ["knowledge:app_control", "knowledge:fabricated"])
async def test_answer_displays_the_selected_knowledge_excerpt(evidence_id: str) -> None:
    model = ReferenceModel(
        output(
            {
                "type": "tool",
                "name": "search_knowledge",
                "family_key": "pro32-endpoint",
                "query": "application control",
                "edition": None,
            }
        ),
        output({"type": "answer", "evidence_ids": [evidence_id]}),
    )
    agent = AgentTurn(ReferenceCatalog(), model)
    if evidence_id != "knowledge:app_control":
        with pytest.raises(ValueError, match="Unknown or missing evidence"):
            await agent.run(Dialogue(), "Compare PRO32 editions", "en", TurnEvidence())
    else:
        answer = await agent.run(Dialogue(), "Compare PRO32 editions", "en", TurnEvidence())
        assert answer.kind == "answer"
        assert answer.claims[0].text == "Advanced includes application control."
        assert answer.claims[0].sources == [{"title": "PRO32", "url": "https://pro32.com/"}]


@pytest.mark.anyio
async def test_model_interprets_context_and_supplies_question_options() -> None:
    dialogue = Dialogue(
        requirements={"quantity": 50, "quantity_unit": "user", "purchase_type": "renewal"},
        selected_offer_id="19590",
        pending_field="quantity",
        pending_options=["Пятьдесят", "Три четверти сотни"],
    )
    model = ReferenceModel(
        output(
            {
                "type": "ask_question",
                "field": "purchase_type",
                "question": "Что сделать с действующими лицензиями?",
                "options": ["Купить заново", "Пока не знаю"],
            },
            quantity=75,
            purchase_type=None,
            other_constraints="Продление исключено",
        )
    )
    message = "Второй вариант. С продлением пока отбой."
    result = await AgentTurn(ReferenceCatalog(), model).run(dialogue, message, "ru", TurnEvidence())
    assert model.prompts[0]["message"] == message
    prompt_dialogue = model.prompts[0]["dialogue"]
    assert isinstance(prompt_dialogue, dict)
    assert prompt_dialogue["pending_options"] == ["Пятьдесят", "Три четверти сотни"]
    assert dialogue.requirements == {
        "quantity": 75,
        "quantity_unit": "user",
        "other_constraints": "Продление исключено",
    }
    assert dialogue.selected_offer_id is None
    assert result.message == "Что сделать с действующими лицензиями?"
    assert result.question is not None
    assert result.question.options == dialogue.pending_options == ["Купить заново", "Пока не знаю"]


@pytest.mark.anyio
async def test_independent_request_clears_previous_constraints_before_calling_catalog() -> None:
    catalog = ReferenceCatalog()
    dialogue = Dialogue(
        requirements={"product": "MDaemon", "quantity": 50},
        category="mail_server",
        pending_field="term_months",
        pending_options=["12 месяцев"],
        selected_offer_id="19590",
        candidate_offer_ids=["19590"],
    )
    model = ReferenceModel(
        output(
            {"type": "tool", "name": "search_catalog", "query": "Microsoft 365", "category": None},
            new_task=True,
            product="Microsoft 365",
        ),
        {"action": {"type": "no_match", "message": "Уточните редакцию Microsoft 365."}},
    )
    result = await AgentTurn(catalog, model).run(
        dialogue, "А теперь офисный пакет от Microsoft.", "ru", TurnEvidence()
    )
    assert catalog.searches == [("Microsoft 365", {"product": "Microsoft 365"}, None)]
    assert "requirement_updates" in model.required_fields[0]
    assert model.required_fields[1] == ["action"]
    assert dialogue.category is None
    assert dialogue.selected_offer_id is None
    assert dialogue.pending_options == []
    assert dialogue.candidate_offer_ids == []
    assert result.kind == "no_match"


@pytest.mark.anyio
@pytest.mark.parametrize(
    ("ids", "expected_card"),
    [
        (["offer:19590:term_months"], "19590"),
        (["offer:19579:price_rub"], "19579"),
        (["offer:19590:price_rub", "offer:19579:price_rub"], None),
    ],
)
async def test_offer_answer_card_matches_the_facts(
    ids: list[str], expected_card: str | None
) -> None:
    model = ReferenceModel(
        output({"type": "tool", "name": "get_offer", "offer_id": "19590"}, question_resolved=True),
        output({"type": "tool", "name": "get_offer", "offer_id": "19579"}),
        output({"type": "answer", "evidence_ids": ids}),
    )
    dialogue = Dialogue(
        selected_offer_id="19590", pending_field="purchase_type", pending_options=["Продление"]
    )
    answer = await AgentTurn(ReferenceCatalog(), model).run(
        dialogue, "Сначала хочу сравнить условия.", "ru", TurnEvidence()
    )
    assert (answer.offer["offer_id"] if answer.offer else None) == expected_card
    assert dialogue.selected_offer_id == "19590"
    assert dialogue.pending_field is None and dialogue.pending_options == []
    if expected_card == "19579":
        assert answer.claims[0].text == "Цена по каталогу — 1500 ₽."


@pytest.mark.anyio
@pytest.mark.parametrize(
    ("candidate_id", "months", "valid"),
    [("19579", 12, False), ("19590", 24, False), ("19590", 12, True)],
)
async def test_recommendation_requires_a_current_compatible_candidate(
    candidate_id: str, months: int, valid: bool
) -> None:
    model = ReferenceModel(
        output(
            {"type": "tool", "name": "search_catalog", "query": candidate_id, "category": None},
            term_months=months,
        ),
        output({"type": "tool", "name": "get_offer", "offer_id": "19590"}),
        output(
            {
                "type": "recommend",
                "offer_id": "19590",
                "reason_fact_ids": ["offer:19590:term_months"],
            }
        ),
    )
    agent = AgentTurn(ReferenceCatalog(candidate_id), model)
    dialogue = Dialogue(candidate_offer_ids=["19590"])
    if not valid:
        with pytest.raises(ValueError, match="Unverified recommendation"):
            await agent.run(dialogue, "Подберите лицензию", "ru", TurnEvidence())
    else:
        result = await agent.run(dialogue, "Подберите лицензию", "ru", TurnEvidence())
        assert result.offer is not None and result.offer["offer_id"] == "19590"


@pytest.mark.anyio
@pytest.mark.parametrize("value", [0, -1, "50"])
async def test_model_quantity_must_be_a_positive_integer(value: int | str) -> None:
    model = ReferenceModel(output({"type": "reply", "message": "Got it."}, quantity=value))
    agent = AgentTurn(ReferenceCatalog(), model)
    with pytest.raises(ValueError, match="Invalid numeric requirement"):
        await agent.run(Dialogue(), "Zero", "en", TurnEvidence())


@pytest.mark.anyio
@pytest.mark.parametrize("reason", ["unclear_request", "insufficient_knowledge"])
async def test_configured_agent_can_transfer_a_dialogue(reason: str) -> None:
    model = ReferenceModel(output({"type": "handoff", "reason": reason}))
    dialogue = Dialogue(pending_field="feature", pending_options=["Блокировка"])
    result = await AgentTurn(ReferenceCatalog(), model, handoff=True).run(
        dialogue, "Мне нужна помощь с выбором", "ru", TurnEvidence()
    )
    assert result.kind == "handoff" and result.handoff_reason == reason
    assert dialogue.handoff_reason == reason
    assert dialogue.pending_field is None and dialogue.pending_options == []
