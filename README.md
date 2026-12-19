# BugTrack — Developer Bug Tracking System

**Report. Track. Resolve.**

A full-stack MERN (MongoDB, Express 5, React 19, Node.js) issue tracking and triage workspace built for engineering and QA teams, featuring role-based access control, enforced bug lifecycles, Kanban drag-and-drop, audit activity timelines, in-app notifications, and live MongoDB-backed analytics.

---

## 1. Problem Statement

Small and growing engineering teams often track software defects across scattered chats, spreadsheets, and ad-hoc notes. This leads to:

- Missing reproduction steps, severity, and priority context
- Unclear ownership between testers and developers
- Bugs skipping QA verification or being closed prematurely
- No centralized audit trail or resolution metrics across projects

## 2. Proposed Solution

**BugTrack** centralizes the full defect lifecycle inside a structured, role-aware web application:

- Keyed projects isolate issues and team access cleanly.
- Structured bug reporting enforces reproduction metadata, severity (`critical` → `low`), and priority (`P0` → `P3`).
- A server-enforced bug lifecycle state machine prevents unauthorized or invalid status changes.
- Real-time-ready dashboard analytics give immediate visibility into backlogs, overdue bugs, and developer workloads.
- Secure HTTP-only JWT cookies and Origin-based CSRF protection safeguard mutations.

---

## 3. Key Features

### Implemented
- **Authentication & Sessions:** Register (as `tester`), Login, Logout, HTTP-only JWT cookies (`HS256`), rate limiting, and session persistence across refresh.
- **Role-Based Access Control:** Separate permissions for **Admin**, **Developer**, and **Tester** across backend middleware and frontend navigation.
- **Dashboard & Analytics:** 12 live KPI metrics (+3 Admin user metrics), Recharts status donut, 7-day trend line, severity/priority bars, developer workload chart, resolution rate ring, and recent bugs table.
- **Project Management:** Card/table views, search & status filter, project details modal, Admin create/edit/archive actions, and member add/remove management.
- **Bug Management (`All Bugs` & `Report Bug`):** Server-side pagination, search, filters (project, status, severity, priority, developer), sorting, edit/delete actions, and Zod-validated reporting.
- **Bug Details:** Overview, threaded Comments (create/edit/delete + admin moderation), chronological Activity History, and existing Attachments lightbox preview.
- **Kanban Board:** Interactive 5-column `@dnd-kit/core` board with search/filters, valid/invalid drop hints, optimistic updates, and automatic rollback on server rejection.
- **My Bugs Queue:** Personal assigned-bug stats, overdue indicators, table/card views, and quick authorized status transitions.
- **Team Management (Admin):** Search/filter users, role changes, and activate/deactivate controls respecting admin and active-assignment protections.
- **Profile & Theme:** Editable display name, role/account overview, and full Light/Dark mode persisted in `localStorage`.
- **In-App Notifications:** Notification bell, unread count (30s HTTP polling with cleanup), mark individual/all read, and deep links to bugs/projects.

### Partially Implemented / Pending
- **CSV Export (Partially Implemented):** Client-side export paginates through all matching filtered bugs (up to 20 pages / 2,000 rows, explicitly disclosed if truncated) with OWASP formula-injection escaping. No backend `/bugs/export` endpoint exists yet.
- **Screenshot Attachments (Partially Implemented):** Schema and lightbox viewer exist, but upload/delete backend routes (Multer/cloud storage) are pending.
- **Real-Time Updates via Socket.IO (Pending):** `socket.io-client` is installed on the client, but `server/src/sockets/` is empty and `socket.io` is not installed on the server.
- **Email Notifications (SMTP), Password Change/Reset, Avatar Upload (Pending):** Not implemented on the backend and intentionally omitted rather than simulated.

See [docs/FEATURES.md](docs/FEATURES.md) for the full status matrix.

---

## 4. Technology Stack

| Layer | Technologies |
|-------|--------------|
| **Frontend** | React 19 (JS/JSX), Vite 8, Tailwind CSS 4, React Router DOM 7, Axios, Lucide React, Recharts, React Hook Form, Zod 4, React Hot Toast, `@dnd-kit/core` |
| **Backend** | Node.js, Express 5, MongoDB, Mongoose 9, JWT (`jsonwebtoken`), `bcryptjs`, Zod 4, Helmet, CORS, `cookie-parser`, `express-rate-limit` |
| **Tooling** | ESLint 10, Nodemon, Supertest (installed in `server/devDependencies`) |

---

## 5. System Architecture

```mermaid
flowchart LR
    Browser["Browser"]
    Client["React 19 + Vite SPA\nhttp://localhost:5173"]
    API["Express 5 REST API\nhttp://localhost:5000/api/v1"]
    MW["Helmet · CORS · CSRF Origin · JWT Cookie · Rate Limit"]
    Ctrl["Controllers + Zod Validators"]
    Svc["activityService · notificationService"]
    DB[("MongoDB\n(Mongoose 9)")]

    Browser --> Client
    Client -- "Axios (withCredentials: true)" --> API
    API --> MW --> Ctrl
    Ctrl --> Svc
    Ctrl --> DB
    Svc --> DB
```

Full architectural breakdown: [docs/ARCHITECTURE.md](docs/ARCHITECTURE.md).

---

## 6. MongoDB Database Relationships

```mermaid
erDiagram
    USER ||--o{ PROJECT : owns
    USER }o--o{ PROJECT : member_of
    PROJECT ||--o{ BUG : contains
    USER ||--o{ BUG : reports
    USER ||--o{ BUG : assigned_to
    BUG ||--o{ COMMENT : has
    USER ||--o{ COMMENT : authors
    BUG ||--o{ ACTIVITY : logs
    PROJECT ||--o{ ACTIVITY : scoped_to
    USER ||--o{ ACTIVITY : performs
    USER ||--o{ NOTIFICATION : receives
    USER ||--o{ NOTIFICATION : sends
    BUG ||--o{ NOTIFICATION : references
    PROJECT ||--o{ NOTIFICATION : references
```

Detailed field specs, validations, and indexes: [docs/DATABASE_SCHEMA.md](docs/DATABASE_SCHEMA.md).

---

## 7. Bug Lifecycle

```mermaid
stateDiagram-v2
    [*] --> open : Create bug (project member)
    open --> in_progress : Assigned Dev or Admin (requires assignedTo)
    in_progress --> resolved : Assigned Dev or Admin (sets resolvedAt)
    resolved --> closed : Tester or Admin
    resolved --> reopened : Tester or Admin (clears resolvedAt)
    closed --> reopened : Tester or Admin (clears resolvedAt)
    reopened --> in_progress : Assigned Dev or Admin (requires assignedTo)
```

---

## 8. Role-Based Permissions

| Capability | Admin | Developer | Tester |
|------------|-------|-----------|--------|
| View projects & bugs | All | Permitted projects | Permitted projects |
| Create / edit / archive projects | Yes | No | No |
| Add / remove project members | Yes | No | No |
| Report bugs (in active projects) | Yes | Yes | Yes |
| Edit bug details | Any | Own reported | Own reported |
| Assign developer | Yes | No | No |
| Transition `open`/`reopened` → `in-progress` → `resolved` | Yes | Assigned bugs only | No |
| Transition `resolved` → `closed`/`reopened` & `closed` → `reopened` | Yes | No | Yes |
| Delete open bugs (no attachments) | Yes | No | No |
| Add comments / edit own comment | Yes | Yes | Yes |
| Delete comments | Any (moderation) | Own only | Own only |
| View Team Management / change user roles & status | Yes | No | No |
| View admin user counts on Dashboard | Yes | No | No |
| Edit own profile display name | Yes | Yes | Yes |

*(All permissions are authoritatively enforced by backend middleware and controllers.)*

---

## 9. Project Folder Structure

```text
BugTrack/
  client/                    # React 19 + Vite + Tailwind CSS 4 frontend
    public/favicon.svg
    src/
      components/            # common, layout, dashboard, projects, bugs, kanban, notifications
      context/               # AuthContext, ThemeContext
      hooks/                 # useDebounce, useNotifications
      pages/                 # 12 pages + NotFound
      routes/                # ProtectedRoute, RoleProtectedRoute
      services/              # Axios client + API modules
      utils/                 # constants, formatters, csvExport
  server/                    # Express 5 + MongoDB backend
    scripts/                 # testUser.js, testProjectBug.js, testRemainingModels.js
    src/
      config/                # db.js
      controllers/           # auth, project, bug, comment, activity, notification, user, dashboard
      middleware/            # auth, project, bug, csrf, error
      models/                # User, Project, Bug, Comment, Activity, Notification
      routes/                # Express routers under /api/v1
      services/              # activityService, notificationService
      sockets/               # Empty (reserved for future Socket.IO server)
      utils/                 # AppError, asyncHandler, bugLifecycle, generateToken
      validators/            # Zod v4 schemas
      app.js
      server.js
    tests/                   # Empty (reserved for future automated tests)
  docs/                      # Technical documentation
  screenshots/               # frontend, backend, database, testing, code0
  CODE0_USAGE.md             # Genuine CodeZero extension usage log
  README.md
```

---

## 10. Installation & Local Setup

### Prerequisites
- Node.js 20+ LTS & npm
- MongoDB Atlas cluster or local MongoDB **replica set** (required for transactions in `DELETE /api/v1/bugs/:id`)

### Environment Variables

**Backend — `server/.env`:**
```env
PORT=5000
NODE_ENV=development
CLIENT_URL=http://localhost:5173
MONGO_URI=<your-mongodb-connection-string>
JWT_SECRET=<your-strong-random-32+-char-secret>
JWT_EXPIRES_IN=7d
```

**Frontend — `client/.env`:**
```env
VITE_API_URL=http://localhost:5000/api/v1
```

### 1. Backend Setup
```bash
cd server
npm install
npm run dev
```
Verify health check: `http://localhost:5000/api/v1/health` → `{ "success": true, "database": "Connected" }`.

### 2. Frontend Setup
```bash
cd client
npm install
npm run dev
```
Open **`http://localhost:5173`** (use `localhost` consistently so HTTP-only cookies and CSRF Origin checks succeed).

### 3. Creating the First Admin Account
Public registration always assigns `role: "tester"`. To create the initial Admin:
1. Register an account at `http://localhost:5173/register`.
2. In MongoDB Atlas (or `mongosh`), open the `users` collection and update that user's `role` field from `"tester"` to `"admin"`.
3. Refresh the app or sign in again. Manage all other roles from **Team Management (`/team`)**.

---

## 11. API Overview

Base URL: `http://localhost:5000/api/v1`

| Group | Base Path | Key Endpoints |
|-------|-----------|---------------|
| Health | `/health` | `GET /health` |
| Auth | `/auth` | `POST /register`, `POST /login`, `GET /me`, `POST /logout` |
| Dashboard | `/dashboard` | `GET /stats`, `GET /analytics` |
| Projects | `/projects` | `GET /`, `POST /`, `GET /:id`, `PATCH /:id`, `POST /:id/members`, `DELETE /:id/members/:userId`, `PATCH /:id/archive` |
| Bugs | `/bugs` | `GET /`, `GET /assigned/me`, `POST /`, `GET /:id`, `PATCH /:id`, `DELETE /:id`, `PATCH /:id/assign`, `PATCH /:id/status` |
| Comments | `/bugs/:id/comments` | `GET /`, `POST /`, `PATCH /:commentId`, `DELETE /:commentId` |
| Activities | `/bugs/:id/activities` | `GET /` |
| Notifications | `/notifications` | `GET /`, `GET /unread-count`, `PATCH /:id/read`, `PATCH /read-all` |
| Users | `/users` | `GET /` (Admin), `GET /me`, `PATCH /me`, `PATCH /:id/role` (Admin), `PATCH /:id/status` (Admin) |

Complete request/response specification: [docs/API_DOCUMENTATION.md](docs/API_DOCUMENTATION.md).

---

## 12. Application Screenshots

All screenshots below were captured directly from the live BugTrack application and MongoDB instance (temporary demo records used during capture were deleted immediately afterward). No fabricated CodeZero screenshots are included.

### Dashboard (Light & Dark Mode)

| Light Mode | Dark Mode |
|------------|-----------|
| ![Dashboard Light](screenshots/frontend/05-dashboard-admin-light.png) | ![Dashboard Dark](screenshots/frontend/06-dashboard-admin-dark.png) |

### Public & Authentication Pages

| Landing (Light) | Landing (Dark) |
|-----------------|----------------|
| ![Landing Light](screenshots/frontend/01-landing-light.png) | ![Landing Dark](screenshots/frontend/02-landing-dark.png) |

| Login | Register |
|-------|----------|
| ![Login](screenshots/frontend/03-login.png) | ![Register](screenshots/frontend/04-register.png) |

### Projects, Bugs & Workflow

| Projects Grid | All Bugs Table |
|---------------|----------------|
| ![Projects](screenshots/frontend/07-projects-grid.png) | ![All Bugs](screenshots/frontend/08-all-bugs-table.png) |

![Report Bug](screenshots/frontend/09-report-bug.png)

![Kanban Board](screenshots/frontend/13-kanban-board.png)

### Bug Details Tabs

| Overview | Comments | Activity History |
|----------|----------|------------------|
| ![Bug Details Overview](screenshots/frontend/10-bug-details-overview.png) | ![Bug Details Comments](screenshots/frontend/11-bug-details-comments.png) | ![Bug Details Activity](screenshots/frontend/12-bug-details-activity.png) |

### My Bugs, Team Management & Profile

| My Bugs | Team Management (Admin) | Profile |
|---------|-------------------------|---------|
| ![My Bugs](screenshots/frontend/14-my-bugs.png) | ![Team Management](screenshots/frontend/15-team-management.png) | ![Profile](screenshots/frontend/16-profile.png) |

### Mobile Views (390×844)

| Mobile Dashboard | Mobile Kanban | Mobile Drawer |
|------------------|---------------|---------------|
| ![Mobile Dashboard](screenshots/frontend/17-mobile-dashboard.png) | ![Mobile Kanban](screenshots/frontend/18-mobile-kanban.png) | ![Mobile Drawer](screenshots/frontend/19-mobile-drawer.png) |

### Backend, Database & Testing

![Backend Health Endpoint](screenshots/backend/01-health-endpoint.png)

![MongoDB Collections & Indexes](screenshots/database/01-collections-summary.png)

![Frontend Lint & Build](screenshots/testing/01-lint-and-build.png)

![Backend Model Tests](screenshots/testing/02-model-tests.png)

### CodeZero (`screenshots/code0/`)
- Add genuine CodeZero VS Code extension screenshots manually here (not generated or fabricated).

---

## 13. Testing Instructions & Verified Results

```bash
# Frontend checks
cd client
npm run lint
npm run build

# Backend model scripts (must run from server/ so dotenv loads server/.env)
cd server
node scripts/testUser.js
node scripts/testRemainingModels.js
```

**Latest Verified Results:**
- `client` `npm run lint`: **PASS** (0 errors, 1 warning on `Register.jsx` React Hook Form `watch()`)
- `client` `npm run build`: **PASS** (Vite built 3061 modules in 1.26s)
- `server` `node scripts/testUser.js`: **PASS** (hashing, auth compare, privacy, cleanup)
- `server` `node scripts/testRemainingModels.js`: **FAIL** (`ValidationError` on `Activity.create` using `performedBy` instead of `user`)
- `server` `scripts/testProjectBug.js`: **NOT RUNNABLE** (contains a copy of `Comment` schema instead of tests)
- `server` `npm test`: **FAIL** (`Error: no test specified`)
- Live API smoke test (temporary tester account, cleaned up): **PASS** (`health`, `register`, `auth/me`, `dashboard/stats`, `dashboard/analytics`, `projects`, `bugs`, `bugs/assigned/me`, `notifications/unread-count`, `users` → `403`, `users/me` PATCH, `logout`)

Full test report: [docs/TESTING_REPORT.md](docs/TESTING_REPORT.md).

---

## 14. AI-Assisted Development Experience

- **CodeZero (Code0) VS Code Extension:** Genuine CodeZero activities and outcomes are documented separately in [CODE0_USAGE.md](CODE0_USAGE.md). That file has been preserved untouched with no fabricated prompts or results.
- **Antigravity:** Used to build the React frontend inside `client/`, run live API/build/lint verification, diagnose backend startup issues, and generate technical documentation based directly on the inspected codebase. Antigravity activities are **not** represented as CodeZero usage.

---

## 15. Known Limitations & Future Improvements

- **Pending Backend Features:** Socket.IO real-time server, screenshot upload/delete API (Multer/cloud storage), backend CSV export endpoint, SMTP email notifications, password change/reset, and avatar upload.
- **Test Debt:** Fix `server/scripts/testProjectBug.js` and `testRemainingModels.js`, add `supertest` integration tests in `server/tests/`, and configure `server/package.json` `"test"`.
- **Minor Hygiene:** Align `environment` maxlength (`500` in model vs `1000` in validator) and replace the `JWT_SECRET` string in `server/.env.example` with a placeholder before public submission.

Full list: [docs/KNOWN_LIMITATIONS.md](docs/KNOWN_LIMITATIONS.md).

---

## 16. Deployment

See [docs/DEPLOYMENT_GUIDE.md](docs/DEPLOYMENT_GUIDE.md) for MongoDB Atlas, backend (`server/`), frontend (`client/`), HTTPS cookie requirements, SPA rewrites, and post-deployment verification steps.

---

## 17. Documentation Index

- [Architecture](docs/ARCHITECTURE.md)
- [API Documentation](docs/API_DOCUMENTATION.md)
- [Database Schema](docs/DATABASE_SCHEMA.md)
- [Frontend Implementation](docs/FRONTEND_IMPLEMENTATION.md)
- [Features Matrix](docs/FEATURES.md)
- [Testing Report](docs/TESTING_REPORT.md)
- [Known Limitations](docs/KNOWN_LIMITATIONS.md)
- [Deployment Guide](docs/DEPLOYMENT_GUIDE.md)
- [CodeZero Usage Log](CODE0_USAGE.md)
