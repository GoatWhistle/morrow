from typing import cast

from psycopg import AsyncConnection
from psycopg.rows import DictRow
from psycopg.types.json import Jsonb
from psycopg_pool import AsyncConnectionPool

from app.domain.errors import DialogueConflict
from app.usecase.consultation_types import Dialogue


class PostgresDialogues:
    def __init__(self, pool: AsyncConnectionPool[AsyncConnection[DictRow]]) -> None:
        self._pool = pool

    async def get(self, session_id: str) -> tuple[int, Dialogue] | None:
        async with self._pool.connection() as conn:
            row = await (
                await conn.execute(
                    "SELECT revision, state FROM consultation_session WHERE id = %s",
                    (session_id,),
                )
            ).fetchone()
        if row is None:
            return None
        return int(row["revision"]), Dialogue(**row["state"])

    async def replay(self, turn_id: str, fingerprint: str) -> dict[str, object] | None:
        async with self._pool.connection() as conn:
            row = await (
                await conn.execute(
                    "SELECT fingerprint, response FROM consultation_turn WHERE id = %s",
                    (turn_id,),
                )
            ).fetchone()
        return self._response(row, fingerprint)

    @staticmethod
    def _response(row: DictRow | None, fingerprint: str) -> dict[str, object] | None:
        if row is None:
            return None
        if row["fingerprint"] != fingerprint:
            raise DialogueConflict()
        return cast(dict[str, object], row["response"])

    async def save(
        self,
        session_id: str,
        revision: int,
        dialogue: Dialogue,
        turn_id: str,
        fingerprint: str,
        response: dict[str, object],
    ) -> dict[str, object]:
        async with self._pool.connection() as conn, conn.transaction():
            await conn.execute("SELECT pg_advisory_xact_lock(hashtextextended(%s, 0))", (turn_id,))
            row = await (
                await conn.execute(
                    "SELECT fingerprint, response FROM consultation_turn WHERE id = %s",
                    (turn_id,),
                )
            ).fetchone()
            replay = self._response(row, fingerprint)
            if replay is not None:
                return replay
            state = Jsonb(dialogue.snapshot())
            if revision == 0:
                await conn.execute(
                    "INSERT INTO consultation_session (id, revision, state) VALUES (%s, 1, %s)",
                    (session_id, state),
                )
            else:
                changed = await conn.execute(
                    """UPDATE consultation_session SET state = %s, revision = revision + 1
                       WHERE id = %s AND revision = %s""",
                    (state, session_id, revision),
                )
                if changed.rowcount != 1:
                    raise DialogueConflict()
            if dialogue.handoff_reason is not None:
                await conn.execute(
                    """INSERT INTO manager_ticket (session_id, reason, request, context)
                       VALUES (%s, %s, %s, %s)""",
                    (session_id, dialogue.handoff_reason, dialogue.history[-2]["text"], state),
                )
            await conn.execute(
                """INSERT INTO consultation_turn (id, session_id, fingerprint, response)
                   VALUES (%s, %s, %s, %s)""",
                (turn_id, session_id, fingerprint, Jsonb(response)),
            )
        return response
