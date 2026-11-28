import json
from time import perf_counter

import httpx
from jsonschema import Draft202012Validator, ValidationError

from app.domain.errors import ModelFailure
from app.domain.inference import Completion, StructuredRequest, Usage


class DeepSeekModel:
    def __init__(
        self,
        base_url: str,
        api_key: str,
        model: str,
        *,
        transport: httpx.AsyncBaseTransport | None = None,
    ) -> None:
        self._model = model
        self._client = httpx.AsyncClient(
            base_url=base_url.rstrip("/") + "/",
            headers={"Authorization": f"Bearer {api_key}"},
            timeout=15,
            transport=transport,
        )

    async def complete(self, request: StructuredRequest) -> Completion:
        instructions = (
            request.system
            + "\nReturn one JSON object matching this schema:\n"
            + json.dumps(request.schema, ensure_ascii=False)
        )
        started = perf_counter()
        try:
            response = await self._client.post(
                "chat/completions",
                json={
                    "model": self._model,
                    "messages": [
                        {"role": "system", "content": instructions},
                        {"role": "user", "content": request.prompt},
                    ],
                    "response_format": {"type": "json_object"},
                    "reasoning_effort": "none",
                    "max_tokens": 2048,
                },
            )
            response.raise_for_status()
            payload = response.json()
            choice = payload["choices"][0]
            if choice["finish_reason"] != "stop":
                raise ModelFailure("DeepSeek returned an incomplete answer")
            output = json.loads(choice["message"]["content"])
            if not isinstance(output, dict):
                raise ModelFailure("DeepSeek returned a non-object answer")
            Draft202012Validator(request.schema).validate(output)
            counts = payload.get("usage")
            if not isinstance(counts, dict):
                counts = {}
            usage = Usage(
                model=payload.get("model") or self._model,
                duration_ms=round((perf_counter() - started) * 1000),
                input_tokens=counts.get("prompt_tokens"),
                output_tokens=counts.get("completion_tokens"),
            )
        except (
            httpx.HTTPError,
            ValueError,
            KeyError,
            IndexError,
            TypeError,
            ValidationError,
        ) as exc:
            raise ModelFailure("DeepSeek request failed") from exc
        return Completion(output, usage)

    async def aclose(self) -> None:
        await self._client.aclose()
