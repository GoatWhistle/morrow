-- migrate:up
CREATE TABLE consultation_session (
    id uuid PRIMARY KEY,
    revision integer NOT NULL,
    state jsonb NOT NULL
);

CREATE TABLE consultation_turn (
    id uuid PRIMARY KEY,
    session_id uuid NOT NULL REFERENCES consultation_session(id),
    fingerprint text NOT NULL,
    response jsonb NOT NULL
);

-- migrate:down
DROP TABLE consultation_turn;
DROP TABLE consultation_session;
