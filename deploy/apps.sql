BEGIN;

CREATE TABLE IF NOT EXISTS apps (
    id text PRIMARY KEY CHECK (id ~ '^[a-z0-9][a-z0-9-]*$'),
    label text NOT NULL CHECK (length(label) > 0),
    database_name name NOT NULL UNIQUE,
    resources text[] NOT NULL CHECK (
        resources <@ ARRAY['users', 'sessions', 'saves']::text[]
    )
);

ALTER TABLE apps ALTER COLUMN database_name DROP NOT NULL;
ALTER TABLE apps DROP CONSTRAINT IF EXISTS apps_resources_check;
ALTER TABLE apps ADD CONSTRAINT apps_resources_check
    CHECK (resources <@ ARRAY['users', 'sessions', 'saves']::text[]);

GRANT SELECT, INSERT (id, label, resources), UPDATE (label, resources)
ON apps TO evopanel_auth;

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
