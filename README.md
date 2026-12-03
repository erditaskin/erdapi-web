# evopanel

Erdapi's read-only game administration workspace. The local panel lists users, sessions and game saves for the selected game. The table layout, forms, input controls, sidebar, tabs and detail modal use the shared Okulpi Web components under `src/lib`.

## Local setup

Start the Erdapi API Compose stack first, including the Masterland rehearsal database and the test tenant. Then run:

```sh
./deploy/local.sh
```

Open [evopanel locally](http://127.0.0.1:3212). Sign in as `admin` with the value of `EVOPANEL_PASSWORD` in the local `.env` file. The script generates the ignored credentials file on first startup. It grants the panel's separate PostgreSQL role read access to the columns used by the panel. Session token hashes are excluded. The database ports remain internal.

The reserved product hostname is `evopanel.erdapi.com`. This setup binds to localhost and does not configure DNS or deploy to a VPS.

Shared UI source: Okulpi Web commit `88ec31f`.
