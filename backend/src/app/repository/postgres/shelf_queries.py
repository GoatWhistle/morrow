from app.repository.postgres.catalog_queries import COLUMNS

SHELF_ORDER = """
o.available DESC, (o.price_rub IS NOT NULL) DESC,
(o.purchase_type = 'new') DESC NULLS LAST, length(o.name), o.offer_id
"""

FEATURED_SQL = f"""
SELECT {COLUMNS}
FROM catalog_snapshot s
CROSS JOIN unnest(ARRAY[
    'kaspersky-endpoint', 'mdaemon', 'pro32-endpoint', 'communigate',
    'group:121231', 'group:11571', 'group:22268', 'group:4115',
    'group:173615', 'group:10914', 'group:42240', 'group:69241'
]) WITH ORDINALITY AS feature(family_key, position)
CROSS JOIN LATERAL (
    SELECT o.* FROM catalog_offer o
    WHERE o.snapshot_id = s.id AND o.family_key = feature.family_key
    ORDER BY {SHELF_ORDER} LIMIT 1
) o
WHERE s.id = %s
ORDER BY feature.position
"""

VENDOR_SHELF_SQL = f"""
WITH vendors AS (
    SELECT DISTINCT ON (coalesce(o.vendor, o.family_key)) o.offer_id, o.vendor
    FROM catalog_offer o WHERE o.snapshot_id = %(snapshot)s
    ORDER BY coalesce(o.vendor, o.family_key), {SHELF_ORDER}
)
SELECT {COLUMNS}
FROM catalog_snapshot s JOIN catalog_offer o ON s.id = o.snapshot_id
JOIN vendors v ON o.offer_id = v.offer_id
WHERE s.id = %(snapshot)s
ORDER BY o.available DESC, v.vendor NULLS LAST, o.offer_id
LIMIT 12
"""

SHELF_EXACT_SQL = f"""
SELECT {COLUMNS}
FROM catalog_snapshot s JOIN catalog_offer o ON s.id = o.snapshot_id
WHERE s.id = %(snapshot)s
  AND (o.offer_id = %(query)s OR lower(o.vendor_code) = lower(%(query)s))
ORDER BY (o.offer_id = %(query)s) DESC, {SHELF_ORDER}
LIMIT 12
"""

SHELF_SEARCH_SQL = f"""
WITH q AS (SELECT to_tsquery('simple', %(terms)s) AS ts),
matches AS (
    SELECT o.offer_id, o.available,
           row_number() OVER (PARTITION BY o.family_key ORDER BY
               ts_rank(o.document, q.ts) DESC, {SHELF_ORDER}) AS variant,
           ts_rank(o.document, q.ts) AS score
    FROM catalog_offer o CROSS JOIN q
    WHERE o.snapshot_id = %(snapshot)s AND o.document @@ q.ts
), selection AS (
    SELECT * FROM matches
    ORDER BY variant, available DESC, score DESC, offer_id LIMIT 12
)
SELECT {COLUMNS}
FROM catalog_snapshot s JOIN catalog_offer o ON s.id = o.snapshot_id
JOIN selection m ON o.offer_id = m.offer_id
WHERE s.id = %(snapshot)s
ORDER BY m.variant, m.available DESC, m.score DESC, m.offer_id
"""
