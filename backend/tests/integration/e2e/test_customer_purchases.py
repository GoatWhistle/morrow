import json
import os
from unittest.mock import patch
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.domain.inference import Completion, StructuredRequest, Usage
from app.main import create_app
from app.settings import Settings

SESSION = "/api/v1/customer/session"
TURNS = "/api/v1/consultations/turns"


class RenewalFixture:
    def __init__(self) -> None:
        self.prompts: list[dict[str, object]] = []

    async def complete(self, request: StructuredRequest) -> Completion:
        prompt = json.loads(request.prompt)
        self.prompts.append(prompt)
        assert "customer_login_id" not in prompt["dialogue"]
        tools = prompt["tool_results"]
        action: dict[str, object]
        updates: list[dict[str, object]] = []
        if "customer_purchases" not in prompt:
            action = {
                "type": "ask_question",
                "field": "product",
                "question": "Какой антивирус вы используете?",
                "options": [],
            }
        elif not tools:
            license = next(
                p for p in prompt["customer_purchases"] if p["category"] == "endpoint_security"
            )
            assert license["quantity"] == 20
            assert license["renewal_type"] == "renewal"
            values = {k: license[k] for k in ("family_key", "quantity", "quantity_unit", "edition")}
            values["purchase_type"] = license["renewal_type"]
            updates = [{"field": k, "value": v} for k, v in values.items() if v is not None]
            action = {
                "type": "tool",
                "name": "search_catalog",
                "query": license["product"],
                "category": None,
            }
        elif len(tools) == 1:
            action = {"type": "tool", "name": "get_offer", "offer_id": "5032"}
        else:
            action = {
                "type": "recommend",
                "offer_id": "5032",
                "reason_fact_ids": ["offer:5032:purchase_type", "offer:5032:quantity"],
            }
        return Completion(
            {
                "new_task": False,
                "question_resolved": False,
                "requirement_updates": updates,
                "action": action,
            },
            Usage("fixture"),
        )


@pytest.mark.skipif(
    not os.environ.get("CUSTOMER_TEST_DATABASE_URL"),
    reason="The customer journey needs a database with applied migrations and demo data",
)
def test_signed_in_customer_gets_catalog_renewal_and_isolated_dialogue() -> None:
    fixture = RenewalFixture()
    with patch("app.main.build_language_model", return_value=fixture):
        app = create_app(Settings(database_url=os.environ["CUSTOMER_TEST_DATABASE_URL"]))
    message = "Что делать с антивирусом?"
    with TestClient(app) as client:
        assert client.get(SESSION).json() == {"demo_available": True, "session_id": None}
        guest = client.post(TURNS, json={"turn_id": str(uuid4()), "message": message})
        assert guest.json()["kind"] == "clarify"

        login = client.post(SESSION)
        assert login.is_success
        assert "HttpOnly" in login.headers["Set-Cookie"]
        assert client.get(SESSION).json() == login.json()
        token = client.cookies.get("morrow_customer")
        assert token is not None
        request = {"turn_id": str(uuid4()), "message": message}
        result = client.post(TURNS, json=request)
        assert result.is_success, result.text
        assert result.json()["offer"]["purchase_type"] == "renewal"
        assert result.json()["offer"]["vendor_code"] == "KL4869RANFR"
        assert result.json()["offer"]["quantity"] == 20
        assert token not in json.dumps(fixture.prompts)
        assert client.post(TURNS, json=request).json() == result.json()

        continuation = {
            **request,
            "session_id": result.json()["session_id"],
            "turn_id": str(uuid4()),
        }
        assert client.delete(SESSION).json()["session_id"] is None
        assert client.post(TURNS, json=continuation).status_code == 404
        assert client.post(TURNS, json=request).status_code == 409
        client.cookies.set("morrow_customer", token)
        assert client.get(SESSION).json()["session_id"] is None
        guest_again = client.post(TURNS, json={"turn_id": str(uuid4()), "message": message})
        assert guest_again.json()["kind"] == "clarify"
        client.cookies.clear()
        assert client.post(SESSION).is_success
        assert client.post(TURNS, json=continuation).status_code == 404
