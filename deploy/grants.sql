\getenv reader_password EVOPANEL_DB_PASSWORD
SELECT format('CREATE ROLE evopanel_reader LOGIN PASSWORD %L', :'reader_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'evopanel_reader')
\gexec
ALTER ROLE evopanel_reader PASSWORD :'reader_password';
ALTER ROLE evopanel_reader SET default_transaction_read_only = on;

\connect masterland_live_rehearsal
GRANT CONNECT ON DATABASE masterland_live_rehearsal TO evopanel_reader;
GRANT USAGE ON SCHEMA public TO evopanel_reader;
GRANT SELECT (id, full_name, provider_email, email, kind, status, deleted, created_at) ON users TO evopanel_reader;
GRANT SELECT (id, user_id, last_seen_at, expires_at, revoked_at) ON sessions TO evopanel_reader;
GRANT SELECT (user_id, revision, updated_at, payload) ON game_saves TO evopanel_reader;

\connect tenant_test_local
GRANT CONNECT ON DATABASE tenant_test_local TO evopanel_reader;
GRANT USAGE ON SCHEMA public TO evopanel_reader;
GRANT SELECT (id, full_name, provider_email, email, kind, status, deleted, created_at) ON users TO evopanel_reader;
GRANT SELECT (id, user_id, last_seen_at, expires_at, revoked_at) ON sessions TO evopanel_reader;
GRANT SELECT (user_id, revision, updated_at, payload) ON game_saves TO evopanel_reader;
