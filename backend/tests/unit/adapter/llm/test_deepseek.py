import json

import httpx
import pytest

from app.adapter.llm.deepseek import DeepSeekModel
from app.domain.errors import ModelFailure
from app.domain.inference import StructuredRequest
from app.usecase.agent_actions import SCHEMA

REQUEST = StructuredRequest("Choose a consultation action.", "Find a license.", SCHEMA)
OUTPUT = {
    "new_task": True,
    "question_resolved": False,
    "requirement_updates": [],
    "action": {"type": "tool", "name": "search_catalog", "query": "MDaemon", "category": None},
}


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.mark.anyio
async def test_gateway_receives_schema_and_returns_validated_action_and_usage() -> None:
    def reply(request: httpx.Request) -> httpx.Response:
        assert request.url == "https://gateway.example/v1/chat/completions"
        assert request.headers["Authorization"] == "Bearer test-key"
        body = json.loads(request.content)
        assert body["model"] == "deployment"
        assert body["response_format"] == {"type": "json_object"}
        assert body["messages"][1] == {"role": "user", "content": REQUEST.prompt}
        assert json.loads(body["messages"][0]["content"].split("schema:\n")[1]) == REQUEST.schema
        return httpx.Response(
            200,
            json={
                "model": "served-model",
                "choices": [{"finish_reason": "stop", "message": {"content": json.dumps(OUTPUT)}}],
                "usage": {"prompt_tokens": 100, "completion_tokens": 30},
            },
        )

    model = DeepSeekModel(
        "https://gateway.example/v1/",
        "test-key",
        "deployment",
        transport=httpx.MockTransport(reply),
    )
    try:
        completion = await model.complete(REQUEST)
        assert completion.output == OUTPUT
        assert completion.usage.model == "served-model"
        assert (completion.usage.input_tokens, completion.usage.output_tokens) == (100, 30)
    finally:
        await model.aclose()


@pytest.mark.anyio
@pytest.mark.parametrize(
    ("status", "reason", "content"),
    [
        (429, "stop", ""),
        (200, "stop", "  "),
        (200, "stop", "{}"),
        (200, "length", json.dumps(OUTPUT)),
        (200, "stop", '["wrong type"]'),
    ],
)
async def test_error_or_incomplete_action_fails_the_turn(
    status: int, reason: str, content: str
) -> None:
    def reply(request: httpx.Request) -> httpx.Response:
        return httpx.Response(
            status, json={"choices": [{"finish_reason": reason, "message": {"content": content}}]}
        )

    model = DeepSeekModel(
        "https://gateway.example", "test-key", "deployment", transport=httpx.MockTransport(reply)
    )
    try:
        with pytest.raises(ModelFailure):
            await model.complete(REQUEST)
    finally:
        await model.aclose()
