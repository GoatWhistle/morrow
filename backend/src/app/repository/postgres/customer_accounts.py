from psycopg import AsyncConnection
from psycopg.rows import DictRow
from psycopg_pool import AsyncConnectionPool

from app.usecase.customer_accounts import CustomerLogin, Purchase

ACCOUNT_SQL = "SELECT id FROM customer_account WHERE id = %s"
LOGIN_SQL = """
INSERT INTO customer_login (account_id, token_hash, expires_at)
SELECT id, %s, now() + make_interval(secs => %s) FROM customer_account WHERE id = %s
RETURNING id, account_id
"""
FIND_SQL = """
SELECT id, account_id FROM customer_login WHERE token_hash = %s AND expires_at > now()
"""
FIND_BY_ID_SQL = "SELECT id, account_id FROM customer_login WHERE id = %s"
PURCHASES_SQL = """
SELECT offer_id, family_key, product, category, edition, quantity, quantity_unit, expires_on
FROM customer_purchase WHERE account_id = %s
ORDER BY expires_on DESC, offer_id LIMIT 8
"""


def login_from(row: DictRow | None) -> CustomerLogin | None:
    return None if row is None else CustomerLogin(id=str(row["id"]), account_id=row["account_id"])


class PostgresCustomerStore:
    def __init__(self, pool: AsyncConnectionPool[AsyncConnection[DictRow]]) -> None:
        self._pool = pool

    async def account_exists(self, account_id: str) -> bool:
        async with self._pool.connection() as conn:
            return await (await conn.execute(ACCOUNT_SQL, (account_id,))).fetchone() is not None

    async def begin(self, account_id: str, token_hash: str, max_age: int) -> CustomerLogin | None:
        async with self._pool.connection() as conn, conn.transaction():
            await conn.execute("DELETE FROM customer_login WHERE expires_at <= now()")
            row = await (
                await conn.execute(LOGIN_SQL, (token_hash, max_age, account_id))
            ).fetchone()
        return login_from(row)

    async def find(self, token_hash: str) -> CustomerLogin | None:
        async with self._pool.connection() as conn:
            row = await (await conn.execute(FIND_SQL, (token_hash,))).fetchone()
        return login_from(row)

    async def find_by_id(self, login_id: str) -> CustomerLogin | None:
        async with self._pool.connection() as conn:
            row = await (await conn.execute(FIND_BY_ID_SQL, (login_id,))).fetchone()
        return login_from(row)

    async def end(self, token_hash: str) -> None:
        async with self._pool.connection() as conn:
            await conn.execute("DELETE FROM customer_login WHERE token_hash = %s", (token_hash,))

    async def purchases(self, account_id: str) -> list[Purchase]:
        async with self._pool.connection() as conn:
            rows = await (await conn.execute(PURCHASES_SQL, (account_id,))).fetchall()
        return [Purchase(**row) for row in rows]
