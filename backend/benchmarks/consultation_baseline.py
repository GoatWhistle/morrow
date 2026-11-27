import json
import os
import re
from pathlib import Path

from psycopg import Connection, connect
from psycopg.rows import TupleRow

CASES_PATH = Path(__file__).with_name("consultations.json")
ACTIVE_SNAPSHOT = """
    SELECT s.source_sha256, s.snapshot_at
    FROM catalog_active a
    JOIN catalog_snapshot s ON s.id = a.snapshot_id
"""
RANK_FIRST = """
    SELECT o.offer_id
    FROM catalog_active a
    JOIN catalog_offer o ON o.snapshot_id = a.snapshot_id
    CROSS JOIN websearch_to_tsquery('simple', %s) AS query
    WHERE o.document @@ query
    ORDER BY ts_rank(o.document, query) DESC, o.offer_id
    LIMIT 1
"""


def evaluate(connection: Connection[TupleRow]) -> list[dict[str, object]]:
    cases = json.loads(CASES_PATH.read_text(encoding="utf-8"))
    results = []
    for case in cases:
        messages = []
        for index, turn in enumerate(case["turns"], start=1):
            messages.append(turn["message"])
            expected = turn.get("offer_ids", [])
            if turn["kinds"] != ["recommend"] or len(expected) != 1:
                continue
            terms = dict.fromkeys(
                term
                for term in re.findall(r"[\w-]+", " ".join(messages).casefold())
                if len(term) > 2 or term.isdecimal()
            )
            result = connection.execute(RANK_FIRST, (" OR ".join(terms),)).fetchone()
            actual = result[0] if result else None
            results.append(
                {
                    "case": case["id"],
                    "turn": index,
                    "expected": expected[0],
                    "actual": actual,
                    "matched": actual == expected[0],
                }
            )
    return results


def main() -> None:
    database_url = os.environ.get("DATABASE_URL")
    if not database_url:
        raise SystemExit("DATABASE_URL is required for the read-only PostgreSQL baseline")
    with connect(database_url, options="-c default_transaction_read_only=on") as connection:
        snapshot = connection.execute(ACTIVE_SNAPSHOT).fetchone()
        if snapshot is None:
            raise SystemExit("No active catalog snapshot")
        results = evaluate(connection)
    print(
        json.dumps(
            {
                "feed_sha256": snapshot[0],
                "feed_snapshot_at": snapshot[1].isoformat(),
                "expected_offers": len(results),
                "matched_offers": sum(item["matched"] is True for item in results),
                "results": results,
            },
            ensure_ascii=False,
            indent=2,
        )
    )


if __name__ == "__main__":
    main()
