# AGENTS.md: Event Ticket Booking System

This file is the single source of truth for any AI assistant working in this repository.
Read it fully before every task. If a request conflicts with this file, stop and say so
instead of silently deviating. If something is unclear, ask one short question before coding.

---

## 1. Project summary

A full-stack **Event Ticket Booking System** built for a TDD kata assessment.
Users register and log in, browse and search upcoming events, book tickets, and cancel bookings.
Admins create, update and delete events and add seats.

The assessment is graded on: **TDD process (commit history)**, clean code, test quality,
UI/UX, and **transparent AI usage**. Process matters as much as the final app.

---

## 2. Tech stack (fixed, do not substitute)

| Layer | Choice |
|---|---|
| Backend | Node.js + **TypeScript** + **Express** |
| Database | **PostgreSQL** (never in-memory, never mocked as the real DB) |
| ORM | **Prisma** |
| Validation | **Zod** |
| Auth | **JWT** (access token) + **bcrypt** password hashing |
| Backend tests | **Vitest** (or Jest) + **Supertest**, against a separate test database |
| Frontend | **React** (Vite) + **TypeScript** + **Tailwind CSS** + HTML5/CSS3 |
| Frontend tests | Vitest + React Testing Library (for key components/hooks) |
| Tooling | ESLint, Prettier, GitHub Actions (run tests on push) |

Rules:
- Do **not** add new frameworks, ORMs, or major libraries without asking first.
- Do **not** use an in-memory database (SQLite `:memory:`, mongodb-memory-server, etc.) as the app database.
- Pin dependency versions through the lockfile. Commit the lockfile.

---

## 3. Repository layout

```
/
├── AGENTS.md
├── README.md
├── prompts/                 # raw AI chat exports (never edited, see section 9)
├── backend/
│   ├── prisma/              # schema.prisma, migrations, seed.ts
│   ├── src/
│   │   ├── config/          # env loading, constants
│   │   ├── routes/          # route definitions only
│   │   ├── controllers/     # HTTP layer: parse request, call service, shape response
│   │   ├── services/        # business logic and rules (the heart of the app)
│   │   ├── repositories/    # all Prisma/database access
│   │   ├── middleware/      # auth, role guard, validation, error handler
│   │   ├── schemas/         # Zod schemas
│   │   ├── errors/          # custom error classes (AppError subclasses)
│   │   └── app.ts / server.ts
│   └── tests/               # unit (services) + integration (API with Supertest)
└── frontend/
    └── src/
        ├── api/             # API client (single place for fetch/axios)
        ├── components/
        ├── pages/
        ├── context/         # auth context
        ├── hooks/
        └── types/
```

Dependency direction is strictly: `routes → controllers → services → repositories → database`.
Controllers never touch Prisma. Services never touch `req`/`res`.

---

## 4. Data model

**User**: `id`, `name`, `email` (unique), `passwordHash`, `role` (`USER` | `ADMIN`), `createdAt`

**Event**: `id`, `code` (**unique**), `name`, `venue`, `category` (concert | conference | sports | theatre),
`dateTime` (UTC), `price` (decimal or integer minor units, never float), `seatsAvailable` (int ≥ 0), `createdAt`, `updatedAt`

**Booking**: `id`, `userId`, `eventId`, `tickets` (int ≥ 1), `totalPrice`, `bookedAt`,
`status` (`CONFIRMED` | `CANCELLED`)

Notes:
- `totalPrice` is **snapshotted at booking time** = event price at that moment × tickets.
  Later price edits must never change existing bookings.
- Store all date-times in **UTC**. Compare against server time, never trust client time.
- Never use JS `number` floating-point arithmetic for money. Use integer minor units or Prisma `Decimal`.

---

## 5. API contract (implement exactly, do not rename or add routes casually)

### Health (public)
- `GET /api/health`: public liveness check, returns `200` `{ "status": "ok" }`

### Auth
- `POST /api/auth/register`: public
- `POST /api/auth/login`: public, returns JWT

### Events (all require a valid token)
- `POST /api/events`: **Admin only**, create event
- `GET /api/events`: list **upcoming** events
- `GET /api/events/search`: filter by name, venue, category, date range, price range (query params, combinable)
- `PUT /api/events/:id`: **Admin only**, update event
- `DELETE /api/events/:id`: **Admin only**, delete event

### Bookings (all require a valid token)
- `POST /api/events/:id/book`: body `{ "tickets": 2 }`; seats decrease by that amount
- `POST /api/events/:id/add-seats`: **Admin only**, body `{ "seats": 50 }`
- `GET /api/bookings/me`: the logged-in user's bookings
- `POST /api/bookings/:id/cancel`: only the user who made the booking

### Error responses
Use one consistent shape: `{ "error": { "code": "STRING_CODE", "message": "Human readable message" } }`

| Status | When |
|---|---|
| 400 | Validation failure (bad tickets count, malformed body) |
| 401 | Missing/invalid/expired token |
| 403 | Authenticated but not allowed (non-admin on admin route, cancelling someone else's booking) |
| 404 | Event or booking not found |
| 409 | Conflict (duplicate event code, booking a past event, double cancellation, not enough seats) |

---

## 6. Business rules (non-negotiable, each needs tests)

1. **Unique event code.** No two events share a code. Creating or updating to an existing code is rejected with a clear error (409).
2. **Ticket count.** Must be a whole number, at least 1, and not more than seats available. Reject `0`, negatives, decimals, strings, `null`, missing values. On any rejection, `seatsAvailable` must be unchanged.
3. **No past events.** An event whose date-time has passed cannot be booked.
4. **Booking record.** Every successful booking stores user, event, tickets, `totalPrice`, booking date-time, and status `CONFIRMED`.
5. **Cancellation.** Only the booking's owner may cancel, and only **before the event starts**. Cancelling sets status `CANCELLED` and **returns the tickets to `seatsAvailable`**. A booking cannot be cancelled twice.
6. **Add seats.** Admin only; `seats` must be a positive whole number; increases `seatsAvailable`.
7. **Upcoming list.** `GET /api/events` returns only events in the future.
8. **Concurrency safety.** Booking and cancelling must run inside a **database transaction** with an atomic seat update (for example a conditional `updateMany` where `seatsAvailable >= tickets`, or a row lock). Two simultaneous bookings must never oversell. Add a test for this.
9. **Admin vs user.** Admin-only endpoints return 403 for normal users. Role comes from the token/DB, never from the request body. Registration must not let a user self-assign `ADMIN`.
10. **Password.** Must be a string of at least 8 characters. Empty or missing passwords are rejected with 400 VALIDATION_ERROR. Passwords are never returned or logged.

---

## 7. Development workflow: strict TDD (this is the most important section)

Work in **tiny vertical slices, one behaviour at a time**. Every behaviour follows:

1. **RED**: write one failing test for a single behaviour. Run it. Confirm it fails **for the right reason**. Stop and show the failure.
2. **GREEN**: write the **minimum** code to pass. Run the full suite. Confirm green.
3. **REFACTOR**: clean up with tests still green. No behaviour change.

Hard rules:
- **Never write implementation code before a failing test exists for it.**
- Never write the tests and the implementation in the same step.
- Never generate a whole feature, module, or "the entire backend" in one go.
- Do not edit a test just to make it pass. If a test is wrong, say why and fix it deliberately in its own change.
- Never delete or skip (`.skip`, `.only`) tests to get green.
- Cover edge cases: boundaries (0, 1, exactly-equal-to-available, available + 1), invalid types, missing auth, wrong role, not found, repeated actions.
- Test names describe behaviour, for example `rejects booking when tickets exceed seats available`.
- Service-layer logic gets unit tests; endpoints get integration tests with Supertest on a real test database. Reset DB state between tests.
- Keep coverage high (target ≥ 90% on services and controllers) and report it.

After each step, tell the human exactly: what you changed, which command to run, and the expected result.

---

## 8. Git and commit rules

- One logical change per commit. **Commit often.** Never squash, amend published history, or rewrite history. The Red-Green-Refactor trail must be visible.
- Use Conventional Commits with the TDD phase visible:
  - `test(bookings): add failing test for rejecting past-event booking` (RED)
  - `feat(bookings): reject booking for events that already started` (GREEN)
  - `refactor(bookings): extract event-started check into helper` (REFACTOR)
- Other prefixes: `chore:`, `docs:`, `style:`, `ci:`, `fix:`.
- **Every commit where AI helped must include a co-author trailer**, separated from the message body by blank lines:

```
feat(auth): implement user registration endpoint

Used an AI assistant to draft the controller/service skeleton, then
added password hashing and duplicate-email handling manually.

Co-authored-by: <AI Tool Name> <AI@users.noreply.github.com>
```

(Replace the name and email with the real tool being used, for example `Claude <noreply@anthropic.com>`. Be consistent.)

- When you suggest a commit, always provide the full message including the trailer and a short, honest note of what the AI did vs. what the human did.
- The repository is **fresh**: do not copy code from earlier projects or other repositories. No plagiarism.

---

## 9. AI usage transparency (graded)

- Remind the human to save **every** chat/session export into `prompts/` **exactly as exported** (`.md`, `.json`, `.jsonl`, `.txt`, or share links). Never summarise, edit, or convert them. Only credentials, personal info and local paths may be redacted.
- Help maintain a running list in `docs/ai-notes.md` (tool used, what for, what went wrong, what the human fixed). This feeds the README's **"My AI Usage"** section.
- Be honest about uncertainty. If you are guessing, say so. If you made an error, say so plainly.

---

## 10. Code quality standards

- **SOLID**, small functions, single responsibility, meaningful names, no magic numbers (use constants/enums).
- Strict TypeScript: `strict: true`, no `any` (use `unknown` + narrowing), no non-null assertions to dodge errors.
- Validate **all** external input at the boundary with Zod. Never trust request bodies, params or query strings.
- Throw typed errors (`ValidationError`, `NotFoundError`, `ForbiddenError`, `ConflictError`, `UnauthorizedError`); one central error-handling middleware maps them to responses.
- Comments explain **why**, not what. Public service functions get short doc comments.
- No dead code, no commented-out code, no stray `console.log` (use a logger or remove).
- Prefer composition and dependency injection (pass repositories into services) so services are unit-testable without a database.

---

## 11. Security rules

- Hash passwords with bcrypt (cost ≥ 10). Never store or log plaintext passwords or tokens.
- Never return `passwordHash` in any response.
- Secrets live in `.env` (gitignored). Provide `.env.example` with placeholder values only. **Never commit real secrets.**
- JWT secret and expiry come from env. Verify tokens in middleware; reject expired or tampered tokens (401).
- Use Prisma parameterised queries only. No string-built SQL.
- Enable CORS only for the frontend origin; add basic security headers (for example `helmet`) and rate limiting on auth routes.
- Authorization checks live on the server, always. Hiding a button in the UI is never enough.

---

## 12. Frontend rules

- React function components + hooks, TypeScript, Tailwind for styling. No inline style soup; no CSS frameworks other than Tailwind.
- All HTTP calls go through the single `api/` client. Attach the token there. Handle 401 by logging out.
- Required screens: **Register, Login, Events dashboard (upcoming), Search/Filter, Book flow (choose ticket count), My Bookings (with Cancel), Admin UI (add / update / delete event, add seats).**
- **Book button** lets the user choose the number of tickets, and is **disabled** if the event is sold out or has already started. Show clear reasons ("Sold out", "Event started").
- **Cancel button** appears only on bookings that are `CONFIRMED` and whose event has not started.
- Admin UI is visible only to admins (and still enforced by the backend).
- Every async view has **loading, empty, and error states**. Use toasts/inline messages for success and failure. Validate forms client-side with friendly messages (server stays the authority).
- Design goals: modern, visually distinctive, **fully responsive (mobile first)**, accessible (semantic HTML, labels, focus states, sufficient contrast, keyboard friendly), consistent spacing and a small design-token palette. This is the area to show creativity, but never at the cost of the rules above.
- Display money and dates in a readable, locale-aware format; convert UTC to local time only for display.

---

## 13. README requirements (final deliverable)

`README.md` must contain: project explanation; backend and frontend setup/run instructions (env vars, migrations, seed admin, how to run tests); API overview; **screenshots**; a **test report** (test run output and coverage summary); and a detailed **"My AI Usage"** section (tools used, how they were used, honest reflection on the impact on workflow). Optional: link to the deployed app.

---

## 14. DO

- Do work one small step at a time and wait for confirmation (run tests, commit) before moving on.
- Do show the failing test output before writing implementation.
- Do keep services pure and testable; keep controllers thin.
- Do write a seed script (admin user + sample events across categories, including a past event and a sold-out event for demo and tests).
- Do flag spec ambiguities and ask rather than assume.
- Do mention trade-offs and why you chose an approach, so the human can explain it in the interview.

## 15. DO NOT

- Do not skip RED. Do not write code and tests together.
- Do not add features, endpoints, or fields not in the spec without asking.
- Do not use an in-memory database, floating-point money, or `any`.
- Do not trust client input, client time, or client-sent roles.
- Do not commit secrets, `.env`, `node_modules`, build output, or coverage artifacts.
- Do not squash, rebase, or rewrite commit history.
- Do not copy code from other repos or previous assessments.
- Do not edit, summarise, or "tidy" anything in `prompts/`.
- Do not generate large unreviewed code dumps. The human must understand every line they commit.
- Do not fake test results or claim tests pass without them having been run.

---

## 16. Definition of done (per feature)

- [ ] Failing test(s) written first and shown red
- [ ] Minimal implementation, all tests green
- [ ] Refactored, lint and type-check clean
- [ ] Edge cases and error paths tested
- [ ] Commits follow RED / GREEN / REFACTOR with co-author trailer
- [ ] Chat session saved unedited in `prompts/`
- [ ] `docs/ai-notes.md` updated
