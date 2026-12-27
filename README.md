# 🐾 StrayPaws

StrayPaws is a full-stack animal rescue, reporting, adoption and fostering platform.

- **Citizens** report stray, injured, sick or abandoned animals, track their reports, browse animals and apply to adopt or foster, and manage their profile.
- **Volunteers** coordinate rescues (accept → rescue or reject reports) and review adoption/fostering applications.
- **Shelter administrators** manage animal listings (add/edit/archive/restore), approve applications (which automatically updates the animal's status), and manage user roles.

The app keeps the original green/light StrayPaws visual identity (`#F8F7F2` background, green-800/900 headings, rounded cards with soft shadows) and is implemented in JavaScript (React + Vite + Tailwind CSS v4 on the frontend, Node.js + Express on the backend). Reporting a stray optionally includes dropping a pin on a Leaflet / OpenStreetMap map (with browser "Use my location"), so animals in woods or fields without street names can still be located.

---

## 1. Quick start

### Prerequisites

- Node.js 20+ (tested on Node 26)
- npm

### Backend

```bash
cd backend
npm install
cp .env.example .env   # optional in development; review the values
npm start              # http://localhost:3000 (or: npm run dev for auto-reload)
```

On first start the backend:

- seeds ten starter animals (Tomo, Medo, Rio, Kiwi, Loki, Pahulja, Milo, Mrvica, Garov and Kiki) into `backend/data/animals.json` **only if that file is empty**; their photos are bundled in `frontend/public/animals/` (served at `/animals/...`);
- creates an initial Shelter administrator **only if no Shelter user exists yet**:

| Environment | Email | Password |
| --- | --- | --- |
| development / test (defaults) | `shelter@straypaws.local` | `Shelter123!` |
| production | `ADMIN_EMAIL` + `ADMIN_PASSWORD` must both be set, otherwise no admin is created |

Change the admin password (Profile → Change password) after the first login, especially outside local development.

Existing records in `backend/data` are never overwritten by seeding: the original users and report were preserved when the seed ran.

### Frontend

```bash
cd frontend
npm install
npm run dev            # http://localhost:5173 (proxies /api and /uploads to :3000)
```

Other scripts: `npm run build`, `npm run preview`, `npm run lint`.

### Tests

```bash
cd backend
npm test
```

The suite uses `node:test`, a temporary data/upload directory and a random port, so it never touches your real `backend/data`. See section 8 for details.

---

## 2. Environment variables (`backend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `NODE_ENV` | `development` | `development`, `production` or `test`. In production `SESSION_SECRET` and an explicit admin seed are required. |
| `PORT` | `3000` | Backend HTTP port. |
| `SESSION_SECRET` | dev-only fallback | **Required in production.** Use a long random value (`openssl rand -hex 32`). |
| `CLIENT_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated list of origins allowed for credentialed CORS. |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | dev defaults `shelter@straypaws.local` / `Shelter123!` | Initial Shelter administrator. In production only used when both are non-empty. |
| `SEED_ADMIN` | `true` | Set to `false` to disable admin auto-seeding. |
| `DATA_DIR` | `backend/data` | Directory for JSON data files and `sessions.json`. |
| `UPLOAD_DIR` | `backend/uploads` | Directory for uploaded images. |
| `LOGIN_RATE_LIMIT_MAX` | `20` per 15 min | Failed + successful login attempts per IP+email. |
| `REGISTER_RATE_LIMIT_MAX` | `20` per hour | Registrations per IP. |
| `API_RATE_LIMIT_MAX` | `2000` per 15 min | General API requests per IP. |
| `BCRYPT_ROUNDS` | `10` | Password hashing cost. |

`backend/.env` is git-ignored. Never commit real secrets.

---

## 3. Roles & permissions

| Capability | Citizen | Volunteer | Shelter (admin) |
| --- | :---: | :---: | :---: |
| Register / login / edit own profile / change password | ✅ | ✅ | ✅ |
| Submit animal reports, view own reports | ✅ | ✅ | ✅ |
| View public active reports, browse animals | ✅ | ✅ | ✅ |
| Apply to adopt / foster, view own applications | ✅ | ✅ | ✅ |
| See reporter names | ❌ | ✅ | ✅ |
| Accept / rescue / reject reports | ❌ | ✅ | ✅ |
| List all applications and approve / reject them | ❌ | ✅ | ✅ |
| Add / edit / archive / restore animals, upload animal photos | ❌ | ❌ | ✅ |
| List users and change user roles | ❌ | ❌ | ✅ |

All permissions are enforced on the backend (`requireAuth`, `requireRole` middleware and controller-level ownership checks). The frontend `ProtectedRoute` and role-based navigation are UX only.

**Registration always creates a `Citizen`.** Any `role` value sent in the registration request body is ignored. A Shelter admin promotes users with `PATCH /api/users/:id/role`; admins cannot change their own role and the last Shelter admin cannot be demoted.

---

## 4. Features

### Animal management
- Fields: name, type, breed, age, gender, size, location, description, healthInfo, image, status.
- Statuses: `Available`, `Adopted`, `In Foster Care`.
- Server-side filters: `search` (name, breed, description, location, type), `type`, and (staff only) `status` and `includeArchived=true`. The public Adoption page exposes name search and animal type only; both are kept in the page URL (`/adoption?search=...&type=Dog`), so opening an animal and coming back (browser Back or "Back to Animals") keeps the filter instead of resetting to all animals.
- Archive is a soft delete (`DELETE /api/animals/:id`), restored via `POST /api/animals/:id/restore`. Archived animals are hidden from the public and reject applications/reviews, but remain linked to existing applications and can be viewed by staff.
- Photo upload is part of the animal form: the HTML form posts `multipart/form-data` with a `photo` file input, which Express parses with `multer`. Files must be JPEG/PNG/WebP, are validated by magic bytes (not just MIME/extension), limited to 5 MB and stored with a random UUID filename. On edit, leaving the file input empty keeps the current photo.

### Applications (Adoption / Fostering)
- Citizens submit `POST /api/applications` with `animalId`, `type` (`Adoption` | `Fostering`), phone, reason, and optional name/email (defaulting to profile values). Only allowed when the animal is not archived and its status is `Available`.
- Duplicate active applications (`Pending`, `Approved`) for the same animal by the same user are rejected with `409`.
- Statuses & transitions: `Pending → Approved | Rejected`; `Approved` and `Rejected` are terminal.
- Approving an Adoption sets the animal status to `Adopted`; approving Fostering sets it to `In Foster Care`. Approval is blocked (`409`) if the animal is archived, already `Adopted` or already `In Foster Care`.
- The application stores a snapshot of the animal's name and type plus the applicant's contact details, so it stays readable even if the animal is later archived.
- Applicants can view their own applications (`GET /api/applications/mine`); staff can list/filter all applications and approve or reject pending ones.

### Reports
- Fields: `type` (Dog/Cat/Bird/Rabbit/Other — same list as shelter animals), `otherType` (required free-text animal type of 2–60 characters only when `type` is `Other`, e.g. `Ferret`; ignored otherwise), `location` (text), optional map pin `lat` / `lng`, `condition` (Stray/Injured/Sick/Abandoned), `urgency` (Normal/High/Emergency), `description`, optional `photo`. `location` is required only when no pin is dropped; a pin-only report is valid. `description` is optional when a photo is attached (photo-only reports are accepted); without a photo it is required and must be at least 5 characters. The report form reveals the "What type of animal is it?" box only when **Other** is selected; public and staff views show it as `Other (Ferret)`.
- Map pin: the report form shows a Leaflet / OpenStreetMap picker (free tiles, no API key). Citizens can click/tap the map, drag the pin, or press **Use my location** (browser geolocation) — useful where there are no streets. Coordinates are sent as hidden form fields, validated on the server (numbers; latitude −90..90, longitude −180..180; both required together), and stored as numbers on the report. Report cards show an **Open in Google Maps** link that uses the coordinates when present (otherwise the location text); no embedded map is rendered on the cards.
- Statuses & transitions: `Pending → In Progress | Rejected`; `In Progress → Rescued | Rejected`; `Rescued` and `Rejected` are terminal (no reopening or returning to `Pending`).
- Staff update status via `PATCH /api/reports/:id/status` with optional `resolutionNote`; accepting records who accepted and when, resolving records who resolved and when. Reports have no status history array.
- Public report list (`GET /api/reports`) is sanitised: no reporter identity, user IDs or staff IDs. Staff receive the full view; `GET /api/reports/mine` returns the caller's own reports.

### Home page
- Introduction and mission, real **platform statistics** (animals rescued, available, adopted, community members) from `GET /api/stats`, **featured available animals** with links to their detail pages, reporting/adoption CTAs and an explanation of how the platform works.
- Statistics are aggregate counts only; no personal data is exposed publicly.

### Dashboards & profile
- `GET /api/dashboard` returns `{ role, stats }` with a small set of useful role-specific counts:
  - Citizen: `totalReports`, `activeReports`, `totalApplications`, `approvedApplications`.
  - Volunteer: `pendingReports`, `inProgressReports`, `rescuedReports`, `pendingApplications`.
  - Shelter: `totalAnimals`, `availableAnimals`, `activeReports`, `pendingApplications`, `totalUsers`.
- Profile page: edit name, email (unique) and phone (initials avatar only — no photo upload or location field); change password (verifies current password, rotates session, keeps user logged in); view own reports and applications.
- There are no notifications, notification polling, or activity log. All timestamps are ISO strings rendered in local time.

### UI/UX
- Loading states (skeletons/spinners), empty states, error alerts with retry, field-level validation errors, success banners, and confirmation dialogs for every destructive/status-changing action (no browser `alert()`/`confirm()`).
- Responsive navigation with a mobile hamburger menu, role-aware links, profile link, and logout.
- Reusable components: `Alert`, `AnimalCard`, `ConfirmDialog`, `EmptyState`, `Loading/PageLoader/Spinner`, `ProtectedRoute/Forbidden`, `StatCard`, `StatusBadge`.
- Shared frontend helpers: `utils/format.js` (dates, initials, image fallback).
- 404 page and access-denied screen.

### Form handling (HTML forms, `express.urlencoded` and redirects)
- Every data-entry form is a native HTML `<form method="post">` that submits straight to its Express route (no `fetch`): login, register, profile edit, password change, adoption/fostering application, report an animal, add/edit animal.
- Text forms post `application/x-www-form-urlencoded` data, parsed by `express.urlencoded({ extended: false })`. Forms with an optional photo (report, add/edit animal) post `multipart/form-data` with the file in the `photo` field, parsed by `multer`.
- Express validates the fields with the same server-side validator used by the JSON API (HTML `required`, `type="email"`, `minLength`, `maxLength` attributes give quick browser hints only).
- After a successful POST the browser is redirected with HTTP `303` (Post/Redirect/Get) to a normal page with `?success=...`, e.g. register → `/login?success=...`, login → `/dashboard`, profile/applications/reports → `/profile?success=...`, animal save → `/admin/animals?success=...`.
- On an error, the central error handler redirects back to the form page (hidden `returnTo` field, restricted to local paths) with `?error=...`, which the page displays as an error alert.
- The JSON API (`/api/...` with `application/json`) is kept for the interactive actions that use `fetch` (status buttons, archive/restore, role changes, dialogs) and for the automated tests. It is the same controllers/services, so responses are JSON when the request is JSON and redirects when the request is an HTML form.

---

## 5. API overview

Base URL: `/api`. JSON requests receive JSON responses; HTML form submissions (`application/x-www-form-urlencoded` or `multipart/form-data`) are answered with `303` redirects as described under Form handling.

| Method & path | Access | Purpose |
| --- | --- | --- |
| `GET /api/test` | public | Health message (preserved from original app) |
| `POST /api/auth/register` | public | Register (always Citizen) |
| `POST /api/auth/login` | public (rate limited) | Login, regenerates session |
| `GET /api/auth/me` | any | Current sanitized user or `null` |
| `POST /api/auth/logout` | any | Destroy session |
| `GET /api/users/me` | authenticated | Own profile |
| `POST /api/users/me` | authenticated | Profile update from the HTML form (redirect) |
| `PATCH /api/users/me` | authenticated | Update own profile (role ignored) |
| `POST /api/users/me/password` | authenticated | Password change from the HTML form (redirect) |
| `PATCH /api/users/me/password` | authenticated | Change password (session rotated) |
| `GET /api/users` | Shelter | List users with report/application counts |
| `PATCH /api/users/:id/role` | Shelter | Change a user's role |
| `GET /api/animals` | public | List animals with filters (`search`, `type`; staff: `status`, `includeArchived`) |
| `GET /api/animals/:id` | public (staff for archived) | Animal details |
| `POST /api/animals` | Shelter | Create animal (JSON API, or HTML form with optional `photo` file → redirect) |
| `POST /api/animals/:id` | Shelter | Update animal from the HTML form (optional `photo` file → redirect) |
| `PATCH /api/animals/:id` | Shelter | Update animal (partial allowed) |
| `DELETE /api/animals/:id` | Shelter | Archive animal (soft delete) |
| `POST /api/animals/:id/restore` | Shelter | Restore archived animal |
| `GET /api/reports` | public / staff | Public sanitised list; full list for staff |
| `GET /api/reports/mine` | authenticated | Own reports |
| `POST /api/reports` | authenticated | Submit report (JSON API, or HTML form with optional `photo` file → redirect) |
| `GET /api/reports/:id` | public / staff | Sanitised detail; full for staff |
| `PATCH /api/reports/:id/status` | Volunteer/Shelter | Update report status + optional resolution note |
| `POST /api/applications` | authenticated | Submit adoption/fostering application |
| `GET /api/applications/mine` | authenticated | Own applications |
| `GET /api/applications` | Volunteer/Shelter | List/filter applications |
| `GET /api/applications/:id` | staff or owner | Application detail (with animal summary) |
| `PATCH /api/applications/:id/status` | Volunteer/Shelter | Approve or reject a pending application |
| `GET /api/dashboard` | authenticated | Role-specific `{ role, stats }` |
| `GET /api/stats` | public | Aggregate platform statistics for the Home page |
| `GET /uploads/:filename` | public | Serve uploaded image with `nosniff` |

Form endpoints (login, register, profile, password, applications, reports, animal save) receive urlencoded or multipart fields and respond with `303` + `Location`; diagnostic messages are passed as `?success=` or `?error=`. Errors use consistent shapes for JSON: `{ message }` or `{ message, errors: { field: "..." } }` with appropriate status codes (`400`, `401`, `403`, `404`, `409`, `413`→`400`, `429`, `500`).

---

## 6. Architecture & file structure

```
backend/
  config.js              env-driven configuration
  constants.js           roles, statuses, allowed transitions, enums
  app.js                 Express app assembly (security, session, json + urlencoded parsing, routes, errors)
  server.js              HTTP listener
  middleware/
    auth.js              attachUser (fresh user from store), requireAuth, requireRole
    errorHandler.js      notFound + centralized error handling (JSON errors, or redirect with ?error= for forms)
    rateLimit.js         in-memory rate limiter factory
    upload.js            multer memory storage for the form "photo" field (5 MB limit, MIME filter)
  routes/                thin routers per resource (auth, users, animals, reports, applications, dashboard, stats)
  controllers/           request validation + orchestration + JSON response or form redirect
  services/
    jsonStore.js         atomic JSON file store (temp file + rename, cached, clone-on-read)
    db.js                named store registry
    users.js animals.js reports.js applications.js
    sessionStore.js      file-backed express-session store (sessions survive restart)
    seed.js              idempotent seeding of starter animals and initial admin
  utils/
    validation.js        HttpError + validator helpers + image reference rule
    forms.js             HTML form detection, safe returnTo paths, 303 redirect helper
    uploads.js           magic-byte image check + random-filename save
    session.js           promisified session regenerate/save/destroy
  data/                  users.json, animals.json, reports.json, applications.json, sessions.json
  uploads/               uploaded images (random names)
  tests/api.test.js      integration test suite (node:test)
  .env.example

frontend/src/
  api/client.js          fetch wrapper for JSON calls (ApiError, credentials)
  context/
    AuthContext.jsx      AuthProvider (session bootstrap, logout)
    useAuth.js           AuthContext + useAuth hook
  constants.js           option lists and status flows mirroring backend
  utils/format.js        date formatting, initials, image placeholder/fallback, Google Maps link builder
  utils/map.js           Leaflet tile layer/attribution, marker icon, default map center
  components/            Navbar, Footer, AnimalCard, Alert, ConfirmDialog, EmptyState,
                         Loading, ProtectedRoute, StatCard, StatusBadge, LocationPicker,
                         MapLink
  pages/                 Home, Adoption, AnimalDetails, ReportAnimal, ActiveReports,
                         Login, Register, Dashboard, Profile, Applications,
                         ApplicationDetails, AdminAnimals, AdminAnimalForm, AdminUsers, NotFound
  App.jsx, main.jsx, index.css
```

### Data storage & persistence

- **Storage:** JSON files in `backend/data` via `JsonStore`. Writes are atomic (write temp file + rename) and each read returns a deep clone, so callers cannot mutate cached data accidentally.
- **Sessions:** stored in `backend/data/sessions.json` (custom `express-session` store), so logins survive backend restarts. Session ID is regenerated on login and password change. Verified by an automated restart test that drops all cached modules, restarts the server on the same data directory and reuses the old cookie.
- **Uploads:** files stored in `backend/uploads`; the URL is stored on the owning animal or report record.
- **No database server is used.** This is intentional for the current scope (single-process deployment, small data volume, simple setup).

### Database migration evaluation (not executed)

Moving from JSON files to a relational database (e.g., PostgreSQL) was evaluated but **not performed** (the requirements ask to document the evaluation, not migrate).

**Why consider migrating**
- Concurrent writes: atomic rename protects against corrupt files, but concurrent processes (more than one backend instance) would still lose updates because read-modify-write happens per process. A DB gives row-level transactions and unique constraints.
- Referential integrity: applications/reports reference users and animals by ID with no foreign keys today. Cascading deletes/updates and consistency would be enforced by the DB.
- Querying & pagination: filters/search/stats currently load whole collections into memory; SQL indexes handle growth and pagination cleanly.
- Sessions: DB/Redis-backed sessions scale horizontally and can be cleaned up server-side.
- Backup/ops: managed backups, point-in-time recovery and migrations tooling.

**Risks / costs**
- Migration effort: schema design, data migration script, transaction handling, connection pooling, new configuration/secrets, Docker/dev DB setup.
- The current data set is tiny (handful of users/animals/reports), so the immediate benefit is small; premature migration adds operational overhead.
- Lost simplicity: local setup currently requires no database; tests run without external services.
- Behavior drift risk around case-insensitive email uniqueness and JSON column mapping.

**Recommended target schema (if/when needed)**
- `users(id pk, name, email unique citext, password_hash, role, phone, created_at, updated_at)`
- `sessions(sid pk, sess jsonb, expire timestamptz)`
- `animals(id pk, name, type, breed, age, gender, size, location, description, health_info, image, status, archived, archived_at, created_by fk users, created_at, updated_at)`
- `reports(id pk, user_id fk users, type, location, condition, urgency, description, photo, status, resolution_note, accepted_by fk users, accepted_at, resolved_by fk users, resolved_at, created_at, updated_at)`
- `applications(id pk, user_id fk users, animal_id fk animals, animal_name snapshot, animal_type snapshot, type, name, email, phone, reason, status, created_at, updated_at)`

**Migration plan (when undertaken)**
1. Add a repository/data-access layer behind the existing service functions (this codebase already funnels storage through `services/db.js` + service modules, which keeps controller/routes untouched).
2. Introduce PostgreSQL + a migration tool (e.g., `node-pg-migrate` or Prisma/Knex), define schema and indexes (users.email, animals filters, reports.status, applications.animal_id/user_id/status).
3. Write a one-time import script that reads the JSON files and inserts rows in FK order (users → animals → reports → applications), preserving existing IDs as UUID/text keys.
4. Swap `JsonSessionStore` for `connect-pg-simple` (or Redis).
5. Replace service internals with SQL queries wrapped in transactions (especially application approval + animal status update).
6. Run dual verification against the existing test suite (swap in a test database), add DB-specific tests for constraints (unique active application, last admin rule), then cut over with a backup/rollback plan.
7. Add pagination to list endpoints once data grows.

---

## 7. Security improvements

- **Passwords:** bcryptjs hashing (cost 10, configurable via `BCRYPT_ROUNDS`); password hashes are never returned by any endpoint or stored in session data. Login compares against a dummy hash when the user does not exist to reduce timing/user-enumeration differences.
- **Sessions:** `express-session` with httpOnly, SameSite=Lax cookies (`straypaws.sid`), `secure` in production, 7-day expiry, regenerated on login and password change, destroyed on logout. Session secret comes from `SESSION_SECRET` (required in production).
- **RBAC:** enforced server-side on every protected route (`requireAuth`, `requireRole`). Registration ignores role injection. Admin self-demotion and removing the last Shelter admin are blocked.
- **IDOR prevention:** reports `mine` vs public/staff views; applications only visible to staff or the owning user; profile updates only touch the caller; public report endpoints omit reporter identity, user IDs and staff IDs.
- **Input validation:** centralized validator on every mutating endpoint (types, lengths, enums, email/phone formats, required fields, partial-update rules), body size limit 100 KB. HTML forms use the same validation; errors redirect back with a message.
- **Form handling:** HTML forms are detected by content type (`application/x-www-form-urlencoded` / `multipart/form-data`); redirects only target local `returnTo` paths (no open redirects). After login the browser is redirected with `303` (Post/Redirect/Get).
- **File uploads:** uploaded with the animal/report HTML form (`photo` file field), parsed by `multer` (memory storage, one file, max 5 MB, MIME allow-list, magic-byte signature verification for JPEG/PNG/WebP), random UUID filename (client filename never used), stored outside any script-executing path, served statically with `X-Content-Type-Options: nosniff` and dotfiles ignored. Image URL fields (`image`, `photo`) only accept `/uploads/<filename>` references without `..` or absolute http(s) URLs; `javascript:` and `data:` values are rejected.
- **Rate limiting:** global API limit, stricter login limit per IP+email, registration limit per IP. Exceeding returns `429` (JSON) or redirects back to the form with an error message (HTML forms).
- **Headers & CORS:** `helmet` security headers (CSP, HSTS, noSniff, frame options, etc.), `x-powered-by` disabled, CORS allow-list (`CLIENT_ORIGINS`) with credentials, and rejection (`403`) of state-changing requests from unknown browser origins as CSRF defense-in-depth alongside SameSite cookies.
- **Errors:** centralized error handler; unexpected errors never leak stack traces or internals to clients; malformed JSON and oversized payloads return clean JSON errors.
- **Secrets:** all secrets/credentials via environment variables (`backend/.env`, git-ignored); `.env.example` documents them. Production refuses to start without `SESSION_SECRET`, and only seeds an admin when explicitly configured.

---

## 8. Tests & verification

### Automated backend integration tests (`cd backend && npm test`)

`backend/tests/api.test.js` boots the real Express app against a temporary data directory and port, and covers 18 test groups:

1. Server boot, seeding (simplified animal shape), security headers, unknown API 404.
2. Server-side animal search/type filter/detail and invalid filter handling.
3. Registration forces `Citizen` even with `role: "Shelter"`; duplicate email, bad email, weak password rejected; password stored hashed.
4. Login, `/me`, logout, bad credentials.
5. Report validation (including map pin rules: coordinates must be numeric, within range and paired; pin-only reports allowed; missing both location and pin rejected; Bird/Rabbit accepted and `Other` requires an `otherType` of 2–60 characters; description required at 5+ characters without a photo but optional when a photo is attached, so photo-only reports succeed), auth requirement, submission, public sanitization (pin coordinates and `otherType` included, reporter identity excluded), `mine`, filters, citizen forbidden from status changes, persistence, old `PUT` alias removed.
6. Admin promoting a user to Volunteer; role rules (citizen forbidden, self-change blocked, invalid role rejected, volunteer can't list users).
7. Volunteer report workflow (accept → rescue; skip/reopen invalid; reject is terminal; resolution note; staff vs public view; no `history` persisted).
8. Animal CRUD/RBAC/filters/status side effects; legacy statuses rejected; archive/restore; archived hidden publicly, visible to staff with `includeArchived=true`.
9. Application validation, auth, 404 animal, submission, duplicate prevention (409), staff list, owner `mine`/detail, IDOR check, no legacy `internalNotes`/`statusHistory`.
10. Review workflow: approve → animal `Adopted`, second approval blocked, new application for adopted animal blocked, old statuses rejected, reject is terminal, re-apply after rejection, duplicate prevention, fostering approval → `In Foster Care`, notes endpoint removed, persistence.
11. Profile update (name/email/phone only, role ignored, duplicate email, validation, no legacy `photo`/`location`), password change (wrong current, same password, weak, success, session rotation, old password rejected, new login works, bcrypt verified).
12. Image uploads through the animal edit form (multipart): unauthenticated form redirects to login, fake PNG and text file redirect back with errors, valid PNG saved with random name and served with `nosniff`, oversized (> 5 MB) rejected, JSON image reference rules enforced.
13. Dashboards return only `{ role, stats }` with the simplified counts for Citizen, Volunteer and Shelter roles (no `recentActivity`).
14. Login rate limiting returns `429` after repeated attempts.
15. Restart persistence: stops server, clears backend module cache, restarts on same data dir; session cookie still valid, reports/animals/applications/uploads/dashboard stats intact, fresh login works.
16. Public `/api/stats` returns only aggregate counts (rescues, active reports, available/adopted/foster animals, community members) with no personal data.
17. Removed notification/activity endpoints return 404 and are no longer created in the data directory.
18. Classic HTML form submissions (Post/Redirect/Get): register (including confirm-password mismatch and duplicate email), login, profile update, password change, adoption application (including validation error and duplicate prevention) and report submission (multipart) all return `303` with `Location` and the right `?success=`/`?error=` message; the multipart report submits hidden map coordinates and saves a pin-only report without location text, accepts Bird, requires/saves `otherType` for Other, and accepts a photo-only report (empty description with an uploaded photo) while rejecting an empty description with no photo; open-redirect attempts via `returnTo` fall back to `/`; unauthenticated form posts redirect to `/login`; session rotation keeps the form client logged in.

**Result during development:** all 18 groups pass (`pass 18`, `fail 0`).

### Frontend checks

- `cd frontend && npm run lint` — passes with 0 errors (ESLint 10 + React Hooks v7 rules, including React 19 `set-state-in-effect` and fast-refresh checks).
- `cd frontend && npm run build` — production build succeeds (Vite 8 / Rolldown).
- Live smoke test through the Vite dev proxy (`/api` and `/uploads` proxied to port 3000, temporary data directory): HTML form flows — register, login, profile edit, password change, report with multipart photo, add/edit animal with multipart photo, invalid photo error redirect, adoption application and duplicate error, open-redirect attempt rejected — all returned `303` with the expected `?success=`/`?error=` target and session cookies kept working after password rotation. JSON actions (application list, dashboard) and uploaded image serving (`200`, `nosniff`, correct content type) also worked, and the removed `/api/uploads/image` endpoint returned `404`.

### Not covered by automated tests

- No browser automation (Playwright/Cypress) or React component unit tests; UI pages were verified by lint/build and live API smoke tests rather than click-through automation.
- `frontend` has no automated test script.

---

## 9. Known limitations

- JSON-file storage is single-process only; horizontal scaling would need a real database (see section 6).
- Rate limiting is in-memory per backend process (resets on restart; not shared across instances).
- Uploaded images are stored on local disk; orphaned files are not garbage-collected when a photo is replaced/removed.
- Uploads accept images up to 5 MB and rely on magic-byte + MIME checks; there is no virus scanning or image re-encoding.
- No email verification or password-reset flow; there are no email or in-app notifications.
- No pagination for animal/application/user lists (fine for current data volume).
- Admin creation in development uses a documented default password; change it after first login.
- Sessions are persisted in a JSON file (`sessions.json`); suitable for dev/small deployments, not multi-instance production.
- Public report photos/uploads are public URLs (unguessable UUID names) without per-file authorization.
- Map tiles are loaded from OpenStreetMap over the internet and "Open in Google Maps" opens an external site; without internet the map background is blank (clicking still records coordinates). Browser geolocation ("Use my location") only works on `localhost` or HTTPS; clicking the map always works as a fallback.

## 10. Optional production hardening (not required for the course project)

The core project requirements are complete. The items below are only relevant if StrayPaws were deployed for real, at scale:

1. Migrate to PostgreSQL (section 6) with Redis/file-backed rate limiting and sessions before any multi-instance deployment.
2. Add pagination/infinite scroll to listings and application/user tables.
3. Add image re-encoding/thumbnails and cleanup of orphaned uploads.
4. Add email notifications and password reset.
5. Add E2E tests (Playwright) for citizen → volunteer → shelter workflows and accessibility checks.
6. Add audit logging of admin actions in a durable store and an admin UI for activity history.
7. Add structured logging/monitoring and containerized deployment with HTTPS-only cookies (`NODE_ENV=production`).
