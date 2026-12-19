# BugTrack — Frontend Implementation Report

> **Note on attribution:** This frontend implementation was built using Antigravity. It must not be represented as Code0 VS Code extension usage. `CODE0_USAGE.md` has been preserved unmodified.

## 1. Overview

A complete, responsive React 19 + Vite + Tailwind CSS 4 frontend has been implemented inside `D:\BugTrack\client` and integrated with the existing Express 5 + MongoDB backend in `D:\BugTrack\server`.

- **Application Name:** BugTrack
- **Tagline:** Report. Track. Resolve.
- **Frontend URL:** `http://localhost:5173`
- **Backend API:** `http://localhost:5000/api/v1`
- **Auth Mechanism:** JWT in HTTP-only cookies (`withCredentials: true`, zero tokens stored in `localStorage` or `sessionStorage`)
- **Theme Persistence:** Light/Dark mode preference persisted in `localStorage` (`bugtrack-theme`)

## 2. All 12 Pages Implemented

| # | Page | Route | Access | File |
|---|------|-------|--------|------|
| 1 | Landing Page | `/` | Public | `client/src/pages/Landing.jsx` |
| 2 | Login | `/login` | Public | `client/src/pages/Login.jsx` |
| 3 | Register | `/register` | Public | `client/src/pages/Register.jsx` |
| 4 | Dashboard | `/dashboard` | Authenticated | `client/src/pages/Dashboard.jsx` |
| 5 | Projects | `/projects` | Authenticated (Admin manages) | `client/src/pages/Projects.jsx` |
| 6 | All Bugs | `/bugs` | Authenticated | `client/src/pages/AllBugs.jsx` |
| 7 | Report Bug | `/bugs/report` | Authenticated | `client/src/pages/ReportBug.jsx` |
| 8 | Bug Details | `/bugs/:id` | Authenticated | `client/src/pages/BugDetails.jsx` |
| 9 | Kanban Board | `/kanban` | Authenticated | `client/src/pages/KanbanBoard.jsx` |
| 10 | My Bugs | `/my-bugs` | Authenticated | `client/src/pages/MyBugs.jsx` |
| 11 | Team Management | `/team` | Admin only | `client/src/pages/Team.jsx` |
| 12 | Profile | `/profile` | Authenticated | `client/src/pages/Profile.jsx` |
| — | 404 Not Found | `*` | Public | `client/src/pages/NotFound.jsx` |

## 3. Architecture & Files Created

### Configuration & Entry
- `client/.env` & `client/.env.example` (`VITE_API_URL=http://localhost:5000/api/v1`)
- `client/index.html` (Inter font, BugTrack title)
- `client/public/favicon.svg` (BugTrack indigo/violet emblem)
- `client/src/index.css` (Tailwind CSS 4 `@theme` tokens, dark mode variant, scrollbars, subtle animations)
- `client/src/App.jsx` (ErrorBoundary, ThemeProvider, AuthProvider, Toaster, lazy-loaded routes, `ProtectedRoute`, `RoleProtectedRoute`)

### Services Layer (`client/src/services/`)
- `api.js` — Axios instance with `withCredentials: true`, 15s timeout, centralized error parser, cancellation helper, and 401 session-expired handler (excludes `/auth/me`, `/auth/login`, `/auth/register` to prevent redirect loops)
- `authService.js` — `login`, `register`, `getMe`, `logout`
- `projectService.js` — `getProjects`, `getProject`, `createProject`, `updateProject`, `addMember`, `removeMember`, `archiveProject`
- `bugService.js` — `getBugs`, `getMyBugs`, `getAllMatchingBugs`, `getBug`, `createBug`, `updateBug`, `deleteBug`, `assignBug`, `updateStatus`, comments CRUD, activities listing
- `userService.js` — `getUsers`, `getProfile`, `updateProfile`, `updateUserRole`, `updateUserStatus`
- `dashboardService.js` — `getStats`, `getAnalytics`
- `notificationService.js` — `getNotifications`, `getUnreadCount`, `markAsRead`, `markAllAsRead`

### Contexts, Hooks & Utils
- `context/AuthContext.jsx` — session initialization, login/register/logout, profile refresh, role helpers
- `context/ThemeContext.jsx` — dark/light mode state persisted in `localStorage`
- `hooks/useDebounce.js` — debounced search helper
- `hooks/useNotifications.js` — unread count polling (30s interval with abort/cleanup), mark read, mark all read
- `utils/constants.js` — status/severity/priority/role options, colors, backend-matched lifecycle transition rules, password strength scorer
- `utils/formatters.js` — dates, relative timestamps, ISO conversion for `dueDate`, overdue checks, initials
- `utils/csvExport.js` — formula-injection-safe CSV exporter (OWASP neutralization for `=`, `+`, `-`, `@`, `\t`, `\r`)

### Reusable Components (`client/src/components/`)
- **Common:** `Button`, `Input` (with password toggle), `Select`, `Textarea`, `Modal`, `ConfirmationDialog`, `DataTable`, `Pagination`, `SearchBar`, `FilterBar`, `Badges` (`StatusBadge`, `SeverityBadge`, `PriorityBadge`, `RoleBadge`), `Avatar`, `Dropdown`, `Loader`, `Skeleton` (`Skeleton`, `CardSkeleton`, `TableSkeleton`), `EmptyState`, `ErrorState`, `ErrorBoundary`, `StatCard`, `Logo`
- **Layout:** `MainLayout`, `Sidebar` (collapsible on desktop, mobile drawer, role-filtered links), `Navbar` (breadcrumbs, global bug search, theme toggle, notifications, profile menu)
- **Notifications:** `NotificationDropdown`
- **Dashboard:** `DashboardCharts` (Recharts donut status chart, 7-day trend line chart, severity & priority bar charts, developer workload horizontal bar chart, SVG resolution rate ring)
- **Projects:** `ProjectCard`, `ProjectFormModal`, `ProjectMembersModal`
- **Bugs:** `BugEditModal`, `CommentSection`, `ActivityTimeline` (reads actor from `activity.user` per backend `Activity` model)
- **Kanban:** `KanbanCard`, `KanbanColumn` (powered by `@dnd-kit/core`)

## 4. API Endpoints Integrated

All endpoints verified against `server/src/routes/*.js`, `server/src/controllers/*.js`, and `server/src/validators/*.js`:

- **Auth:** `POST /auth/register`, `POST /auth/login`, `GET /auth/me`, `POST /auth/logout`
- **Dashboard:** `GET /dashboard/stats`, `GET /dashboard/analytics`
- **Projects:** `GET /projects`, `POST /projects`, `GET /projects/:id`, `PATCH /projects/:id`, `POST /projects/:id/members`, `DELETE /projects/:id/members/:userId`, `PATCH /projects/:id/archive`
- **Bugs:** `GET /bugs`, `GET /bugs/assigned/me`, `POST /bugs`, `GET /bugs/:id`, `PATCH /bugs/:id`, `DELETE /bugs/:id`, `PATCH /bugs/:id/assign`, `PATCH /bugs/:id/status`
- **Comments:** `GET /bugs/:id/comments`, `POST /bugs/:id/comments`, `PATCH /bugs/:id/comments/:commentId`, `DELETE /bugs/:id/comments/:commentId`
- **Activities:** `GET /bugs/:id/activities`
- **Notifications:** `GET /notifications`, `GET /notifications/unread-count`, `PATCH /notifications/:id/read`, `PATCH /notifications/read-all`
- **Users:** `GET /users`, `GET /users/me`, `PATCH /users/me`, `PATCH /users/:id/role`, `PATCH /users/:id/status`

## 5. Verification Results (Actually Executed)

| Check | Result | Notes |
|-------|--------|-------|
| `npm run lint` (`client`) | **PASS (0 errors, 1 warning)** | 1 React Compiler warning on React Hook Form `watch()` in `Register.jsx` |
| `npm run build` (`client`) | **PASS** | Vite 8.4.4 built 3061 modules in 1.17s |
| `GET /api/v1/health` | **PASS (200)** | MongoDB connected |
| `POST /api/v1/auth/register` | **PASS (201)** | Role enforced as `tester`, HTTP-only cookie set |
| `GET /api/v1/auth/me` | **PASS (200)** | Session cookie accepted |
| `GET /api/v1/dashboard/stats` | **PASS (200)** | All 12 non-admin metrics verified |
| `GET /api/v1/dashboard/analytics` | **PASS (200)** | All 6 chart datasets verified |
| `GET /api/v1/projects` | **PASS (200)** | Permitted projects returned |
| `GET /api/v1/bugs?page=1&limit=10&sort=newest` | **PASS (200)** | Paginated listing verified |
| `GET /api/v1/bugs/assigned/me` | **PASS (200)** | Assigned bugs endpoint verified |
| `GET /api/v1/notifications/unread-count` | **PASS (200)** | Unread counter verified |
| `GET /api/v1/users` (as Tester) | **PASS (403)** | Admin authorization properly enforced |
| `PATCH /api/v1/users/me` | **PASS (200)** | Name update persisted |
| `POST /api/v1/auth/logout` | **PASS (200)** | Cookie cleared |
| Test user cleanup | **PASS (deletedCount: 1)** | Temporary test account removed cleanly |

### Not Executed in This Environment
- Interactive headless/manual browser UI walkthrough across Admin/Developer/Tester roles, drag-and-drop gestures, mobile/tablet visual breakpoints, and screenshot capture were not executed automatically here.

## 6. Missing Backend Dependencies & Honest Limitations

The existing backend files were intentionally left unmodified. The following advanced features are **not yet implemented on the backend** and are therefore honestly omitted, disabled, or replaced with safe alternatives on the frontend:

1. **Socket.IO Real-Time Server:** `server/src/sockets/` is empty and `socket.io` is not installed in `server/package.json`. Notifications currently poll every 30 seconds with proper cleanup.
2. **Screenshot Attachments Upload/Delete:** `Bug.attachments` exists in the Mongoose schema, and `deleteBug` blocks deletion if attachments exist, but there are no upload/delete routes (no Multer / Cloudinary service). The Attachments tab renders existing attachments with a lightbox preview and displays an honest unavailability notice for uploads.
3. **Backend CSV Export Endpoint:** No `/api/v1/bugs/export` endpoint exists. The All Bugs page offers a client-side CSV export that **fetches all matching filtered pages** (capped at 20 pages / 2,000 rows, explicitly disclosed if truncated) with OWASP formula-injection escaping.
4. **Password Change & Avatar Upload Endpoints:** `PATCH /api/v1/users/me` strictly accepts `{ name }` only. No fake password change or avatar upload controls were added.
5. **Email Notifications (SMTP):** No email service exists on the backend; no SMTP UI or browser-side email sending was added.

## 7. Backend Notes Discovered During Integration

- `updateBug`, `assignBug`, and `updateBugStatus` return unpopulated `bug` documents; the frontend re-fetches `GET /api/v1/bugs/:id` after mutations to keep populated `project`, `reportedBy`, and `assignedTo` fields consistent.
- `bugQuerySchema` is `.strict()` — empty filter strings are stripped before requests are sent.
- `dueDate` requires ISO-8601 datetime (`z.iso.datetime()`), so `<input type="date">` values are converted to `YYYY-MM-DDT23:59:59.000Z` on submit.
- `environment` is capped at `500` chars in the Mongoose model (`1000` in Zod validator); frontend enforces `500`.
- `csrfMiddleware` validates `Origin === (CLIENT_URL || http://localhost:5173)` on all non-GET/HEAD/OPTIONS requests, so always access the dev server via `http://localhost:5173`.
- For non-admin users, `AllBugs` derives the developer filter options from populated `members` of permitted projects returned by `GET /api/v1/projects`, avoiding 403 calls to admin-only `GET /api/v1/users`.

## 8. How to Run

### Backend
```bash
cd D:\BugTrack\server
npm run dev
```

### Frontend
```bash
cd D:\BugTrack\client
npm run dev
```

Open `http://localhost:5173` in your browser. Ensure `VITE_API_URL` in `D:\BugTrack\client\.env` is set to `http://localhost:5000/api/v1`.
