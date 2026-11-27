-- migrate:up
CREATE EXTENSION IF NOT EXISTS pg_trgm;

CREATE TABLE catalog_snapshot (
    id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    source_sha256 text NOT NULL,
    snapshot_at timestamptz NOT NULL,
    is_demo boolean NOT NULL
);

CREATE TABLE catalog_active (
    singleton boolean PRIMARY KEY DEFAULT true CHECK (singleton),
    snapshot_id bigint NOT NULL REFERENCES catalog_snapshot (id)
);

CREATE TABLE catalog_offer (
    snapshot_id bigint NOT NULL REFERENCES catalog_snapshot (id) ON DELETE CASCADE,
    offer_id text NOT NULL,
    name text NOT NULL,
    vendor text,
    vendor_code text,
    url text NOT NULL,
    group_id text,
    family_key text NOT NULL,
    family text NOT NULL,
    search_aliases text NOT NULL,
    category_id text,
    category_title text,
    category text,
    edition text,
    quantities integer[] NOT NULL,
    quantity_unit text,
    term_months integer,
    purchase_type text,
    platform text,
    price_rub numeric CHECK (price_rub > 0),
    available boolean NOT NULL,
    description text NOT NULL,
    parameters jsonb NOT NULL,
    features text[] NOT NULL,
    document tsvector GENERATED ALWAYS AS (
        setweight(to_tsvector('simple', search_aliases), 'A') ||
        setweight(to_tsvector('simple', name || ' ' || coalesce(vendor, '') || ' ' ||
            coalesce(vendor_code, '') || ' ' || family || ' ' || coalesce(category_title, '')), 'B')
    ) STORED,
    PRIMARY KEY (snapshot_id, offer_id)
);

CREATE INDEX catalog_offer_document_idx ON catalog_offer USING gin (document);
CREATE INDEX catalog_offer_trigram_idx ON catalog_offer USING gin (name gin_trgm_ops);
CREATE INDEX catalog_offer_vendor_code_idx ON catalog_offer (snapshot_id, lower(vendor_code));
CREATE INDEX catalog_offer_url_idx ON catalog_offer (snapshot_id, url);
CREATE INDEX catalog_offer_category_idx ON catalog_offer (snapshot_id, category);
CREATE INDEX catalog_offer_family_idx ON catalog_offer (snapshot_id, family_key);

CREATE TABLE catalog_knowledge (
    id text PRIMARY KEY,
    family_key text NOT NULL,
    edition text,
    title text NOT NULL,
    text text NOT NULL,
    url text NOT NULL,
    search_terms text NOT NULL,
    document tsvector GENERATED ALWAYS AS (
        to_tsvector('russian', title || ' ' || text || ' ' || search_terms) ||
        to_tsvector('simple', search_terms)
    ) STORED
);

CREATE INDEX catalog_knowledge_document_idx ON catalog_knowledge USING gin (document);
CREATE INDEX catalog_knowledge_family_idx ON catalog_knowledge (family_key);

-- migrate:down
DROP TABLE catalog_knowledge;
DROP TABLE catalog_offer;
DROP TABLE catalog_active;
DROP TABLE catalog_snapshot;
