# AdmitOne — Event Ticket Booking System

## Project Overview

**AdmitOne** is a full-stack Event Ticket Booking System built for a Test-Driven Development (TDD) kata assessment.

- **Attendees (Users)** can register and log in, browse upcoming events, search and filter events by name, venue, category, date range, and price range, book tickets, view their bookings, and cancel confirmed bookings before an event starts.
- **Organisers (Admins)** can create, update, and delete events, as well as add seats to existing events.

---

## Tech Stack

| Layer | Technology |
| --- | --- |
| Backend | Node.js, TypeScript (`strict: true`), Express 5 |
| Database | PostgreSQL 16 (via Docker Compose; separate dev and test instances) |
| ORM | Prisma 7 (`@prisma/client` + `@prisma/adapter-pg` + `pg`) |
| Validation | Zod |
| Authentication | JWT (`jsonwebtoken`) + `bcrypt` password hashing |
| Backend Testing | Vitest + Supertest (against `admitone_test`) |
| Frontend | React 19 (Vite 8), TypeScript, Tailwind CSS v4, HTML5/CSS3 |
| Tooling | ESLint, Prettier, TypeScript compiler (`tsc --noEmit`) |

---

## Architecture

The backend enforces a strict one-way dependency flow:

```text
routes → controllers → services → repositories → database
```

- **Routes (`backend/src/routes/`)**: Define Express endpoints and attach `requireAuth` / `requireRole` middleware.
- **Controllers (`backend/src/controllers/`)**: Parse and validate HTTP inputs (`req.body`, `req.params`, `req.query`) with Zod schemas, delegate to services, and format HTTP responses. Controllers never touch Prisma.
- **Services (`backend/src/services/`)**: Hold business logic and receive repositories via dependency injection. Services never touch `req` or `res`.
- **Repositories (`backend/src/repositories/`)**: Encapsulate all Prisma and PostgreSQL queries, including atomic transactional seat updates and Prisma error mapping.
- **Schemas, Errors & Middleware (`backend/src/schemas/`, `backend/src/errors/`, `backend/src/middleware/`)**: Zod input schemas, typed `AppError` subclasses (`ValidationError`, `UnauthorizedError`, `ForbiddenError`, `NotFoundError`, `ConflictError`), JWT verification, role guards, and the central error handler.

On the **frontend (`frontend/src/`)**, all HTTP requests go through `frontend/src/api/client.ts` (and typed domain modules in `auth.ts`, `events.ts`, and `bookings.ts`), which attaches the Bearer token from `localStorage` and logs the user out on `401` responses.

---

## Setup

### Prerequisites

- **Node.js** (v20+ LTS recommended) and **npm**
- **Docker** and **Docker Compose**

### 1. Start PostgreSQL databases

From the repository root, start both the development (`admitone_dev` on port `5432`) and test (`admitone_test` on port `5433`) PostgreSQL containers:

```bash
docker compose up -d
```

### 2. Configure and run the backend

```bash
cd backend
cp .env.example .env
npm install
```

Edit `backend/.env` and replace the placeholder values (`JWT_SECRET`, `ADMIN_PASSWORD`, etc.) as needed. Default database URLs in `backend/.env.example` match `docker-compose.yml`:

- `DATABASE_URL="postgresql://postgres:postgres@localhost:5432/admitone_dev?schema=public"`
- `TEST_DATABASE_URL="postgresql://postgres:postgres@localhost:5433/admitone_test?schema=public"`

Generate the Prisma client, run migrations against the development database, and seed initial data:

```bash
npx prisma generate --config prisma7.config.ts
npx prisma migrate deploy --config prisma7.config.ts
npx prisma db seed --config prisma7.config.ts
```

> The seed script (`backend/prisma/seed.ts`) upserts the admin user from `ADMIN_EMAIL` / `ADMIN_PASSWORD` and seeds 6 sample events across all categories, including a past event (`EVT-PAST-001`) and a sold-out event (`EVT-SOLDOUT-001`).

Start the backend development server:

```bash
npm run dev
```

- **Backend API URL:** `http://localhost:3000` (health check: `http://localhost:3000/api/health`)

### 3. Configure and run the frontend

```bash
cd frontend
cp .env.example .env
npm install
npm run dev
```

> In local development, `frontend/vite.config.ts` proxies `/api` requests to `http://localhost:3000`.

- **Frontend App URL:** `http://localhost:5173`

---

## Running Tests

Ensure the `db_test` PostgreSQL container (`port 5433`) is running and migrations have been applied to `TEST_DATABASE_URL`:

```bash
cd backend
npx prisma migrate deploy --config prisma7.config.ts   # with DATABASE_URL pointing to TEST_DATABASE_URL if migrating test DB fresh
npm test
```

`npm test` runs `vitest run --no-file-parallelism` against the real `admitone_test` database, resetting tables between tests.

Expected summary:

```text
 Test Files  8 passed (8)
      Tests  44 passed (44)
```

---

## Test Report

### Latest Backend Verification Results

| Check | Command (in `backend/`) | Result |
| --- | --- | --- |
| Integration test suite | `npm test` | **Passed** — `8 passed (8)` test files, `44 passed (44)` tests (`51.04s`) |
| TypeScript check | `npm run typecheck` | **Passed** — exit code `0` (`tsc --noEmit`) |
| Linter | `npm run lint` | **Passed** — exit code `0` (`eslint .`) |
| Formatting check | `npm run format:check` | **Passed** — `All matched files use Prettier code style!` (exit code `0`) |

### Backend Test Files (`backend/tests/integration/`)

| Test File | Tests | Coverage / Behaviours Verified |
| --- | --- | --- |
| `tests/integration/health.test.ts` | 1 | `GET /api/health` liveness check returns `200` `{ status: "ok" }` |
| `tests/integration/auth.register.test.ts` | 5 | User registration (`201`, no `passwordHash` returned), invalid email (`400`), malformed JSON (`400 VALIDATION_ERROR`), password `< 8` characters (`400 VALIDATION_ERROR`), duplicate email (`409 CONFLICT`) |
| `tests/integration/auth.login.test.ts` | 3 | Login with valid credentials returns `200` with JWT; wrong password and unknown email return `401 UNAUTHORIZED` |
| `tests/integration/auth.middleware.test.ts` | 2 | Protected route without token or with invalid JWT returns `401 UNAUTHORIZED` |
| `tests/integration/events.test.ts` | 6 | `POST /api/events` admin creation (`201`), `USER` role rejection (`403 FORBIDDEN`), unauthenticated rejection (`401`), duplicate code (`409 CONFLICT`), invalid category (`400 VALIDATION_ERROR`), `GET /api/events` returns upcoming events only |
| `tests/integration/events.admin.test.ts` | 8 | `PUT /api/events/:id` update (`200`), duplicate code on update (`409`), `USER` forbidden (`403`), `DELETE /api/events/:id` (`204`), `USER` forbidden (`403`), `POST /api/events/:id/add-seats` (`200`), invalid seats `0`/`-10` (`400 VALIDATION_ERROR`), nonexistent event `404 NOT_FOUND` |
| `tests/integration/events.search.test.ts` | 8 | `GET /api/events/search` filters by `name`, `venue`, `category`, `from`/`to` UTC date range, `minPrice`/`maxPrice` (in cents), combined `AND` filters, upcoming-only enforcement, invalid category (`400 VALIDATION_ERROR`) |
| `tests/integration/bookings.test.ts` | 11 | `POST /api/events/:id/book` (`201`, seat decrement, `totalPrice = price × tickets` snapshot), invalid ticket counts `0`/`-1`/`1.5`/`"2"` (`400`, seats unchanged), insufficient seats (`409`), past event (`409`), missing token (`401`), **concurrent last-seat booking** (`Promise.all` yields `[201, 409]`, `seatsAvailable === 0`, 1 `CONFIRMED` booking), `POST /api/bookings/:id/cancel` by owner (`200`, `CANCELLED`, seats restored), cancel by non-owner (`403`), double cancellation (`409`), cancel after event started (`409`), `GET /api/bookings/me` returns only caller's bookings with event details |

---

## Frontend Verification Note

There are **no automated frontend tests, by design**. The strict TDD Red–Green–Refactor rule applies to backend behaviour; frontend UI changes were verified via `npm run typecheck`, `npm run lint`, `npm run build`, and manual checks in the browser.

### Manual Flows Checked

- **Authentication**: Register new user and log in on `/register` and `/login`, including password visibility toggle (`PasswordInput.tsx`) and automatic logout/redirect on `401`.
- **Events Dashboard & Search (`/events`)**: Viewing upcoming events in local time and currency format, primary search row (query, category, quick clear) and collapsible advanced filters (venue, date range, price range) with active filter chips.
- **Ticket Booking Flow (`BookingModal.tsx`)**: Selecting ticket quantity, client-side validation, disabled Book states with explicit `"Sold out"` / `"Event started"` reasons, and confirmation celebration toast + click spark feedback.
- **My Bookings (`/bookings`)**: Viewing user bookings with snapshotted totals, conditional **Cancel** button (shown only for `CONFIRMED` bookings before the event starts), and cancellation animation with seat restoration.
- **Admin Event Management (`/admin`)**: Role-protected admin route (`AdminEventsPage.tsx`) for creating, editing, and deleting events and adding seats (`EventFormModal.tsx`).
- **Theming & Responsiveness**: Switching between light ("Ticket Paper") and dark ("Velvet House") themes via the navbar toggle (`ThemeContext.tsx`) and checking mobile/desktop layouts.

---

## API Overview

All protected routes require `Authorization: Bearer <token>`. Error responses use the consistent shape `{ "error": { "code": "STRING_CODE", "message": "Human readable message" } }`.

| Method & Path | Access | Description |
| --- | --- | --- |
| `GET /api/health` | Public | Liveness check (`200` `{ "status": "ok" }`) |
| `POST /api/auth/register` | Public | Register a new `USER` account (`201`, omits `passwordHash`) |
| `POST /api/auth/login` | Public | Authenticate and receive `{ "token": "..." }` (`200`) |
| `POST /api/events` | `ADMIN` | Create a new event (`201`) |
| `GET /api/events` | Authenticated | List upcoming events ordered by `dateTime` (`200`) |
| `GET /api/events/search` | Authenticated | Search upcoming events by `name`, `venue`, `category`, `from`, `to`, `minPrice`, `maxPrice` (`200`) |
| `PUT /api/events/:id` | `ADMIN` | Update an existing event (`200`) |
| `DELETE /api/events/:id` | `ADMIN` | Delete an event (`204`) |
| `POST /api/events/:id/book` | Authenticated | Book `tickets` for an upcoming event (`201`) |
| `POST /api/events/:id/add-seats` | `ADMIN` | Increase `seatsAvailable` by `seats` (`200`) |
| `GET /api/bookings/me` | Authenticated | List the logged-in user's bookings with event summaries (`200`) |
| `POST /api/bookings/:id/cancel` | Booking owner | Cancel a `CONFIRMED` booking before event start and restore seats (`200`) |

---

## Business Rules & Enforcement

1. **Unique event code**: Enforced by `@unique` on `Event.code` in `backend/prisma/schema.prisma` and mapped from Prisma `P2002` to `409 CONFLICT` in `backend/src/repositories/event.repository.ts`.
2. **Ticket count validation**: Must be an integer `>= 1` (`bookEventSchema` in `backend/src/schemas/booking.schema.ts`, validated in `backend/src/controllers/booking.controller.ts`) and `<= seatsAvailable` (checked atomically in `backend/src/repositories/booking.repository.ts`).
3. **No past events booked**: Enforced against server UTC time (`dateTime: { gt: input.now }`) inside `createBooking` in `backend/src/repositories/booking.repository.ts`.
4. **Booking record & price snapshot**: Stored as `CONFIRMED` with `totalPrice: event.price * input.tickets` (integer minor units) and `bookedAt: input.now` in `backend/src/repositories/booking.repository.ts`.
5. **Cancellation rules**: Ownership (`booking.userId !== input.userId` → `403`), single cancellation (`status: BookingStatus.CONFIRMED` → `CANCELLED` → `409` on repeat), pre-start check (`dateTime: { gt: input.now }` → `409`), and atomic seat restoration inside `cancelBooking` in `backend/src/repositories/booking.repository.ts`.
6. **Add seats**: Restricted to `ADMIN` in `backend/src/routes/event.routes.ts`, validated `seats >= 1` (`addSeatsSchema` in `backend/src/schemas/event.schema.ts`), and atomically incremented in `backend/src/repositories/event.repository.ts`.
7. **Upcoming events list & search**: Both `findUpcoming` and `search` enforce `dateTime > now` using server time (`new Date()`) in `backend/src/services/event.service.ts` and `backend/src/repositories/event.repository.ts`.
8. **Concurrency safety**: `createBooking` and `cancelBooking` wrap conditional `updateMany` seat/status updates inside `prisma.$transaction` in `backend/src/repositories/booking.repository.ts`.
9. **Admin vs user & role authority**: `requireAuth` (`backend/src/middleware/auth.middleware.ts`) verifies JWT payloads and `requireRole(Role.ADMIN)` (`backend/src/middleware/role.middleware.ts`) guards admin routes in `backend/src/routes/event.routes.ts`. Registration (`backend/src/schemas/auth.schema.ts`, `backend/src/repositories/user.repository.ts`) never accepts a `role` field and defaults to `USER` in `backend/prisma/schema.prisma`.
10. **Password policy & secrecy**: Minimum 8-character string enforced by `registerSchema` in `backend/src/schemas/auth.schema.ts`, hashed with `bcrypt` (`BCRYPT_SALT_ROUNDS = 10`) in `backend/src/services/auth.service.ts`, and `passwordHash` is excluded from `PublicUser` selection in `backend/src/repositories/user.repository.ts`.

---

## Third-Party Components & Dependencies

### React Bits UI Components (`frontend/src/components/reactbits/`)

All React Bits components below include `OptionalEffectBoundary.tsx` (a local React error boundary) and respect `prefers-reduced-motion`:

| File | Source | License |
| --- | --- | --- |
| `BlurText.tsx` | https://reactbits.dev/text-animations/blur-text | MIT + Commons Clause License Condition v1.0 — Copyright (c) 2026 David Haz |
| `ClickSpark.tsx` | https://reactbits.dev/animations/click-spark | MIT + Commons Clause License Condition v1.0 — Copyright (c) 2026 David Haz |
| `ShinyText.tsx` | https://reactbits.dev/text-animations/shiny-text | MIT + Commons Clause License Condition v1.0 — Copyright (c) 2026 David Haz |
| `SpotlightCard.tsx` | https://reactbits.dev/components/spotlight-card | MIT + Commons Clause License Condition v1.0 — Copyright (c) 2026 David Haz |

### Dependencies Added Beyond Base Spec (`AGENTS.md` Section 2)

- **Frontend**:
  - `react-router-dom` (`^7.18.7`) — client-side routing (`/login`, `/register`, `/events`, `/bookings`, `/admin`)
  - `motion` (`^15.0.2`) — animation runtime required by React Bits `BlurText`
  - `@tailwindcss/vite` (`^4.3.5`) — Tailwind CSS v4 Vite integration plugin
- **Backend**:
  - `@prisma/adapter-pg` (`^7.10.1`) & `pg` (`^8.23.1`) — PostgreSQL driver adapter required by Prisma 7
  - `dotenv` (`^18.0.10`) — environment variable loading from `.env`
  - `tsx` (`^4.23.15`) — TypeScript execution for `npm run dev` and `prisma/seed.ts`

---

## Screenshots

### Desktop

- **Sign In** — ![Sign in page](docs/Screenshots/Sign_in%20page.png)
- **Create Account** — ![Create account page](docs/Screenshots/Create_account.png)
- **Events Dashboard (Light Theme)** — ![Events page](docs/Screenshots/Events_page.png)
- **Events Dashboard (Dark Theme)** — ![Events dark theme](docs/Screenshots/events%20dark%20theme.png)
- **Events Dashboard (Dark Theme — Updated Footer PillNav)** — ![Events dark theme with PillNav](docs/Screenshots/event%20dark.png)
- **Book Ticket Modal** — ![Book ticket modal](docs/Screenshots/Book%20ticket.png)
- **Booking Confirmation** — ![After booking toast and updated seats](docs/Screenshots/After%20booking.png)
- **My Bookings (Light Theme)** — ![Bookings page](docs/Screenshots/Bookings%20page.png)
- **My Bookings (Dark Theme)** — ![Bookings dark theme](docs/Screenshots/Bookings%20dark%20theme.png)
- **My Bookings (Dark Theme — Updated Footer PillNav)** — ![Bookings dark theme with PillNav](docs/Screenshots/booking%20dark.png)
- **Cancelled Booking** — ![When ticket is cancelled](docs/Screenshots/when%20ticket%20canceled.png)

### Mobile

- **Sign In (Phone)** — ![Sign in page on phone](docs/Screenshots/sign%20in%20page%20phone.png)
- **Create Account (Phone)** — ![Create account page on phone](docs/Screenshots/create%20account%20phone.png)
- **Events Dashboard (Phone)** — ![Events page on phone](docs/Screenshots/Events%20page%20phone.png)
- **Hamburger Menu (Phone)** — ![Floating glass hamburger menu on phone](docs/Screenshots/hamburger%20phone.png)
- **Search Panel (Phone)** — ![Search panel on phone](docs/Screenshots/search%20phone.png)
- **More Filters (Phone)** — ![Advanced search filters on phone](docs/Screenshots/search%20phone%20more%20filter.png)
- **Book Ticket Modal (Phone)** — ![Book ticket modal on phone](docs/Screenshots/Book%20ticket%20phone.png)
- **Booking Confirmation (Phone)** — ![After booking confirmation on phone](docs/Screenshots/after%20booking%20phone.png)
- **My Bookings (Phone)** — ![Bookings page on phone](docs/Screenshots/Booking%20page%20phone.png)
- **Cancelled Booking (Phone)** — ![Ticket cancelled on phone](docs/Screenshots/ticket%20cancelled%20phone.png)

---

## Deployment

Not deployed.

---

## My AI Usage

Before coding, I researched booking platforms like BookMyShow and listed the features the assessment required. I used Claude to plan the work and to write detailed prompts for Antigravity. I chose this approach because I found that giving Antigravity short, vague instructions made it guess and hallucinate. Each prompt listed the exact files to change, the steps to follow, and what not to touch. Antigravity then wrote the code, and I checked each result before moving on.

I will tell you about my journey here:

1. So first when I got the assessment, I thought about how we can actually implement this. I searched many event booking sites online like BookMyShow
2. I understand some important features that should be mentioned strictly
3. Chatted with claude to plan the work, write prompts, and check the results.
4. Discussed with Antigravity about my project. 

I used AI for three parts. For the backend, I used it to write the tests first (RED) and then the code to make them pass (GREEN). For the database, it helped with the Prisma schema, migrations, and the seed script. For the frontend, it helped build the React pages and then the visual changes, such as the theme and the responsive layout.

The AI made mistakes, and I had to correct them. In the registration step, the AI wrote the whole registration layer in one commit, even though only one test existed. I found this when I reviewed the commit history. I did not rewrite the history. I added tests for the extra behaviour afterwards. In the duplicate email step, the git diff looked like code was deleted, but the code had only moved inside a try/catch block. I checked the file and confirmed the behaviour was correct. Some test runs failed randomly because test files shared the same database at the same time, so I changed the test command to run the files one by one. Some visual experiments did not look good, so I reverted them.

I checked the work myself. In each RED step, I read the failure output to make sure the test failed for the right reason, not because of a setup error. I ran the test suite, typecheck, lint, and build. For the booking rules, I checked the database state and the concurrency test where two users book the last seat. The frontend has no automated tests, so I tested the main flows by hand in the browser: register, login, search, book, cancel, and admin edits, on desktop and phone sizes.

I made some decisions myself. I stored prices as whole cents to avoid decimal errors. I used a database increment for seat counts instead of reading and writing the number. Near the end, when time was short, I combined the RED and GREEN steps for search filters, but kept them as separate commits. If I had more time, I would write my own test plan before asking the AI for code, and keep each prompt smaller from the start.

You can see the chat sessions in the prompts/ folder (actually I started to export and save that after some time. So the first chat sessions will be missing)

I used AI to help edit the English in this section.