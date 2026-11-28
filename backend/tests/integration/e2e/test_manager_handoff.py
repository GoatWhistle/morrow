import json
import os
from unittest.mock import patch
from uuid import uuid4

import pytest
from fastapi import FastAPI
from fastapi.testclient import TestClient
from psycopg import connect

from app.domain.inference import Completion, StructuredRequest, Usage
from app.main import create_app
from app.settings import Settings

TEST_KEY = "morrow-integration-key"


class ClarificationFixture:
    async def complete(self, request: StructuredRequest) -> Completion:
        prompt = json.loads(request.prompt)
        if prompt["dialogue"]["pending_field"] is None:
            action = {
                "type": "ask_question",
                "field": "other",
                "question": "Какая задача у команды?",
                "options": [],
            }
        else:
            action = {"type": "handoff", "reason": "unclear_request"}
        return Completion(
            {
                "new_task": False,
                "question_resolved": False,
                "requirement_updates": [],
                "action": action,
            },
            Usage("fixture"),
        )


class RejectedRecommendationFixture:
    def __init__(self) -> None:
        self.feedback: list[str | None] = []

    async def complete(self, request: StructuredRequest) -> Completion:
        self.feedback.append(json.loads(request.prompt).get("validation_feedback"))
        return Completion(
            {
                "new_task": False,
                "question_resolved": False,
                "requirement_updates": [],
                "action": {"type": "recommend", "offer_id": "399155", "reason_fact_ids": []},
            },
            Usage("fixture"),
        )


def create_test_app(model: ClarificationFixture | RejectedRecommendationFixture) -> FastAPI:
    database = os.environ["MANAGER_TEST_DATABASE_URL"]
    with patch("app.main.build_language_model", return_value=model):
        return create_app(Settings(database_url=database, manager_access_key=TEST_KEY))


@pytest.mark.skipif(
    not os.environ.get("MANAGER_TEST_DATABASE_URL"),
    reason="The manager journey needs MANAGER_TEST_DATABASE_URL with applied migrations",
)
@pytest.mark.parametrize("profile", ["guest", "signed_in", "legacy"])
def test_buyer_is_transferred_and_receives_manager_reply(profile: str) -> None:
    signed_in = profile != "guest"
    manager = "/api/v1/manager/tickets"
    turns = "/api/v1/consultations/turns"
    handoff = "/api/v1/consultations/handoff"
    access = {"Authorization": f"Bearer {TEST_KEY}"}
    with TestClient(create_test_app(ClarificationFixture())) as client:
        if signed_in:
            assert client.post("/api/v1/customer/session").is_success
        first = client.post(
            turns, json={"turn_id": str(uuid4()), "message": "Нужно что-то для команды."}
        )
        assert first.status_code == 200
        assert first.json()["kind"] == "clarify"
        session = first.json()["session_id"]
        continuation = {
            "session_id": session,
            "turn_id": str(uuid4()),
            "message": "Я не знаю, как объяснить задачу.",
        }
        transfer = client.post(turns, json=continuation)
        assert transfer.status_code == 200
        assert transfer.json()["handoff_reason"] == "unclear_request"
        assert client.post(turns, json=continuation).json() == transfer.json()
        assert client.get(manager).status_code == 401
        assert client.get(f"{manager}/{session}").status_code == 401
        assert (
            client.get(handoff, headers={"X-Consultation-Session": str(uuid4())}).status_code == 404
        )
        queue = client.get(manager, headers=access).json()
        assert sum(ticket["session_id"] == session for ticket in queue) == 1
        if profile == "legacy":
            with connect(os.environ["MANAGER_TEST_DATABASE_URL"]) as conn:
                conn.execute(
                    "UPDATE manager_ticket SET context = context - 'customer_purchases' "
                    "WHERE session_id = %s",
                    (session,),
                )
        details = client.get(f"{manager}/{session}", headers=access).json()
        assert details["summary"]["request"] == continuation["message"]
        assert details["context"]["history"][1]["text"] == "Какая задача у команды?"
        context = details["context"]
        assert context["signed_in"] is signed_in
        assert "customer_login_id" not in context
        if signed_in:
            assert {item["offer_id"] for item in context["customer_purchases"]} >= {"5064"}
        else:
            assert context["customer_purchases"] is None
        headers = {"X-Consultation-Session": session}
        assert client.get(handoff, headers=headers).json() == {"status": "waiting", "messages": []}
        blocked = client.post(turns, json={**continuation, "turn_id": str(uuid4())})
        assert blocked.status_code == 409 and blocked.json()["code"] == "managed_dialogue"
        reply = {"message_id": str(uuid4()), "text": "Подскажите, сколько у вас сотрудников?"}
        assert (
            client.post(f"{manager}/{session}/messages", headers=access, json=reply).status_code
            == 409
        )
        joined = client.post(f"{manager}/{session}/join", headers=access)
        assert joined.json()["summary"]["status"] == "active"
        buyer = {"message_id": str(uuid4()), "text": "В команде 12 человек."}
        assert client.post(f"{handoff}/messages", headers=headers, json=buyer).status_code == 200
        published = client.post(f"{manager}/{session}/messages", headers=access, json=reply)
        assert published.status_code == 200
        assert (
            client.post(f"{manager}/{session}/messages", headers=access, json=reply).json()
            == published.json()
        )
        messages = client.get(handoff, headers=headers).json()["messages"]
        assert [(m["role"], m["text"]) for m in messages] == [
            ("customer", buyer["text"]),
            ("manager", reply["text"]),
        ]
        closed = client.post(f"{manager}/{session}/close", headers=access)
        assert closed.json()["summary"]["status"] == "closed"
        assert (
            client.post(
                f"{handoff}/messages", headers=headers, json={**buyer, "message_id": str(uuid4())}
            ).status_code
            == 409
        )
        if signed_in:
            assert client.delete("/api/v1/customer/session").is_success
            saved_context = client.get(f"{manager}/{session}", headers=access).json()["context"]
            expected = None if profile == "legacy" else context["customer_purchases"]
            assert saved_context["customer_purchases"] == expected
            assert client.get(handoff, headers=headers).status_code == 404
            assert client.post("/api/v1/customer/session").is_success
            assert client.get(handoff, headers=headers).status_code == 404


@pytest.mark.skipif(
    not os.environ.get("MANAGER_TEST_DATABASE_URL"),
    reason="The manager journey needs MANAGER_TEST_DATABASE_URL with applied migrations",
)
def test_repeated_unverified_recommendation_transfers_the_original_question() -> None:
    model = RejectedRecommendationFixture()
    turns = "/api/v1/consultations/turns"
    access = {"Authorization": f"Bearer {TEST_KEY}"}
    question = "Какой базовый антивирус подойдёт для 50 компьютеров с Windows на год?"
    request = {"turn_id": str(uuid4()), "message": question}
    with TestClient(create_test_app(model)) as client:
        transfer = client.post(turns, json=request)
        assert transfer.status_code == 200
        assert transfer.json()["kind"] == "handoff"
        assert transfer.json()["handoff_reason"] == "insufficient_knowledge"
        assert client.post(turns, json=request).json() == transfer.json()
        assert model.feedback == [None, "Unknown or missing evidence"]
        session = transfer.json()["session_id"]
        ticket = client.get(f"/api/v1/manager/tickets/{session}", headers=access)
        assert ticket.status_code == 200
        assert ticket.json()["summary"]["request"] == question
