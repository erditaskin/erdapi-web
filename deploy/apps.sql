BEGIN;

CREATE TABLE IF NOT EXISTS apps (
    id text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]*$'),
    label text NOT NULL CHECK (length(label) > 0),
    database_name name NOT NULL UNIQUE,
    resources text[] NOT NULL CHECK (
        cardinality(resources) > 0 AND
        resources <@ ARRAY['users', 'sessions', 'saves']::text[]
    )
);

GRANT SELECT ON apps TO evopanel_auth;

\if :production
INSERT INTO apps (id, label, database_name, resources)
VALUES ('masterland', 'Masterland', 'masterland_prod', ARRAY['users', 'sessions', 'saves'])
ON CONFLICT (id) DO NOTHING;
\else
INSERT INTO apps (id, label, database_name, resources)
VALUES
    ('masterland', 'Masterland', 'masterland_live_rehearsal', ARRAY['users', 'sessions', 'saves']),
    ('tenant-test', 'Test uygulaması', 'tenant_test_local', ARRAY['users', 'sessions', 'saves'])
ON CONFLICT (id) DO NOTHING;
\endif

COMMIT;
