import argparse
import json
from collections import Counter, defaultdict
from datetime import UTC, datetime
from hashlib import sha256
from http.client import HTTPConnection, HTTPException
from ipaddress import ip_address
from pathlib import Path
from time import perf_counter
from urllib.parse import urlsplit
from uuid import uuid4

from consultation_checks import JsonObject, check_turn
from consultation_feed import Feed, load_feed

CASES_PATH = Path(__file__).with_suffix(".json")
DEFAULT_FEED = Path(__file__).resolve().parents[2] / "data" / "Mindbox.yml.gz.xml"
KNOWLEDGE_URLS = {
    "https://pro32.com/ru/business/pro32-antivirus/endpoint-security/",
    "https://static.pro32.com/docs/PRO32_ENDPOINT%20SECURITY_ADMIN_MANUAL.pdf",
    "https://help.mdaemon.com/mdaemon/en/",
    "https://help.mdaemon.com/MDaemon/en/activesync--server.html",
}
TARGET_SCORE = 20


class BenchmarkTarget:
    def __init__(self, base_url: str) -> None:
        parsed = urlsplit(base_url)
        host = parsed.hostname
        if (
            parsed.scheme != "http"
            or not host
            or parsed.path not in {"", "/"}
            or parsed.query
            or parsed.fragment
            or parsed.username
            or (host != "localhost" and not ip_address(host).is_loopback)
        ):
            raise ValueError("Use a loopback HTTP base URL, such as http://127.0.0.1:8000")
        self.host = host
        self.port = parsed.port or 80

    def request(self, path: str, payload: JsonObject | None = None) -> JsonObject:
        connection = HTTPConnection(self.host, self.port, timeout=25)
        try:
            if payload is None:
                connection.request("GET", path)
            else:
                connection.request(
                    "POST",
                    path,
                    body=json.dumps(payload, ensure_ascii=False).encode(),
                    headers={"Content-Type": "application/json"},
                )
            response = connection.getresponse()
            content = response.read()
            if response.status != 200:
                raise ValueError(f"{path}: HTTP {response.status}")
            result = json.loads(content)
            if not isinstance(result, dict):
                raise TypeError(f"{path}: response is not a JSON object")
            return result
        finally:
            connection.close()


def run_case(
    target: BenchmarkTarget, case: JsonObject, feed: Feed, trusted_urls: set[str]
) -> JsonObject:
    errors: list[str] = []
    factual_errors: list[str] = []
    turns = case["turns"]
    assert isinstance(turns, list)
    session_id: str | None = None
    last_payload: JsonObject | None = None
    last_result: JsonObject | None = None
    expected_offers = sum(
        turn["kinds"] == ["recommend"] and len(turn.get("offer_ids", [])) == 1 for turn in turns
    )
    matched_offers = 0
    started = perf_counter()
    for index, turn in enumerate(turns, start=1):
        payload = {
            "message": turn["message"],
            "locale": "ru",
            "turn_id": str(uuid4()),
            "session_id": session_id,
        }
        try:
            result = target.request("/api/v1/consultations/turns", payload)
            next_session = result.get("session_id")
            if not isinstance(next_session, str) or (
                session_id is not None and next_session != session_id
            ):
                raise ValueError("session_id missing or changed within the case")
            session_id = next_session
            if result.get("turn_id") != payload["turn_id"]:
                raise ValueError("response turn_id does not match its request")
        except (ValueError, TypeError, OSError, HTTPException) as exc:
            errors.append(f"turn {index}: {exc}")
            break
        behavior, factual = check_turn(turn, result, feed, trusted_urls)
        errors.extend(f"turn {index}: {item}" for item in behavior)
        factual_errors.extend(f"turn {index}: {item}" for item in factual)
        if turn["kinds"] == ["recommend"] and len(turn.get("offer_ids", [])) == 1:
            offer = result.get("offer")
            if result.get("kind") == "recommend" and isinstance(offer, dict):
                matched_offers += int(offer.get("offer_id") == turn["offer_ids"][0])
        last_payload, last_result = payload, result
    if case.get("replay_last") and last_payload and not errors:
        try:
            if target.request("/api/v1/consultations/turns", last_payload) != last_result:
                errors.append("replaying the same turn did not return the stored response")
        except (ValueError, TypeError, OSError, HTTPException) as exc:
            errors.append(f"turn replay: {exc}")
    return {
        "id": case["id"],
        "group": case["group"],
        "passed": not errors and not factual_errors,
        "errors": errors,
        "factual_errors": factual_errors,
        "duration_ms": round((perf_counter() - started) * 1000),
        "expected_offers": expected_offers,
        "matched_offers": matched_offers,
    }


def evaluate(target: BenchmarkTarget, feed: Feed) -> JsonObject:
    target.request("/api/v1/health")
    cases_content = CASES_PATH.read_bytes()
    cases = json.loads(cases_content)
    groups: defaultdict[str, Counter[str]] = defaultdict(Counter)
    trusted_urls = {offer.url for offer in feed.offers.values() if offer.url} | KNOWLEDGE_URLS
    results = []
    passed = 0
    factual_errors = expected_offer_count = matched_offer_count = 0
    for case in cases:
        result = run_case(target, case, feed, trusted_urls)
        results.append(result)
        groups[case["group"]].update(cases=1, passed=int(bool(result["passed"])))
        if result["passed"]:
            passed += 1
        facts = result["factual_errors"]
        assert isinstance(facts, list)
        factual_errors += len(facts)
        expected, matched = result["expected_offers"], result["matched_offers"]
        assert isinstance(expected, int) and isinstance(matched, int)
        expected_offer_count += expected
        matched_offer_count += matched
    return {
        "run_at": datetime.now(UTC).isoformat(),
        "feed_sha256": feed.sha256,
        "cases_sha256": sha256(cases_content).hexdigest(),
        "feed_snapshot_at": feed.snapshot_at,
        "cases": len(results),
        "passed": passed,
        "factual_errors": factual_errors,
        "target_score": TARGET_SCORE,
        "expected_offers": expected_offer_count,
        "matched_offers": matched_offer_count,
        "accepted": passed >= TARGET_SCORE and not factual_errors,
        "groups": groups,
        "results": results,
    }


def main() -> int:
    parser = argparse.ArgumentParser(description="Evaluate a consultation stand.")
    parser.add_argument("--base-url", default="http://127.0.0.1:8000")
    parser.add_argument("--feed", type=Path, default=DEFAULT_FEED)
    parser.add_argument("--report", type=Path)
    args = parser.parse_args()
    try:
        target = BenchmarkTarget(args.base_url)
        report = evaluate(target, load_feed(args.feed))
    except (ValueError, TypeError, OSError, HTTPException) as exc:
        parser.exit(2, f"Benchmark unavailable: {exc}\n")
    text = json.dumps(report, ensure_ascii=False, indent=2) + "\n"
    if args.report:
        args.report.write_text(text, encoding="utf-8")
    else:
        print(text, end="")
    return 0 if report["accepted"] else 1


if __name__ == "__main__":
    raise SystemExit(main())
