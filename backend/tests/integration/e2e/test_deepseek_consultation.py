import json
import os
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from uuid import uuid4

import pytest
from fastapi.testclient import TestClient

from app.main import create_app
from app.settings import Settings


@pytest.mark.skipif(
    not os.environ.get("MANAGER_TEST_DATABASE_URL"),
    reason="Requires a migrated database with the demo catalog",
)
def test_deepseek_turn_reads_catalog_and_returns_price_source() -> None:
    requests: list[str] = []

    class Gateway(BaseHTTPRequestHandler):
        def do_POST(self) -> None:
            assert self.path == "/v1/chat/completions"
            assert self.headers["Authorization"] == "Bearer fixture"
            body = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
            assert body["model"] == "deepseek-flash"
            requests.append(body["messages"][1]["content"])
            if len(requests) == 1:
                output = {
                    "new_task": True,
                    "question_resolved": False,
                    "requirement_updates": [],
                    "action": {"type": "tool", "name": "get_offer", "offer_id": "19579"},
                }
            else:
                assert "offer:19579:price_rub" in requests[-1]
                output = {"action": {"type": "answer", "evidence_ids": ["offer:19579:price_rub"]}}
            data = json.dumps(
                {
                    "choices": [
                        {"finish_reason": "stop", "message": {"content": json.dumps(output)}}
                    ],
                    "model": "deepseek-flash",
                }
            ).encode()
            self.send_response(200)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(data)))
            self.end_headers()
            self.wfile.write(data)

    with ThreadingHTTPServer(("127.0.0.1", 0), Gateway) as gateway:
        server = Thread(target=gateway.serve_forever, daemon=True)
        server.start()
        try:
            settings = Settings(
                database_url=os.environ["MANAGER_TEST_DATABASE_URL"],
                deepseek_base_url=f"http://127.0.0.1:{gateway.server_port}/v1",
                deepseek_api_key="fixture",
            )
            with TestClient(create_app(settings)) as client:
                response = client.post(
                    "/api/v1/consultations/turns",
                    json={"message": "Сколько стоит позиция 19579?", "turn_id": str(uuid4())},
                )
            assert response.status_code == 200
            answer = response.json()
            assert answer["kind"] == "answer"
            assert answer["offer"]["offer_id"] == "19579"
            assert answer["claims"][0]["sources"][0]["url"] == answer["offer"]["url"]
            assert len(requests) == 2
        finally:
            gateway.shutdown()
            server.join()
