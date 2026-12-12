# Event Ticket Booking System

## Backend

```powershell
cd backend
Copy-Item .env.example .env
npm run dev
```

Set `MONGODB_URI` in `backend/.env` when a MongoDB instance is available. No database is started or created by this project.
Set `CORS_ORIGINS` in `backend/.env` to a comma-separated list of trusted frontend origins. It defaults to `http://localhost:5173` outside production; set the explicit deployed frontend origin(s) in production. Do not use `*`.

Run the test suite with `npm test` from `backend`.

### Promote an existing user to admin

The promotion script updates only the `role` field of an existing account. From PowerShell, run it from `backend` and set `ADMIN_EMAIL` for the current terminal session:

```powershell
cd backend
$env:ADMIN_EMAIL = 'registered-user@example.com'
npm run promote-admin
Remove-Item Env:ADMIN_EMAIL
```

`backend/.env` must contain the local `MONGODB_URI`. The email can alternatively be placed in the ignored `backend/.env` as `ADMIN_EMAIL=registered-user@example.com`; do not add it to `.env.example` or commit `.env`. The script is safe to rerun and does not create accounts.
