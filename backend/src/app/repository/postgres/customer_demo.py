from psycopg import AsyncConnection
from psycopg.rows import DictRow

from app.usecase.customer_accounts import DEMO_ACCOUNT

SEED_ACCOUNT_SQL = """
INSERT INTO customer_account (id)
SELECT %s WHERE EXISTS (
    SELECT 1 FROM catalog_active a JOIN catalog_offer o ON o.snapshot_id = a.snapshot_id
    WHERE o.offer_id = '5064' AND 20 = ANY(o.quantities)
)
ON CONFLICT DO NOTHING
"""
SEED_PURCHASES_SQL = """
INSERT INTO customer_purchase (
    account_id, offer_id, family_key, product, category, edition, quantity, quantity_unit, expires_on
)
SELECT c.id, o.offer_id, o.family_key, coalesce(demo.product, o.family),
       coalesce(o.category, demo.category), o.edition, demo.quantity,
       o.quantity_unit, (now() AT TIME ZONE 'UTC')::date + demo.days
FROM (VALUES ('5064', 20, 30, 'Kaspersky Total Security для бизнеса', 'endpoint_security'),
             ('19579', 50, 60, NULL, NULL)) AS demo(offer_id, quantity, days, product, category)
JOIN catalog_offer o ON o.offer_id = demo.offer_id AND demo.quantity = ANY(o.quantities)
JOIN catalog_active a ON a.snapshot_id = o.snapshot_id
JOIN customer_account c ON c.id = %s
ON CONFLICT DO NOTHING
"""


async def seed_demo_customer(connection: AsyncConnection[DictRow]) -> bool:
    await connection.execute(SEED_ACCOUNT_SQL, (DEMO_ACCOUNT,))
    await connection.execute(SEED_PURCHASES_SQL, (DEMO_ACCOUNT,))
    row = await (
        await connection.execute("SELECT id FROM customer_account WHERE id = %s", (DEMO_ACCOUNT,))
    ).fetchone()
    return row is not None
