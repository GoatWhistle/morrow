import re

from psycopg import AsyncConnection, OperationalError
from psycopg.errors import UndefinedTable
from psycopg.rows import DictRow
from psycopg_pool import AsyncConnectionPool

from app.domain.errors import CatalogUnavailable
from app.repository.postgres.catalog_queries import (
    CATEGORY_SQL,
    EXACT_SQL,
    KNOWLEDGE_SQL,
    OFFER_SQL,
    SEARCH_SQL,
)
from app.repository.postgres.catalog_result import group_offers, map_offer
from app.repository.postgres.shelf_queries import (
    FEATURED_SQL,
    SHELF_EXACT_SQL,
    SHELF_SEARCH_SQL,
    VENDOR_SHELF_SQL,
)

STOPWORDS = {
    "a",
    "an",
    "and",
    "at",
    "for",
    "i",
    "in",
    "need",
    "of",
    "on",
    "the",
    "to",
    "want",
    "with",
    "в",
    "для",
    "есть",
    "и",
    "как",
    "купить",
    "ли",
    "мне",
    "можно",
    "на",
    "найди",
    "найти",
    "надо",
    "нужен",
    "нужна",
    "нужны",
    "нужно",
    "подбери",
    "по",
    "помоги",
    "про",
    "с",
    "у",
    "хочу",
    "что",
    "это",
    "сколько",
    "цена",
    "цену",
    "стоит",
    "лицензия",
    "лицензию",
    "месяцев",
    "месяц",
    "месяца",
    "год",
    "года",
    "лет",
    "пользователей",
    "станций",
    "узлов",
}


class PostgresCatalog:
    def __init__(self, pool: AsyncConnectionPool[AsyncConnection[DictRow]]) -> None:
        self._pool = pool

    async def list_offers(self, query: str) -> list[dict[str, object]]:
        try:
            async with self._pool.connection(timeout=3) as connection:
                await connection.execute(
                    "SET TRANSACTION ISOLATION LEVEL REPEATABLE READ, READ ONLY"
                )
                active = await connection.execute("SELECT snapshot_id FROM catalog_active")
                snapshot = await active.fetchone()
                if snapshot is None:
                    raise CatalogUnavailable()
                snapshot_id = snapshot["snapshot_id"]
                if query:
                    result = await connection.execute(
                        SHELF_EXACT_SQL, {"snapshot": snapshot_id, "query": query}
                    )
                    rows = await result.fetchall()
                    tokens = re.findall(r"[^\W_]+", query.casefold())[:12]
                    if not rows and tokens:
                        terms = " & ".join(f"{term}:*" for term in tokens)
                        result = await connection.execute(
                            SHELF_SEARCH_SQL, {"snapshot": snapshot_id, "terms": terms}
                        )
                        rows = await result.fetchall()
                else:
                    result = await connection.execute(FEATURED_SQL, (snapshot_id,))
                    rows = await result.fetchall()
                    if not rows:
                        result = await connection.execute(
                            VENDOR_SHELF_SQL, {"snapshot": snapshot_id}
                        )
                        rows = await result.fetchall()
        except (OperationalError, UndefinedTable) as exc:
            raise CatalogUnavailable() from exc
        return [map_offer(row, {}) for row in rows]

    async def get_offer(self, offer_id: str) -> dict[str, object] | None:
        async with self._pool.connection() as connection:
            cursor = await connection.execute(OFFER_SQL, (offer_id,))
            row = await cursor.fetchone()
        return map_offer(row, {}) if row is not None else None

    async def search(
        self,
        query: str,
        requirements: dict[str, str | int],
        category: str | None = None,
    ) -> dict[str, object]:
        request = query.strip()
        lookup = re.sub(r"^(?:sku|артикул|id)\s*[:#]?\s*", "", request, flags=re.IGNORECASE)
        href = direct_url(lookup)
        tokens = search_terms(request)
        async with self._pool.connection() as connection:
            if category and not request:
                result = await connection.execute(CATEGORY_SQL, (category,))
                return group_offers(await result.fetchall(), requirements, False)
            result = await connection.execute(EXACT_SQL, {"lookup": lookup, "url": href})
            rows = await result.fetchall() if lookup else []
            if not rows and tokens and not href:
                result = await connection.execute(
                    SEARCH_SQL, {"terms": " | ".join(tokens), "query": " ".join(tokens)}
                )
                rows = await result.fetchall()
        return group_offers(rows, requirements, bool(request))

    async def search_knowledge(
        self, query: str, family_key: str, edition: str | None = None
    ) -> list[dict[str, str]]:
        tokens = search_terms(query)
        if not tokens:
            return []
        async with self._pool.connection() as connection:
            result = await connection.execute(
                KNOWLEDGE_SQL,
                {
                    "terms": " | ".join(tokens),
                    "family_key": family_key.casefold(),
                    "edition": (edition or "").casefold(),
                },
            )
            rows = await result.fetchall()
        return [
            {key: str(row[key]) for key in ("id", "text", "url", "title")}
            | ({"edition": str(row["edition"])} if row["edition"] else {})
            for row in rows
        ]


def direct_url(query: str) -> str:
    match = re.search(r"https?://store\.softline\.ru/[^\s?#]+", query, re.IGNORECASE)
    return match[0].rstrip(").,;/") + "/" if match else ""


def search_terms(query: str) -> list[str]:
    tokens = re.findall(r"[^\W_]+", query[:300].casefold())
    return list(
        dict.fromkeys(token for token in tokens if not token.isdecimal() and token not in STOPWORDS)
    )[:12]
