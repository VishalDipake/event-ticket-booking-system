# Event Ticket Booking System

A full-stack Event Ticket Booking System built as a Test-Driven Development (TDD) kata. The application provides a RESTful API and a React single-page interface for event discovery, administration, ticket booking, and booking cancellation.

The project focuses on backend correctness, business-rule validation, reliable database operations, automated testing, clean code, and responsible AI-assisted development.

## Screenshots

<p align="center">
  <img src="./screenshots/login.png" width="48%" />
  <img src="./screenshots/register.png" width="48%" />
  
</p>

<p align="center">
 <img src="./screenshots/event_details.png" width="48%" />
 <img src="./screenshots/explore_event.png" width="48%" />
</p>

<p align="center">
  <img src="./screenshots/bookings.png" width="48%" />
  <img src="./screenshots/admin.png" width="48%" />
</p>

## Technology Stack

| Area | Technologies |
|---|---|
| Backend | Node.js, Express.js |
| Database | MongoDB, Mongoose |
| Authentication | JWT, bcrypt |
| Frontend | React, React Router, Tailwind CSS, Vite |
| Backend Testing | Jest, Supertest |
| Frontend Testing | Vitest, React Testing Library |
| Version Control | Git, GitHub |

## Core Features

### Authentication and Authorization
- User registration and login.
- Password hashing using bcrypt.
- JWT-based authentication.
- Protected API endpoints.
- Role-based authorization for administrator operations.
- Users cannot assign themselves administrator privileges during registration.

### Event Management
- Create, update, delete, publish, unpublish, cancel, and complete events.
- Unique event codes with duplicate validation.
- Event information includes name, category, venue, address, city, date, start and end times, ticket price, capacity, organizer, descriptions, cover image URL, and map URL.
- Event lifecycle management using Draft, Published, Cancelled, and Completed statuses.
- Public event listings expose published upcoming events.

### Event Discovery
- Browse upcoming published events.
- Search by event name, venue, and category.
- Filter by city, date range, and ticket price.
- View detailed event information and seat availability.

### Ticket Booking
- Book multiple tickets in a single booking.
- Validate ticket quantities and available capacity.
- Reject bookings for past, cancelled, completed, or unavailable events.
- Automatically update available seats after successful bookings.
- Store booking details, including ticket quantity, booking timestamp, status, and total price.
- Preserve the ticket price at the time of booking.

### Booking Cancellation
- Users can view their booking history.
- Only the booking owner can cancel their booking.
- Cancellation is allowed only before the event starts.
- Cancelled bookings cannot be cancelled again.
- Available seats are restored when a booking is cancelled.

### Administrator Dashboard
- Manage events and their publication status.
- View event statistics.
- Inspect attendees and bookings.
- Increase event capacity.
- Manage event lifecycle operations.

## Engineering and Business Rules

The application enforces important business rules at the API and database levels:

- Event codes must be unique.
- Ticket quantities must be positive whole numbers.
- Booking requests cannot exceed available seats.
- Past events cannot be booked.
- Cancelled and completed events cannot accept bookings.
- Users cannot cancel bookings belonging to other users.
- A booking cannot be cancelled more than once.
- Booking cancellation restores the corresponding seat capacity exactly once.

**Transactional consistency:** Booking and cancellation operations use MongoDB transactions to maintain consistency between booking records and event seat availability. Conditional database updates help prevent overselling when multiple users attempt to book the remaining seats concurrently.

## Test-Driven Development (TDD)

TDD was an important part of this kata, particularly for the backend business logic.

The development approach followed the **Red-Green-Refactor** cycle:

1. **Red:** Write tests describing the expected behaviour and business rules before implementing the corresponding functionality. Run them to identify the failing cases.
2. **Green:** Implement the minimum functionality required to make the tests pass.
3. **Refactor:** Improve the implementation while keeping the test suite passing.

The test suite focuses on meaningful behaviour rather than simply checking whether functions execute.

### Backend Testing
Backend tests use Jest and Supertest to verify:

- User registration, login, and authentication.
- Authorization and administrator-only operations.
- Event creation, updates, validation, and lifecycle transitions.
- Duplicate event-code rejection.
- Event search and filtering.
- Booking validation and seat availability.
- Concurrent booking attempts for limited capacity.
- Booking ownership and cancellation rules.
- Seat restoration after cancellation.
- Booking price snapshots.
- Administrator event statistics.

### Frontend Testing
Frontend tests use Vitest and React Testing Library to verify:

- Authentication flows and protected routes.
- Event listing and filtering.
- Booking interactions.
- Booking history and cancellation.
- Administrator dashboard behaviour.

### Latest Test Results

Verified on December 12, 2026:

| Test Suite | Result |
|---|---:|
| Backend Jest | 5 suites passed |
| Backend tests | 82 passed |
| Frontend Vitest | 13 test files passed |
| Frontend tests | 48 passed |
| Frontend production build | Passed |
| Git diff validation | Passed |

**Total: 130 automated tests passed.**

## Prerequisites

- Node.js and npm.
- A MongoDB deployment that supports transactions.

MongoDB Atlas or a local replica set is suitable. A standalone MongoDB server is not sufficient for the booking and cancellation transaction workflows.

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/VishalDipake/event-ticket-booking-system.git
cd event-ticket-booking-system
```

### 2. Backend Setup

```powershell
cd backend
npm ci
Copy-Item .env.example .env
```

Configure `backend/.env` with the following variables:

```env
PORT=3000
MONGODB_URI=your_development_mongodb_uri
TEST_MONGODB_URI=your_separate_test_mongodb_uri
JWT_SECRET=your_long_random_secret
```

Use separate databases for development and testing. Never use production or development data as the test database.

Start the backend:

```bash
npm run dev
```

The API runs at:

`http://localhost:3000`

Check the health endpoint:

`GET http://localhost:3000/api/health`

### 3. Frontend Setup

Open another terminal:

```powershell
cd frontend
npm ci
Copy-Item .env.example .env
```

Configure `frontend/.env`:

```env
VITE_API_URL=http://localhost:3000/api
```

Start the frontend:

```bash
npm run dev
```

Open the Vite development URL, normally:

`http://localhost:5173`

### 4. Administrator Account Setup

Register an account through the application and log in once.

To promote an existing account to administrator, run the following from the `backend` directory:

```powershell
$env:ADMIN_EMAIL = "registered-user@example.com"
npm run promote-admin
Remove-Item Env:ADMIN_EMAIL
```

The promotion script updates only the role of an existing account. It does not create users or automatically promote newly registered accounts.

## Running Tests

Install dependencies in both the backend and frontend directories before running the root-level commands.

From the project root:

```bash
npm test
```

Run the frontend production build:

```bash
npm run build:frontend
```

Backend tests require a transaction-capable MongoDB deployment and a separate `TEST_MONGODB_URI` configured in `backend/.env`.

## API Overview

| Method | Endpoint | Access | Description |
|---|---|---|---|
| POST | `/api/auth/register` | Public | Register a user |
| POST | `/api/auth/login` | Public | Authenticate and receive a JWT |
| GET | `/api/auth/me` | Authenticated | Get current user |
| GET | `/api/events` | Public | List published upcoming events |
| GET | `/api/events/search` | Public | Search and filter events |
| POST | `/api/events` | Admin | Create an event |
| PUT | `/api/events/:id` | Admin | Update an event |
| DELETE | `/api/events/:id` | Admin | Delete an event |
| POST | `/api/events/:id/book` | Authenticated | Book tickets |
| POST | `/api/events/:id/add-seats` | Admin | Increase event capacity |
| GET | `/api/bookings/me` | Authenticated | View personal bookings |
| POST | `/api/bookings/:id/cancel` | Booking owner | Cancel a booking |

Additional administrator endpoints support event listing, statistics, publishing, unpublishing, cancellation, completion, and attendee/booking inspection.

## Project Structure

```text
event-ticket-booking-system/
│
├── backend/
│   ├── controllers/
│   ├── models/
│   ├── routes/
│   ├── middleware/
│   ├── services/
│   ├── scripts/
│   └── tests/
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── context/
│       ├── services/
│       └── tests/
│
├── prompts/
│   └── ChatGPT conversation history and other AI session records
│
├── screenshots/
├── README.md
└── package.json
```

## My AI Usage

AI tools were used throughout the development process as assistants for problem-solving, implementation, testing, debugging, and documentation. The tools used were **ChatGPT, GitHub Copilot, and OpenAI Codex**.

### ChatGPT
- Used to understand and break down the assessment requirements into manageable development tasks.
- Discussed API design, database models, authentication, authorization, and booking workflows.
- Used for understanding TDD concepts, identifying edge cases, and reasoning about business rules.
- Discussed debugging issues encountered during backend and frontend integration.
- Used to review implementation decisions and improve project documentation.

### GitHub Copilot
- Used within VS Code for code completion and implementation assistance.
- Assisted with generating and improving backend and frontend code.
- Helped write and extend automated tests.
- Used for navigating existing code, identifying implementation gaps, and debugging errors.

### OpenAI Codex
- Used as a coding agent to inspect and modify project files.
- Assisted with implementing features across the backend and frontend.
- Helped improve test coverage, fix bugs, and validate changes.
- Used to review project structure, documentation, and implementation against assessment requirements.

### TDD and AI-Assisted Development

AI assistance was used alongside the TDD workflow rather than as a replacement for it.

The focus was on expressing expected behaviour through tests, identifying failing cases, implementing the required functionality, and refactoring while preserving passing tests.

Particular attention was given to backend business logic, including:

- Invalid ticket quantities and insufficient capacity.
- Duplicate event codes.
- Concurrent booking attempts.
- Booking ownership and cancellation eligibility.
- Seat restoration and transactional consistency.
- Booking price snapshots.

AI-generated suggestions and code were reviewed against the requirements and existing implementation. Automated tests and production builds were run to validate changes rather than treating generated output as automatically correct.

### Reflection

Using AI tools helped accelerate implementation, explore edge cases, understand unfamiliar concepts, and reduce time spent on repetitive tasks. However, AI suggestions still required verification, especially around database transactions, authorization, and booking consistency.

The process reinforced that writing code is only one part of software engineering. Understanding requirements, designing testable behaviour, validating assumptions, debugging failures, and maintaining a reliable codebase are equally important.

Complete AI conversation records used during this assessment are maintained in the `prompts/` directory, as required by the assessment guidelines.

## Version Control and AI Co-authorship

Git was used to track development changes through descriptive commits.

AI-assisted commits include the required co-author attribution:

```text
Co-authored-by: OpenAI Codex <AI@users.noreply.github.com>
```

## Repository

GitHub: https://github.com/VishalDipake/event-ticket-booking-system

