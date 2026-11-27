import json
from time import monotonic

import httpx

from app.domain.errors import ModelFailure
from app.domain.inference import Completion, StructuredRequest, Usage


class ResponsesModel:
    def __init__(self, url: str, key: str | None, model: str) -> None:
        self._model = model
        self._client = httpx.AsyncClient(
            base_url=f"{url.rstrip('/')}/",
            headers={"Authorization": f"Bearer {key}"} if key else {},
            timeout=15.0,
        )

    async def aclose(self) -> None:
        await self._client.aclose()

    async def complete(self, request: StructuredRequest) -> Completion:
        start = monotonic()
        try:
            response = await self._client.post(
                "responses",
                json={
                    "model": self._model,
                    "instructions": request.system,
                    "input": request.prompt,
                    "store": False,
                    "text": {
                        "format": {
                            "type": "json_schema",
                            "name": "consultation_action",
                            "schema": request.schema,
                            "strict": True,
                        }
                    },
                },
            )
            response.raise_for_status()
            body = response.json()
            output_text = next(
                item["text"]
                for output in body["output"]
                if output["type"] == "message"
                for item in output["content"]
                if item["type"] == "output_text"
            )
            output = json.loads(output_text)
            if not isinstance(output, dict) or body.get("status") != "completed":
                raise ValueError
            usage = body.get("usage")
            input_tokens = usage.get("input_tokens") if isinstance(usage, dict) else None
            output_tokens = usage.get("output_tokens") if isinstance(usage, dict) else None
        except (httpx.HTTPError, ValueError, KeyError, StopIteration, TypeError) as exc:
            raise ModelFailure() from exc
        return Completion(
            output,
            Usage(
                model=self._model,
                duration_ms=int((monotonic() - start) * 1000),
                input_tokens=input_tokens if type(input_tokens) is int else None,
                output_tokens=output_tokens if type(output_tokens) is int else None,
            ),
        )
