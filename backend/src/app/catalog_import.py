import argparse
import asyncio
import hashlib
import json
import math
import os
import sys
from collections.abc import Iterator
from datetime import datetime
from itertools import batched
from pathlib import Path
from tempfile import TemporaryDirectory
from typing import cast
from urllib.parse import urlsplit
from xml.etree.ElementTree import ParseError

import httpx
from psycopg import AsyncConnection
from psycopg import Error as PostgresError
from psycopg.rows import DictRow, dict_row
from psycopg.types.json import Jsonb

from app.adapter.catalog.feed import FeedOffer, read_feed
from app.repository.postgres.customer_demo import seed_demo_customer

DATA = Path(__file__).resolve().with_name("catalog_data")
DEMO = DATA / "demo.yml.xml"
COPY_SQL = """
COPY catalog_offer (
    snapshot_id, offer_id, name, vendor, vendor_code, url, group_id, family_key, family,
    search_aliases, category_id, category_title, category, edition, quantities, quantity_unit,
    term_months, purchase_type, platform, price_rub, available, description, parameters, features
) FROM STDIN
"""
ACTIVE_SQL = """
SELECT s.id, s.source_sha256, s.snapshot_at, s.is_demo
FROM catalog_active a JOIN catalog_snapshot s ON s.id = a.snapshot_id
"""
ACTIVATE_SQL = """
INSERT INTO catalog_active (snapshot_id) VALUES (%s)
ON CONFLICT (singleton) DO UPDATE SET snapshot_id = EXCLUDED.snapshot_id
"""
KNOWLEDGE_SQL = """
INSERT INTO catalog_knowledge (id, family_key, edition, title, text, url, search_terms)
VALUES (%(id)s, %(family_key)s, %(edition)s, %(title)s, %(text)s, %(url)s, %(search_terms)s)
ON CONFLICT (id) DO UPDATE SET
    family_key = EXCLUDED.family_key, edition = EXCLUDED.edition, title = EXCLUDED.title,
    text = EXCLUDED.text, url = EXCLUDED.url, search_terms = EXCLUDED.search_terms
"""


def feed_hash(path: Path) -> str:
    with path.open("rb") as input_file:
        return hashlib.file_digest(input_file, "sha256").hexdigest()


def copy_values(snapshot_id: int, offer: FeedOffer) -> tuple[object, ...]:
    return (
        snapshot_id,
        offer.offer_id,
        offer.name,
        offer.vendor,
        offer.vendor_code,
        offer.url,
        offer.group_id,
        offer.family_key,
        offer.family,
        offer.search_aliases,
        offer.category_id,
        offer.category_title,
        offer.category,
        offer.edition,
        list(offer.quantities),
        offer.quantity_unit,
        offer.term_months,
        offer.purchase_type,
        offer.platform,
        offer.price_rub,
        offer.available,
        offer.description,
        Jsonb(offer.parameters),
        list(offer.features),
    )


async def publish_feed(path: Path, dsn: str) -> str:
    source_hash = feed_hash(path)
    stream = read_feed(path)
    snapshot_at = next(stream)
    assert isinstance(snapshot_at, datetime)
    is_demo = path.resolve() == DEMO
    try:
        async with await AsyncConnection.connect(dsn, row_factory=dict_row) as connection:
            await connection.execute("SELECT pg_advisory_xact_lock(81130621)")
            await seed_knowledge(connection)
            current = await (await connection.execute(ACTIVE_SQL)).fetchone()
            if current and (
                current["source_sha256"] == source_hash
                or (not current["is_demo"] and (is_demo or current["snapshot_at"] > snapshot_at))
            ):
                return "Catalog snapshot already current"
            result = await connection.execute(
                "INSERT INTO catalog_snapshot (source_sha256, snapshot_at, is_demo) "
                "VALUES (%s, %s, %s) RETURNING id",
                (source_hash, snapshot_at, is_demo),
            )
            row = await result.fetchone()
            assert row is not None
            snapshot_id = cast(int, row["id"])
            count = await copy_offers(connection, snapshot_id, cast(Iterator[FeedOffer], stream))
            if not count:
                raise ValueError("YML catalog contains no offers")
            await connection.execute(ACTIVATE_SQL, (snapshot_id,))
            if current:
                await connection.execute(
                    "DELETE FROM catalog_snapshot WHERE id = %s", (current["id"],)
                )
    finally:
        stream.close()
    return f"Published {count} offers, snapshot {snapshot_at.isoformat()}"


async def copy_offers(
    connection: AsyncConnection[DictRow], snapshot_id: int, stream: Iterator[FeedOffer]
) -> int:
    count = 0
    async with connection.cursor() as cursor, cursor.copy(COPY_SQL) as writer:
        for batch in batched(stream, 1000):
            for offer in batch:
                await writer.write_row(copy_values(snapshot_id, offer))
            count += len(batch)
    return count


async def seed_knowledge(connection: AsyncConnection[DictRow]) -> None:
    records = json.loads((DATA / "knowledge.json").read_text(encoding="utf-8"))
    async with connection.cursor() as cursor:
        await cursor.executemany(KNOWLEDGE_SQL, records)


async def prepare_demo_customer(dsn: str) -> bool:
    async with await AsyncConnection.connect(dsn, row_factory=dict_row) as connection:
        return await seed_demo_customer(connection)


async def refresh(url: str, dsn: str) -> str:
    if urlsplit(url).scheme != "https":
        raise ValueError("CATALOG_FEED_URL must use HTTPS")
    with TemporaryDirectory(prefix="softline-feed-") as folder:
        file = Path(folder) / "catalog"
        async with (
            httpx.AsyncClient(timeout=httpx.Timeout(60.0, connect=15.0)) as client,
            client.stream("GET", url) as response,
        ):
            response.raise_for_status()
            with file.open("wb") as output:
                async for chunk in response.aiter_bytes():
                    output.write(chunk)
        return await publish_feed(file, dsn)


async def watch(url: str, dsn: str, seconds: float) -> None:
    while True:
        await asyncio.sleep(seconds)
        try:
            print(await refresh(url, dsn), flush=True)
        except (httpx.HTTPError, OSError, PostgresError, ParseError, ValueError, KeyError) as error:
            print(f"Catalog refresh failed: {error}", file=sys.stderr, flush=True)


def main() -> None:
    parser = argparse.ArgumentParser(prog="python -m app.catalog_import")
    parser.add_argument("path", nargs="?", type=Path)
    mode = parser.add_mutually_exclusive_group()
    mode.add_argument("--bootstrap", action="store_true")
    mode.add_argument("--watch", action="store_true")
    mode.add_argument("--refresh", action="store_true")
    mode.add_argument("--seed-customer", action="store_true")
    args = parser.parse_args()
    dsn = os.environ.get("DATABASE_URL")
    if not dsn:
        parser.error("DATABASE_URL is required")
    if args.path and (args.bootstrap or args.watch or args.refresh or args.seed_customer):
        parser.error("Path and mode cannot be combined")
    if args.seed_customer:
        if not asyncio.run(prepare_demo_customer(dsn)):
            parser.error("Import a catalog containing demo offer 5064 before seeding the customer")
        print("Demo customer ready")
        return
    if args.watch or args.refresh:
        url = os.environ.get("CATALOG_FEED_URL")
        if not url:
            parser.error("CATALOG_FEED_URL is required")
        if args.watch:
            seconds = float(os.environ.get("CATALOG_REFRESH_SECONDS", "86400"))
            if not math.isfinite(seconds) or seconds < 1:
                parser.error("CATALOG_REFRESH_SECONDS must be at least 1")
            asyncio.run(watch(url, dsn, seconds))
        else:
            print(asyncio.run(refresh(url, dsn)))
        return
    path: Path | None = args.path
    if args.bootstrap:
        local = Path(os.environ.get("CATALOG_FEED_PATH", "/data/Mindbox.yml.gz.xml"))
        path = local if local.is_file() else DEMO
    if path is None:
        parser.error("Supply a local feed path or --bootstrap")
    print(asyncio.run(publish_feed(path, dsn)))
    if args.bootstrap and asyncio.run(prepare_demo_customer(dsn)):
        print("Demo customer ready")


if __name__ == "__main__":
    main()
