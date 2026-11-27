COLUMNS = """
o.offer_id, o.name, o.vendor, o.vendor_code, o.url, o.group_id, o.family_key, o.family, o.search_aliases,
o.category, o.category_id, o.category_title, o.edition, o.quantities, o.quantity_unit, o.term_months,
o.purchase_type, o.platform, o.price_rub, o.available, o.features, s.snapshot_at
"""
ACTIVE_OFFERS = """
FROM catalog_active a JOIN catalog_snapshot s ON s.id = a.snapshot_id
JOIN catalog_offer o ON o.snapshot_id = s.id
"""
OFFER_SQL = f"""
SELECT {COLUMNS}, o.description, o.parameters
{ACTIVE_OFFERS}
WHERE o.offer_id = %s
"""
EXACT_SQL = f"""
SELECT {COLUMNS}, 1.0 AS score
{ACTIVE_OFFERS}
WHERE o.offer_id = %(lookup)s OR lower(o.vendor_code) = lower(%(lookup)s)
   OR o.url = %(url)s
ORDER BY o.available DESC, o.offer_id
LIMIT 100
"""
SEARCH_SQL = f"""
WITH q AS (SELECT to_tsquery('simple', %(terms)s) AS ts)
SELECT {COLUMNS},
       ts_rank(o.document, q.ts) + strict_word_similarity(%(query)s, o.name) AS score
{ACTIVE_OFFERS}
CROSS JOIN q
WHERE %(terms)s <> '' AND (o.document @@ q.ts OR o.name %%>> %(query)s)
ORDER BY score DESC, o.available DESC, o.offer_id
LIMIT 5000
"""
CATEGORY_SQL = f"""
SELECT {COLUMNS}, 0.0 AS score
{ACTIVE_OFFERS}
WHERE o.category = %s
ORDER BY o.family_key, o.offer_id
LIMIT 20000
"""
KNOWLEDGE_SQL = """
WITH q AS (
    SELECT to_tsquery('russian', %(terms)s) || to_tsquery('simple', %(terms)s) AS ts
)
SELECT k.id, k.text, k.url, k.title, k.edition
FROM catalog_knowledge k CROSS JOIN q
WHERE k.family_key = %(family_key)s
  AND (%(edition)s = '' OR k.edition IS NULL OR lower(k.edition) = %(edition)s)
  AND k.document @@ q.ts
ORDER BY ts_rank(k.document, q.ts) DESC, k.id
LIMIT 3
"""
