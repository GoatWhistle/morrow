import httpx2
from pydantic_ai.exceptions import UnexpectedModelBehavior
from pydantic_ai.messages import ModelRequest, ModelResponse
from pydantic_ai.models import ModelRequestParameters
from pydantic_ai.models.openai import OpenAIResponsesModel, OpenAIResponsesModelSettings
from pydantic_ai.providers.openai import OpenAIProvider
from pydantic_ai.settings import ModelSettings


async def _omit_authorization(request: httpx2.Request) -> None:
    request.headers.pop("Authorization", None)


class ResponsesModel(OpenAIResponsesModel):
    def __init__(
        self,
        url: str,
        key: str | None,
        model: str,
        *,
        transport: httpx2.AsyncBaseTransport | None = None,
    ) -> None:
        http_client = httpx2.AsyncClient(
            timeout=15.0,
            transport=transport,
            event_hooks={"request": [] if key else [_omit_authorization]},
        )
        super().__init__(
            model,
            provider=OpenAIProvider(
                base_url=f"{url.rstrip('/')}/", api_key=key or "unused", http_client=http_client
            ),
            settings=OpenAIResponsesModelSettings(
                openai_store=False,
                parallel_tool_calls=False,
                max_retries=0,
            ),
        )

    async def request(
        self,
        messages: list[ModelRequest | ModelResponse],
        model_settings: ModelSettings | None,
        model_request_parameters: ModelRequestParameters,
    ) -> ModelResponse:
        response = await super().request(messages, model_settings, model_request_parameters)
        if (response.provider_details or {}).get("finish_reason") != "completed":
            raise UnexpectedModelBehavior("Responses API did not complete the request")
        return response

    async def aclose(self) -> None:
        await self.client.close()
