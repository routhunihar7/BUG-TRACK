# BugTrack — System Architecture

## 1. High-Level Overview

BugTrack is a full-stack MERN (MongoDB, Express 5, React 19, Node.js) developer bug tracking application structured as a two-package workspace:

- **`client/`** — React 19 + Vite 8 + Tailwind CSS 4 single-page application served at `http://localhost:5173`.
- **`server/`** — Express 5 REST API served at `http://localhost:5000/api/v1` with MongoDB persistence via Mongoose 9.

```mermaid
flowchart LR
    Browser["User Browser (React SPA)"]
    Client["Vite / React 19\nhttp://localhost:5173"]
    API["Express 5 REST API\nhttp://localhost:5000/api/v1"]
    MW["Security & Auth Middleware\nHelmet · CORS · CSRF Origin · JWT Cookie · Rate Limit"]
    Ctrl["Controllers + Zod v4 Validators"]
    Svc["Services\nactivityService · notificationService"]
    DB[("MongoDB\n(Mongoose 9)")]

    Browser --> Client
    Client -- "Axios (withCredentials: true)" --> API
    API --> MW --> Ctrl
    Ctrl --> Svc
    Ctrl --> DB
    Svc --> DB
```

## 2. Backend Request Pipeline

Every HTTP request entering `server/src/app.js` flows through:

1. **Helmet (`helmet()`)** — Sets secure HTTP response headers.
2. **CORS (`cors`)** — Allows `process.env.CLIENT_URL || "http://localhost:5173"` with `credentials: true`.
3. **JSON Body Parser** — `express.json({ limit: "1mb" })`.
4. **Cookie Parser** — Parses the HTTP-only `token` JWT cookie.
5. **CSRF Origin Guard (`csrfProtection`)** — On all non-safe methods (`POST`, `PATCH`, `PUT`, `DELETE`), enforces `req.get("Origin") === (process.env.CLIENT_URL || "http://localhost:5173")`, returning `403 Invalid request origin` on mismatch.
6. **Health Endpoints** — `GET /` and `GET /api/v1/health` (checks `mongoose.connection.readyState === 1`).
7. **Route Modules** — Mounted under `/api/v1/*`:
   - `/auth` (with `express-rate-limit` on `/login` and `/register`: 20 requests / 15 min)
   - `/projects`
   - `/bugs/:id/comments` (mounted before `/bugs` with `mergeParams: true`)
   - `/bugs/:id/activities` (mounted before `/bugs` with `mergeParams: true`)
   - `/bugs`
   - `/notifications`
   - `/users`
   - `/dashboard`
8. **404 & Global Error Handler (`notFound`, `errorHandler`)** — Converts `ZodError` to `400` with `{ field, message }` issues, handles Mongoose `ValidationError`, `CastError`, duplicate key `11000`, oversized/invalid JSON, and hides internal details on `500` responses.

## 3. Authentication & Authorization Architecture

### Authentication (`protect` middleware)
- Reads JWT exclusively from `req.cookies?.token` (never from `Authorization` headers or browser storage).
- Verifies signature using `HS256` and `process.env.JWT_SECRET` (validated at startup to be ≥ 32 characters).
- Validates decoded `id` is a 24-hex ObjectId string.
- Queries MongoDB for the user (excluding `password`) and verifies `user.isActive === true`.
- Attaches `req.user` to the request.

### Cookie Attributes (`server/src/utils/generateToken.js`)
- `httpOnly: true`
- `secure: process.env.NODE_ENV === "production"`
- `sameSite: "lax"`
- `path: "/"`
- `maxAge`: 7 days (default JWT expiry `process.env.JWT_EXPIRES_IN || "7d"`)

### Authorization Layers
1. **Role Guard (`authorize(...roles)`)** — Restricts routes to specific roles (`admin`, `developer`, `tester`).
2. **Project Membership Guard (`projectAccess`)** — Permits Admins, project `owner`, or members in `project.members`.
3. **Bug Access Guard (`bugAccess`)** — Validates `:id` ObjectId, loads bug and parent project, enforces `canAccessProject`, attaches `req.bug` and `req.project`.
4. **Active Project Guard (`requireActiveProject`)** — Blocks mutations when `req.project.status !== "active"`.
5. **Bug Lifecycle Guard (`validateTransition`)** — Enforces valid status transitions and role ownership rules on `PATCH /api/v1/bugs/:id/status`.

## 4. Bug Lifecycle State Machine

Implemented in `server/src/utils/bugLifecycle.js` and mirrored as UX hints in `client/src/utils/constants.js` (backend remains authoritative).

```mermaid
stateDiagram-v2
    [*] --> open : Create bug (any project member)
    open --> in_progress : Assigned Dev or Admin (requires assignedTo)
    in_progress --> resolved : Assigned Dev or Admin (sets resolvedAt)
    resolved --> closed : Tester or Admin
    resolved --> reopened : Tester or Admin (clears resolvedAt)
    closed --> reopened : Tester or Admin (clears resolvedAt)
    reopened --> in_progress : Assigned Dev or Admin (requires assignedTo)
```

## 5. Side-Effect Services

- **`activityService.logActivity`** — Writes audit events (`bug_created`, `bug_updated`, `bug_assigned`, `status_changed`, `comment_added`, `comment_updated`, `comment_deleted`, `attachment_added`, `attachment_removed`). Failures are caught and logged without crashing the main mutation.
- **`notificationService.createNotification` / `notifyUsers`** — Creates in-app notifications while:
  - Skipping self-notifications (`recipient === sender`).
  - Skipping inactive users.
  - Verifying non-admin recipients belong to the target project.
  - Deduplicating recipient IDs in `notifyUsers`.

## 6. Frontend Architecture

```text
client/src/
  components/
    common/         # Reusable primitives (Button, Input, Modal, DataTable, Badges, Skeleton, etc.)
    layout/         # MainLayout, Sidebar (collapsible + mobile drawer), Navbar
    dashboard/      # DashboardCharts (Recharts visualizations + resolution ring)
    projects/       # ProjectCard, ProjectFormModal, ProjectMembersModal
    bugs/           # BugEditModal, CommentSection, ActivityTimeline
    kanban/         # KanbanColumn, KanbanCard (@dnd-kit/core)
    notifications/  # NotificationDropdown
  context/          # AuthContext (session state), ThemeContext (dark/light in localStorage)
  hooks/            # useDebounce, useNotifications (30s polling with abort cleanup)
  pages/            # 12 application pages + NotFound
  routes/           # ProtectedRoute, RoleProtectedRoute
  services/         # Axios client (api.js) + domain API modules
  utils/            # constants, formatters, csvExport (formula-safe)
```

- **State Management:** React Context API (`AuthContext`, `ThemeContext`) + local component state with `AbortController` request cancellation.
- **Routing:** React Router DOM v7 with `React.lazy` + `Suspense` code splitting for authenticated workspace pages.
- **Forms & Validation:** React Hook Form + Zod v4 aligned with backend validator constraints.
- **Real-Time Status:** `socket.io-client` is installed in `client/package.json`, but `server/src/sockets/` is empty and `socket.io` is not installed on the server. Notifications use 30-second polling (`useNotifications`).

## 7. Security Controls

- Passwords hashed with `bcryptjs` (salt rounds: `12`), `select: false` on schema, stripped in `toJSON`.
- Strict password policy (8–72 UTF-8 bytes, upper, lower, digit, special char).
- HTTP-only JWT cookie (`HS256` explicitly enforced).
- Origin-based CSRF protection for mutating requests.
- Rate limiting on `/auth/register` and `/auth/login`.
- Regex special-character escaping for bug search queries (`$regex`).
- Optimistic concurrency checks on `updateBugStatus` (matches previous `status` and `assignedTo`).
- MongoDB transaction in `deleteBug` to cascade-delete comments, activities, and notifications atomically.
- CSV export neutralizes leading `=`, `+`, `-`, `@`, `\t`, and `\r` characters to mitigate spreadsheet formula injection.
- Error handler suppresses stack traces and internal error messages for `5xx` errors.
