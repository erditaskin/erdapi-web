\getenv auth_password EVOPANEL_AUTH_DB_PASSWORD
SELECT format('CREATE ROLE evopanel_auth LOGIN PASSWORD %L', :'auth_password')
WHERE NOT EXISTS (SELECT FROM pg_roles WHERE rolname = 'evopanel_auth')
\gexec
ALTER ROLE evopanel_auth PASSWORD :'auth_password';
SELECT 'CREATE DATABASE evopanel_local OWNER masterland'
WHERE NOT EXISTS (SELECT FROM pg_database WHERE datname = 'evopanel_local')
\gexec

\connect evopanel_local
BEGIN;
REVOKE CONNECT, TEMPORARY ON DATABASE evopanel_local FROM PUBLIC;
GRANT CONNECT ON DATABASE evopanel_local TO evopanel_auth;
GRANT USAGE ON SCHEMA public TO evopanel_auth;

CREATE TABLE IF NOT EXISTS admin_users (
    id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
    username text NOT NULL UNIQUE,
    email text NOT NULL UNIQUE,
    password_hash text NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now(),
    password_changed_at timestamptz,
    last_code_at timestamptz
);

CREATE TABLE IF NOT EXISTS admin_login_challenges (
    id uuid PRIMARY KEY,
    admin_user_id uuid NOT NULL UNIQUE REFERENCES admin_users(id) ON DELETE CASCADE,
    code_hash text NOT NULL,
    expires_at timestamptz NOT NULL,
    attempts_left smallint NOT NULL CHECK (attempts_left BETWEEN 0 AND 5)
);

CREATE TABLE IF NOT EXISTS admin_sessions (
    id uuid PRIMARY KEY,
    admin_user_id uuid NOT NULL REFERENCES admin_users(id) ON DELETE CASCADE,
    expires_at timestamptz NOT NULL
);
CREATE INDEX IF NOT EXISTS admin_sessions_user_idx ON admin_sessions(admin_user_id);

GRANT SELECT, INSERT, UPDATE ON admin_users TO evopanel_auth;
GRANT SELECT, INSERT, UPDATE, DELETE ON admin_login_challenges, admin_sessions TO evopanel_auth;

COMMIT;
