# evopanel

Erdapi's read-only game administration workspace. The local panel lists users, sessions and game saves for the selected game. The table layout, forms, input controls, sidebar, tabs and detail modal use the shared Okulpi Web components under `src/lib`.

## Local setup

Start the Erdapi API Compose stack first, including the Masterland rehearsal database and the test tenant. Then run:

```sh
./deploy/local.sh
```

Open [evopanel locally](http://127.0.0.1:3212). The app seeds the first administrator from `EVOPANEL_USERNAME`, `EVOPANEL_PASSWORD` and `EVOPANEL_EMAIL` in the ignored local `.env` file. The seed runs only when the admin table is empty. After setup, change the password from the account menu. That action signs out all sessions and requires a new login.

Every login sends a four-digit code to the administrator's email address. Codes expire after five minutes, allow five attempts and can only be used once. Local SMTP delivers to the [Mailpit test inbox](http://127.0.0.1:8025). The setup keeps credentials and signing keys in the ignored local environment file.

Admin accounts and revocable sessions live in a separate database. A signed JWT identifies the session in an HttpOnly, SameSite=Strict cookie. Game data uses a dedicated read-only role with column grants. Session token hashes are excluded. The database ports remain internal.

The reserved product hostname is `evopanel.erdapi.com`. This setup binds to localhost and does not configure DNS or deploy to a VPS.

Shared UI source: Okulpi Web commit `88ec31f`.
