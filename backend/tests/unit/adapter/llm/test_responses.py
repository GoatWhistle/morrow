import json
from typing import ClassVar

import httpx2
import pytest

from app.adapter.llm.pydantic_consultation import PydanticConsultationAgent
from app.adapter.llm.responses import ResponsesModel
from app.domain.errors import ModelFailure
from app.usecase.consultation_actions import TurnEvidence
from app.usecase.consultation_types import Dialogue, Requirements

UPDATE = {
    "new_task": True,
    "question_resolved": False,
    "requirement_updates": [{"field": "term_months", "value": 12}],
}


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


class CatalogFixture:
    offer: ClassVar[dict[str, object]] = {
        "offer_id": "19590",
        "family_key": "mdaemon",
        "name": "MDaemon",
        "url": "https://example.com/mdaemon",
        "price_rub": "1000",
        "term_months": 12,
        "available": True,
    }

    async def search(
        self, query: str, requirements: Requirements, category: str | None = None
    ) -> dict[str, object]:
        assert query == "MDaemon"
        assert requirements == {"term_months": 12}
        return {"families": [{"variants": [self.offer]}], "alternatives": []}

    async def get_offer(self, offer_id: str) -> dict[str, object] | None:
        return self.offer if offer_id == self.offer["offer_id"] else None

    async def search_knowledge(
        self, query: str, family_key: str, edition: str | None = None
    ) -> list[dict[str, str]]:
        raise AssertionError("Unexpected knowledge lookup")


def function_call(name: str, call_id: str, **arguments: object) -> dict[str, object]:
    return {
        "type": "function_call",
        "id": f"fc_{call_id}",
        "call_id": f"call_{call_id}",
        "name": name,
        "arguments": json.dumps(arguments),
        "status": "completed",
    }


def final_output(action: dict[str, object], update: dict[str, object] | None) -> dict[str, object]:
    return {
        "type": "message",
        "id": "msg_1",
        "role": "assistant",
        "status": "completed",
        "content": [
            {
                "type": "output_text",
                "text": json.dumps({"update": update, "action": action}),
                "annotations": [],
            }
        ],
    }


def model_response(
    step: int, output: dict[str, object], status: str = "completed"
) -> httpx2.Response:
    return httpx2.Response(
        200,
        json={
            "id": f"resp_{step}",
            "object": "response",
            "created_at": 1795798800,
            "model": "test-model",
            "status": status,
            "output": [output],
            "usage": {
                "input_tokens": 12,
                "output_tokens": 5,
                "total_tokens": 17,
                "input_tokens_details": {"cached_tokens": 0},
                "output_tokens_details": {"reasoning_tokens": 0},
            },
        },
    )


@pytest.mark.anyio
@pytest.mark.parametrize("fact_id", ["offer:19590:term_months", "offer:other:term_months"])
async def test_responses_calls_native_tools_and_checks_the_recommendation(fact_id: str) -> None:
    replies = [
        function_call("search_catalog", "1", update=UPDATE, query="MDaemon", category=None),
        function_call("get_offer", "2", update=None, offer_id="19590"),
        final_output(
            {"type": "recommend", "offer_id": "19590", "reason_fact_ids": [fact_id]}, None
        ),
    ]
    requests: list[dict[str, object]] = []

    def response(request: httpx2.Request) -> httpx2.Response:
        assert request.url.path == "/v1/responses"
        assert request.headers["Authorization"] == "Bearer test-token"
        payload = json.loads(request.content)
        assert payload["store"] is False
        assert payload["parallel_tool_calls"] is False
        assert "previous_response_id" not in payload
        assert payload["text"]["format"]["type"] == "json_schema"
        assert {tool["name"] for tool in payload["tools"]} == {
            "search_catalog",
            "get_offer",
            "search_knowledge",
        }
        index = len(requests)
        if index > 0:
            assert any(item.get("type") == "function_call_output" for item in payload["input"])
        requests.append(payload)
        return model_response(index, replies[index])

    model = ResponsesModel(
        "https://example.com/v1",
        "test-token",
        "test-model",
        transport=httpx2.MockTransport(response),
    )
    evidence = TurnEvidence()
    dialogue = Dialogue(requirements={"quantity": 50}, pending_field="quantity")
    agent = PydanticConsultationAgent(CatalogFixture(), model)
    try:
        if fact_id == "offer:19590:term_months":
            result = await agent.run(dialogue, "Подберите MDaemon", "ru", evidence)
            assert result.offer is not None and result.offer["offer_id"] == "19590"
            assert result.claims[0].sources[0]["url"] == "https://example.com/mdaemon"
            assert dialogue.pending_field is None
            assert evidence.requests == 3
            assert evidence.usages[0].input_tokens == 36
        else:
            with pytest.raises(ValueError, match="Unknown or missing evidence"):
                await agent.run(dialogue, "Подберите MDaemon", "ru", evidence)
        assert len(requests) == 3
    finally:
        await model.aclose()


@pytest.mark.anyio
@pytest.mark.parametrize("status", ["completed", "rate_limited", "incomplete", "failed"])
async def test_keyless_gateway_can_ask_a_question_or_return_model_failure(status: str) -> None:
    question: dict[str, object] = {
        "type": "ask_question",
        "field": "edition",
        "question": "Какая редакция?",
        "options": ["Pro"],
    }
    calls = 0

    def response(request: httpx2.Request) -> httpx2.Response:
        nonlocal calls
        calls += 1
        assert "Authorization" not in request.headers
        if status == "rate_limited":
            return httpx2.Response(429, json={"error": {"message": "Rate limit"}})
        return model_response(1, final_output(question, UPDATE), status)

    model = ResponsesModel(
        "https://example.com/v1", None, "test-model", transport=httpx2.MockTransport(response)
    )
    dialogue = Dialogue()
    agent = PydanticConsultationAgent(CatalogFixture(), model)
    try:
        if status != "completed":
            with pytest.raises(ModelFailure):
                await agent.run(dialogue, "Нужен MDaemon", "ru", TurnEvidence())
            assert dialogue.requirements == {}
        else:
            result = await agent.run(dialogue, "Нужен MDaemon", "ru", TurnEvidence())
            assert result.question is not None and result.question.options == ["Pro"]
            assert dialogue.pending_field == "edition"
        assert calls == 1
    finally:
        await model.aclose()


@pytest.mark.anyio
async def test_account_context_and_handoff_reach_the_responses_agent() -> None:
    purchases: list[dict[str, object]] = [{"product": "Test licence", "quantity": 20}]

    def response(request: httpx2.Request) -> httpx2.Response:
        payload = json.loads(request.content)
        model_input = json.dumps(payload["input"])
        assert "customer_purchases" in model_input
        assert "Test licence" in model_input
        assert "customer_login_id" not in model_input
        schema = payload["text"]["format"]["schema"]
        assert any(
            option["properties"]["type"]["const"] == "handoff"
            for option in schema["properties"]["action"]["anyOf"]
        )
        return model_response(
            1, final_output({"type": "handoff", "reason": "insufficient_knowledge"}, UPDATE)
        )

    model = ResponsesModel(
        "https://example.com/v1", None, "test-model", transport=httpx2.MockTransport(response)
    )
    dialogue = Dialogue(customer_login_id="private-login")
    try:
        agent = PydanticConsultationAgent(CatalogFixture(), model, handoff=True)
        result = await agent.run(
            dialogue, "I need current terms.", "en", TurnEvidence(customer_purchases=purchases)
        )
        assert result.kind == "handoff"
        assert dialogue.handoff_reason == "insufficient_knowledge"
    finally:
        await model.aclose()
