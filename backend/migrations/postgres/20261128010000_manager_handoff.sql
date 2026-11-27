-- migrate:up
CREATE TABLE manager_ticket (
    session_id uuid PRIMARY KEY REFERENCES consultation_session (id),
    reason text NOT NULL CHECK (reason IN ('unclear_request', 'insufficient_knowledge')),
    status text NOT NULL DEFAULT 'waiting' CHECK (status IN ('waiting', 'active', 'closed')),
    created_at timestamptz NOT NULL DEFAULT now(),
    request text NOT NULL,
    context jsonb NOT NULL
);

CREATE INDEX manager_ticket_queue_idx ON manager_ticket (status, created_at, session_id);

CREATE TABLE manager_message (
    sequence bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    session_id uuid NOT NULL REFERENCES manager_ticket (session_id),
    message_id uuid NOT NULL,
    role text NOT NULL CHECK (role IN ('customer', 'manager')),
    text text NOT NULL CHECK (char_length(text) BETWEEN 1 AND 2000),
    created_at timestamptz NOT NULL DEFAULT now(),
    UNIQUE (session_id, message_id)
);

CREATE INDEX manager_message_thread_idx ON manager_message (session_id, sequence);

-- migrate:down
DROP TABLE manager_message;
DROP TABLE manager_ticket;
