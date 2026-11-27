-- migrate:up
CREATE TABLE customer_account (
    id text PRIMARY KEY
);

CREATE TABLE customer_purchase (
    account_id text NOT NULL REFERENCES customer_account(id),
    offer_id text NOT NULL,
    family_key text NOT NULL,
    product text NOT NULL,
    category text,
    edition text,
    quantity integer NOT NULL CHECK (quantity > 0),
    quantity_unit text,
    expires_on date NOT NULL,
    PRIMARY KEY (account_id, offer_id)
);

CREATE TABLE customer_login (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    token_hash text NOT NULL UNIQUE,
    account_id text NOT NULL REFERENCES customer_account(id),
    expires_at timestamptz NOT NULL
);

-- migrate:down
DROP TABLE customer_login;
DROP TABLE customer_purchase;
DROP TABLE customer_account;
