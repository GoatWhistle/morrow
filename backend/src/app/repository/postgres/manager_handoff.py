from typing import cast

from psycopg import AsyncConnection
from psycopg.rows import DictRow
from psycopg_pool import AsyncConnectionPool

from app.domain.errors import DialogueConflict, DialogueMissing
from app.usecase.manager_handoff import (
    ChatMessage,
    HandoffReason,
    MessageRole,
    Ticket,
    TicketStatus,
    TicketSummary,
)

TICKET_FIELDS = "session_id, reason, status, request, created_at"
TICKET_SQL = f"SELECT {TICKET_FIELDS}, context FROM manager_ticket WHERE session_id = %s"
QUEUE_SQL = f"""
SELECT {TICKET_FIELDS} FROM manager_ticket
WHERE status <> 'closed'
ORDER BY CASE status WHEN 'waiting' THEN 0 ELSE 1 END, created_at, session_id
"""
MESSAGES_SQL = """
SELECT message_id, role, text, created_at
FROM manager_message WHERE session_id = %s ORDER BY sequence
"""


def summary(row: DictRow) -> TicketSummary:
    return TicketSummary(
        str(row["session_id"]),
        cast(HandoffReason, row["reason"]),
        cast(TicketStatus, row["status"]),
        row["request"],
        row["created_at"],
    )


async def ticket(conn: AsyncConnection[DictRow], session_id: str, *, lock: bool = False) -> DictRow:
    query = TICKET_SQL + " FOR UPDATE" if lock else TICKET_SQL + " FOR SHARE"
    row = await (await conn.execute(query, (session_id,))).fetchone()
    if row is None:
        raise DialogueMissing()
    return row


async def thread(conn: AsyncConnection[DictRow], row: DictRow) -> Ticket:
    messages = await (await conn.execute(MESSAGES_SQL, (row["session_id"],))).fetchall()
    return Ticket(
        summary(row),
        row["context"],
        [
            ChatMessage(
                str(m["message_id"]), cast(MessageRole, m["role"]), m["text"], m["created_at"]
            )
            for m in messages
        ],
    )


class PostgresHandoffs:
    def __init__(self, pool: AsyncConnectionPool[AsyncConnection[DictRow]]) -> None:
        self._pool = pool

    async def queue(self) -> list[TicketSummary]:
        async with self._pool.connection() as conn:
            rows = await (await conn.execute(QUEUE_SQL)).fetchall()
            return [summary(row) for row in rows]

    async def get(self, session_id: str) -> Ticket:
        async with self._pool.connection() as conn:
            return await thread(conn, await ticket(conn, session_id))

    async def move(self, session_id: str, old: TicketStatus, new: TicketStatus) -> Ticket:
        async with self._pool.connection() as conn, conn.transaction():
            row = await ticket(conn, session_id, lock=True)
            if row["status"] == new:
                return await thread(conn, row)
            if row["status"] != old:
                raise DialogueConflict()
            await conn.execute(
                "UPDATE manager_ticket SET status = %s WHERE session_id = %s",
                (new, session_id),
            )
            row["status"] = new
            return await thread(conn, row)

    async def append(
        self, session_id: str, message_id: str, role: MessageRole, text: str
    ) -> Ticket:
        async with self._pool.connection() as conn, conn.transaction():
            row = await ticket(conn, session_id, lock=True)
            sent = await (
                await conn.execute(
                    "SELECT role, text FROM manager_message WHERE session_id = %s AND message_id = %s",
                    (session_id, message_id),
                )
            ).fetchone()
            if sent is not None:
                if sent["role"] != role or sent["text"] != text:
                    raise DialogueConflict()
                return await thread(conn, row)
            if row["status"] == "closed" or (role == "manager" and row["status"] != "active"):
                raise DialogueConflict()
            await conn.execute(
                "INSERT INTO manager_message (session_id, message_id, role, text) VALUES (%s, %s, %s, %s)",
                (session_id, message_id, role, text),
            )
            return await thread(conn, row)
