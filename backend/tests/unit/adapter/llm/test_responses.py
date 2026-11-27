import json

import httpx
import pytest

from app.adapter.llm.responses import ResponsesModel
from app.domain.errors import ModelFailure
from app.domain.inference import StructuredRequest


@pytest.fixture
def anyio_backend() -> str:
    return "asyncio"


@pytest.mark.anyio
@pytest.mark.parametrize("status", [200, 429])
async def test_responses_schema_and_failure(status: int) -> None:
    model = ResponsesModel("https://example.com/v1", "test-token", "test-model")
    await model.aclose()

    def response(request: httpx.Request) -> httpx.Response:
        assert request.url.path == "/v1/responses"
        assert request.headers["Authorization"] == "Bearer test-token"
        payload = json.loads(request.content)
        assert payload["store"] is False
        assert payload["text"]["format"]["schema"] == {"type": "object"}
        return httpx.Response(
            status,
            json={
                "status": "completed",
                "output": [
                    {
                        "type": "message",
                        "content": [
                            {"type": "output_text", "text": '{"action":{"type":"no_match"}}'},
                        ],
                    }
                ],
                "usage": {"input_tokens": 12, "output_tokens": 5},
            },
        )

    async with httpx.AsyncClient(
        base_url="https://example.com/v1/",
        headers={"Authorization": "Bearer test-token"},
        transport=httpx.MockTransport(response),
    ) as client:
        model._client = client
        request = StructuredRequest("system", "message", {"type": "object"})
        if status == 429:
            with pytest.raises(ModelFailure):
                await model.complete(request)
        else:
            result = await model.complete(request)
            assert result.output == {"action": {"type": "no_match"}}
            assert result.usage.input_tokens == 12
