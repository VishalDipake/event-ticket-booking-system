# Event Ticket Booking System

A full-stack event booking application with a React single-page frontend and an Express REST API. Users can discover and filter upcoming events, book tickets, review their bookings, and cancel eligible bookings. Administrators can manage events and seat capacity.

## Technology

- Backend: Node.js, Express, MongoDB, and Mongoose
- Authentication: JWT access tokens and bcrypt password hashing
- Frontend: React, React Router, Tailwind CSS, and Vite
- Tests: Jest and Supertest for the API; Vitest and Testing Library for the frontend

## Prerequisites

- Node.js and npm
- A MongoDB deployment that supports transactions. MongoDB Atlas or a local replica set is suitable; a standalone MongoDB server is not sufficient for booking and cancellation transactions.

## Run locally

### Backend

In PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
npm ci
```

Edit `backend/.env` and set `MONGODB_URI` to your MongoDB connection string, `TEST_MONGODB_URI` to a separate test database on a transaction-capable MongoDB deployment, and `JWT_SECRET` to a long random value. Do not use the same database for `MONGODB_URI` and `TEST_MONGODB_URI`.

Start the API:

```powershell
npm run dev
```

The API listens on `http://localhost:3000` by default. Check `GET /api/health` to verify it is running.

### Frontend

In a second PowerShell terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
```

Set `VITE_API_URL=http://localhost:3000/api` in `frontend/.env`, then run:

```powershell
npm run dev
```

Open the Vite URL shown in the terminal (normally `http://localhost:5173`). The backend allows that origin by default in development. Set `CORS_ORIGINS` to a comma-separated list of trusted origins when deploying; do not use `*`.

### Admin account

Register and log in as a regular user first. To promote that account, run the following from the `backend` directory after configuring `.env`:

```powershell
$env:ADMIN_EMAIL = 'registered-user@example.com'
npm run promote-admin
Remove-Item Env:ADMIN_EMAIL
```

The script changes only the role of an existing account. It does not create users.

## API overview

| Method | Endpoint | Access | Purpose |
| --- | --- | --- | --- |
| POST | `/api/auth/register` | Public | Register an account |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| GET | `/api/events` | Public | List upcoming published events |
| GET | `/api/events/search` | Public | Filter events by name, venue, category, city, date, and price |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event |
| POST | `/api/events/:id/book` | Authenticated | Book tickets |
| POST | `/api/events/:id/add-seats` | Admin | Increase event capacity |
| GET | `/api/bookings/me` | Authenticated | View the current user's bookings |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel an eligible booking |

Booking and cancellation operations use MongoDB transactions so seat counts and booking records remain consistent. Event codes are unique, ticket counts are validated, and bookings store a price snapshot.

## Tests and production build

Install dependencies in both `backend` and `frontend` as described above, then run from the project root:

```powershell
npm test
npm run build:frontend
```

Or run each suite from its own directory with `npm test`. Backend tests require a transaction-capable MongoDB instance and a distinct `TEST_MONGODB_URI` configured in `backend/.env`.

### Latest verification

Run on 2026-12-12:

- Backend: 5 Jest suites passed; 82 tests passed.
- Frontend: 13 Vitest files passed; 48 tests passed.
- Frontend production build: passed.

## Screenshots

These screenshots were captured from the running frontend:

![Sign-in page](./screenshots/login.png)

![Registration page](./screenshots/register.png)

The event and booking screens require the backend to be connected to MongoDB.

## My AI Usage

I used GitHub Copilot in VS Code (Copilot SDK) during this assessment to compare the implementation against the requirements, inspect the existing code and test history, and identify missing deliverables. I reviewed the code and documentation changes and ran the backend tests, frontend tests, and frontend production build to verify the result rather than relying on generated claims.

AI assistance helped make the requirements audit and implementation more efficient. I checked the relevant source, tests, and Git history and kept the changes limited to verified gaps.

The `prompts/` directory currently contains no conversation exports. Add the complete, unedited history for every AI session used on this assessment before submission. This README is not a substitute for those exports.

## Submission checklist

- Publish this repository or create and verify a Git bundle after committing all intended files.
- Add genuine application screenshots under `screenshots/`.
- Add complete, unedited AI conversation exports under `prompts/`.
- Confirm the repository's first commit date satisfies the assessment's fresh-repository requirement.
