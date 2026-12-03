# evopanel

Erdapi's application hub. The panel lists users, sessions and records for the selected application. The PostgreSQL `apps` table in the Evopanel database maps application IDs to their available screens and data sources. Apply `deploy/apps.sql` with `production=true` in production. The table layout, forms, input controls, sidebar, tabs and detail modal use the shared Okulpi Web components under `src/lib`.

The shared **Uygulamalar** screen manages app names and sidebar screens. New apps are registered without a data source. An operator can link a provisioned database by setting the app row’s `database_name` and granting the existing reader role access. The app ID stays fixed after creation.

## Local setup

Start the Erdapi API Compose stack first, including the Masterland rehearsal database and the test tenant. Then run:

```sh
./deploy/local.sh
```

Open [evopanel locally](http://127.0.0.1:3212). The app seeds the first administrator from `EVOPANEL_USERNAME`, `EVOPANEL_PASSWORD` and `EVOPANEL_EMAIL` in the ignored local `.env` file. The seed runs only when the admin table is empty. After setup, change the password from the account menu. That action signs out all sessions and requires a new login.

Every login sends a four-digit code to the administrator's email address. Codes expire after five minutes, allow five attempts and can only be used once. Local SMTP delivers to the [Mailpit test inbox](http://127.0.0.1:8025). The setup keeps credentials and signing keys in the ignored local environment file.

Admin accounts and revocable sessions live in a separate database. A signed JWT identifies the session in an HttpOnly, SameSite=Strict cookie. Application data uses a dedicated read-only role with column grants. Session token hashes are excluded. The database ports remain internal.

The reserved product hostname is `evopanel.erdapi.com`. This setup binds to localhost and does not configure DNS or deploy to a VPS.

Shared UI source: Okulpi Web commit `88ec31f`.

## Production verification email

The public sign-in stays closed until `EVOPANEL_EMAIL_SENDING=true` is set in the server-only web environment. Configure `EVOPANEL_CF_ACCOUNT_ID`, `EVOPANEL_CF_EMAIL_TOKEN` and `EVOPANEL_EMAIL_FROM` there. Use an account-scoped Email Sending API token and an onboarded sender domain. Each administrator receives login codes at the email address stored on their account. On the Cloudflare Workers Free plan, that address must also be a verified destination. Local development continues to use Mailpit.
