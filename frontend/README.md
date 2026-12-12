# Event Ticket Booking Frontend

```powershell
Copy-Item .env.example .env
npm install
npm run dev
```

`VITE_API_URL` is required. Set it in `frontend/.env` to the backend API base URL, including `/api`. The backend defaults to port `3000`, so the local value is `http://localhost:3000/api`. This makes authentication requests resolve to `/api/auth/...` and event and booking requests to `/api/events/...` and `/api/bookings/...`.

Vite reads `.env` when it starts. Restart the dev server after changing `VITE_API_URL`. For production builds, set `VITE_API_URL` to the deployed backend API base URL before running the build; Vite embeds this value into the frontend bundle.

Run `npm run build` to produce a production build.
