# Event Ticket Booking System

A full-stack Event Ticket Booking System built as a Test-Driven Development (TDD) kata. It combines a RESTful API with a React single-page application for event discovery, administration, ticket booking, and cancellation.

The project focuses on backend correctness, business-rule validation, reliable database operations, automated testing, maintainable code, and responsible AI-assisted development.

## Technology Stack

| Area | Technologies |
|---|---|
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Frontend | React, React Router, Tailwind CSS, Vite |
| Backend testing | Jest, Supertest |
| Frontend testing | Vitest, React Testing Library |
| Version control | Git, GitHub |

## Features

### Authentication and authorization
- User registration and login.
- Password hashing with bcrypt.
- JWT-based authentication for protected endpoints.
- Role-based authorization for administrator operations.
- Public registration does not allow users to assign themselves the administrator role.

### Event management
- Create, update, delete, publish, unpublish, cancel, and complete events.
- Unique event-code validation.
- Event details include name, category, venue, address, city, date, start and end times, ticket price, capacity, organizer, descriptions, cover-image URL, and map URL.
- Event lifecycle statuses: Draft, Published, Cancelled, and Completed.
- Public event listings show published upcoming events.

### Event discovery
- Browse upcoming published events.
- Search by event name, venue, and category.
- Filter by city, date range, and ticket price.
- View event details and current seat availability.

### Ticket booking and cancellation
- Book one or more tickets in a single request.
- Validate ticket quantities and available capacity.
- Reject bookings for past, cancelled, completed, or unavailable events.
- Store the user, event, ticket quantity, booking time, status, and total price.
- Preserve the ticket price at the time of booking.
- Allow users to view their booking history and cancel eligible bookings.
- Restrict cancellation to the booking owner and before the event starts.
- Restore seats when a booking is successfully cancelled; prevent duplicate cancellation.

### Administrator dashboard
- Manage events and publication status.
- View event statistics.
- Inspect attendees and bookings.
- Increase event capacity.
- Manage event lifecycle operations.

## Engineering and Business Rules

The API validates business rules rather than relying on the frontend:

- Event codes must be unique. Duplicate codes are rejected with a clear error.
- Ticket quantities must be whole numbers of at least one.
- A booking cannot exceed the event's available capacity.
- Past events cannot be booked.
- Cancelled and completed events cannot accept bookings.
- Only the booking owner can cancel a booking, and only before the event starts.
- A booking cannot be cancelled more than once.
- The booking total is calculated using the ticket price at the time of booking.

**Transactional consistency:** Booking and cancellation use MongoDB transactions to keep booking records and event seat counts consistent. Conditional database updates protect limited capacity when multiple users attempt to book at the same time.

## Test-Driven Development

Test-Driven Development was a central engineering practice for the backend business logic. The intended cycle was **Red-Green-Refactor**:

1. **Red:** Define expected behaviour with a test and run it to confirm the case fails for the expected reason.
2. **Green:** Implement the smallest change needed to make the test pass.
3. **Refactor:** Improve the implementation while keeping the relevant tests passing.

Tests were used to make business rules explicit and to check both successful and rejected operations. Particular attention was given to edge cases that can cause incorrect bookings or inconsistent seat counts.

### Backend test coverage

The Jest and Supertest suite covers:
- Registration, login, authentication, and authorization.
- Administrator-only event operations.
- Event validation, unique event codes, and lifecycle behaviour.
- Event search and filtering.
- Booking quantity and seat-availability validation.
- Booking attempts against limited capacity, including concurrent requests.
- Booking ownership and cancellation eligibility.
- Seat restoration after cancellation and prevention of duplicate cancellation.
- Booking price snapshots.
- Administrator event statistics.

### Frontend test coverage

The Vitest and React Testing Library suite covers:
- Authentication flows and protected routes.
- Event listing and filtering.
- Booking interactions.
- Booking history and cancellation.
- Administrator dashboard behaviour.

### Latest verification

Verified on December 12, 2026:

| Check | Result |
|---|---:|
| Backend Jest suites | 5 passed |
| Backend tests | 82 passed |
| Frontend Vitest files | 13 passed |
| Frontend tests | 48 passed |
| Frontend production build | Passed |
| `git diff --check` | Passed |

**Total: 130 automated tests passed.**

## Prerequisites

- Node.js and npm.
- A MongoDB deployment that supports transactions.

MongoDB Atlas or a local replica set is suitable. A standalone MongoDB server does not support the transaction workflows used for booking and cancellation.

## Run Locally

### 1. Clone the repository

```bash
git clone https://github.com/VishalDipake/event-ticket-booking-system.git
cd event-ticket-booking-system
```

### 2. Configure and run the backend

In PowerShell:

```powershell
cd backend
Copy-Item .env.example .env
npm ci
```

Configure `backend/.env` with:

```env
PORT=3000
MONGODB_URI=your_development_mongodb_uri
TEST_MONGODB_URI=your_separate_test_mongodb_uri
JWT_SECRET=your_long_random_secret
```

Use separate databases for development and testing. Do not use the same database for `MONGODB_URI` and `TEST_MONGODB_URI`. Keep real credentials in local environment files and never commit them.

Start the API:

```powershell
npm run dev
```

The API listens on `http://localhost:3000` by default. Check `GET /api/health` to verify that it is running.

### 3. Configure and run the frontend

Open a second terminal:

```powershell
cd frontend
Copy-Item .env.example .env
npm ci
```

Set the API URL in `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000/api
```

Start the frontend:

```powershell
npm run dev
```

Open the Vite URL shown in the terminal, normally `http://localhost:5173`. The backend allows that origin by default in development. For deployment, configure `CORS_ORIGINS` with a comma-separated list of trusted origins; do not use `*`.

### 4. Create an administrator account

Register an account through the application and log in once. Then, from the `backend` directory, promote that existing account:

```powershell
$env:ADMIN_EMAIL = "registered-user@example.com"
npm run promote-admin
Remove-Item Env:ADMIN_EMAIL
```

The script changes only the role of an existing account. It does not create users or automatically promote newly registered accounts.

## Run Tests and Build

Install dependencies in both `backend` and `frontend` as described above. From the project root, run:

```powershell
npm test
npm run build:frontend
```

Alternatively, run `npm test` from each application directory. Backend tests require a transaction-capable MongoDB deployment and a separate `TEST_MONGODB_URI` configured in `backend/.env`. The test database must not contain development or production data.

## API Overview

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register an account |
| POST | `/api/auth/login` | Public | Log in and receive a JWT |
| GET | `/api/auth/me` | Authenticated | Get the current user |
| GET | `/api/events` | Public | List published upcoming events |
| GET | `/api/events/search` | Public | Search and filter events |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event |
| POST | `/api/events/:id/book` | Authenticated | Book tickets |
| POST | `/api/events/:id/add-seats` | Admin | Increase event capacity |
| GET | `/api/bookings/me` | Authenticated | View the current user's bookings |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel an eligible booking |

Additional administrator endpoints support event listing, statistics, publishing, unpublishing, cancellation, completion, and attendee/booking inspection.

## My AI Usage

AI tools were used as assistants during planning, implementation, testing, debugging, and documentation. The tools used were **ChatGPT, GitHub Copilot, and OpenAI Codex**.

### ChatGPT
- Discussed the assessment requirements and broke the work into development tasks.
- Explored API design, database models, authentication, authorization, and booking workflows.
- Asked questions about TDD, test cases, edge cases, and backend behaviour.
- Worked through debugging issues encountered during backend and frontend integration.
- Reviewed implementation decisions and documentation.

### GitHub Copilot
- Used inside VS Code for code completion and implementation assistance.
- Assisted with writing and improving backend and frontend code.
- Helped generate and extend automated tests.
- Supported code navigation, debugging, and identifying implementation gaps.

### OpenAI Codex
- Used as a coding agent to inspect and modify project files.
- Assisted with implementation across the backend and frontend.
- Helped extend test coverage, investigate bugs, and validate changes.
- Assisted with project documentation and checking the implementation against the assessment requirements.

### AI-assisted TDD and verification

AI assistance supported the TDD workflow; it did not replace the need to understand or verify the code. Tests expressed expected behaviour, especially around validation, authorization, booking capacity, cancellation, and transactional consistency. Implementation changes were checked against those tests, and the full test suites and production build were run after the changes.

AI-generated suggestions were reviewed against the requirements and existing code. Generated output was not treated as correct simply because a tool produced it. The work required checking test failures, understanding the relevant business rules, investigating integration problems, and confirming that changes did not break existing behaviour.

### Reflection

AI tools helped accelerate repetitive implementation work, explore edge cases, understand unfamiliar code, and investigate bugs. They were most useful as a way to generate options and speed up feedback. They could still produce incomplete or incorrect suggestions, particularly around database transactions and authorization, so review and testing remained essential.

The project reinforced that software engineering involves more than producing code: it requires understanding requirements, defining behaviour, writing meaningful tests, validating assumptions, debugging failures, and maintaining consistency across the system.

Complete conversation/session records for the AI tools used on this assessment are provided in the root-level `prompts/` directory, in accordance with the assessment instructions.

## Version Control

Git was used to track development with descriptive commits. AI-assisted commits include a co-author trailer, for example:

```text
Co-authored-by: OpenAI Codex <AI@users.noreply.github.com>
```

## Repository

[GitHub repository](https://github.com/VishalDipake/event-ticket-booking-system)
