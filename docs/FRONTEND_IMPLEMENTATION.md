# BugTrack — Frontend Implementation Documentation

> **Attribution Note:** This React frontend was implemented using Antigravity. It is **not** Code0 / CodeZero usage. The existing `CODE0_USAGE.md` file has been preserved untouched.

## 1. Technology Stack (`client/package.json`)

| Library | Version | Purpose |
|---------|---------|---------|
| `react` / `react-dom` | `^19.3.1` | UI library (JavaScript & JSX, functional components & hooks) |
| `vite` | `^8.4.3` | Dev server & production bundler |
| `tailwindcss` / `@tailwindcss/vite` | `^4.3.5` | Utility-first CSS with `@custom-variant dark` |
| `react-router-dom` | `^7.18.8` | Client-side routing + `ProtectedRoute` / `RoleProtectedRoute` |
| `axios` | `^1.22.0` | HTTP client with `withCredentials: true` and interceptors |
| `lucide-react` | `^1.94.0` | Consistent vector icon set |
| `recharts` | `^3.11.3` | Dashboard donut, line, and bar charts |
| `react-hook-form` + `@hookform/resolvers` | `^7.94.0` / `^7.0.22` | Form state & validation integration |
| `zod` | `^4.6.7` | Schema validation matching backend rules |
| `react-hot-toast` | `^2.6.1` | Toast notifications |
| `@dnd-kit/core` / `sortable` / `utilities` | `^6.3.1` / `^10.0.0` / `^3.2.2` | Accessible Kanban drag-and-drop |
| `socket.io-client` | `^4.8.4` | Installed for future real-time backend integration |

---

## 2. Implemented Pages (12 Pages + 404)

| # | Route | Component | Access | Key Functionality |
|---|-------|-----------|--------|-------------------|
| 1 | `/` | `pages/Landing.jsx` | Public | Branding, hero, workspace preview, features, lifecycle steps, collaboration, CTA, footer, theme toggle |
| 2 | `/login` | `pages/Login.jsx` | Public | Email/password login, show/hide password, validation, API error banner, redirects authenticated users |
| 3 | `/register` | `pages/Register.jsx` | Public | Full name, email, password strength meter, confirm password; creates `tester` account only |
| 4 | `/dashboard` | `pages/Dashboard.jsx` | Auth | All 12 KPIs + 3 Admin KPIs, 5 Recharts visualizations + resolution rate SVG ring, recent bugs table |
| 5 | `/projects` | `pages/Projects.jsx` | Auth | Card & table views, search/filter, details modal, Admin create/edit/archive & member management |
| 6 | `/bugs` | `pages/AllBugs.jsx` | Auth | Server-side pagination, search, filters, sorting, edit/delete, multi-page formula-safe CSV export |
| 7 | `/bugs/report` | `pages/ReportBug.jsx` | Auth | React Hook Form + Zod report form, ISO `dueDate` conversion, active project filter |
| 8 | `/bugs/:id` | `pages/BugDetails.jsx` | Auth | Overview, Comments, Activity History (`activity.user`), Attachments viewer tabs, assign dev, lifecycle actions |
| 9 | `/kanban` | `pages/KanbanBoard.jsx` | Auth | 5-column Dnd Kit board, search/filters, valid/invalid drop hints, optimistic update + revert on error |
| 10 | `/my-bugs` | `pages/MyBugs.jsx` | Auth | Assigned counts, overdue badge, search/filters, table/card toggle, quick authorized status transitions |
| 11 | `/team` | `pages/Team.jsx` | Admin | Search/filter users, change role, activate/deactivate with confirmation dialogs & backend protections |
| 12 | `/profile` | `pages/Profile.jsx` | Auth | Account metadata, editable display `name` (`PATCH /api/v1/users/me`), light/dark theme preference |
| — | `*` | `pages/NotFound.jsx` | Public | Clean 404 fallback page |

---

## 3. Folder Structure

```text
client/src/
  components/
    bugs/           BugEditModal.jsx, CommentSection.jsx, ActivityTimeline.jsx
    common/         Avatar.jsx, Badges.jsx, Button.jsx, ConfirmationDialog.jsx,
                    DataTable.jsx, Dropdown.jsx, EmptyState.jsx, ErrorBoundary.jsx,
                    ErrorState.jsx, FilterBar.jsx, Input.jsx, Loader.jsx, Logo.jsx,
                    Modal.jsx, Pagination.jsx, SearchBar.jsx, Select.jsx,
                    Skeleton.jsx, StatCard.jsx, Textarea.jsx
    dashboard/      DashboardCharts.jsx
    kanban/         KanbanCard.jsx, KanbanColumn.jsx
    layout/         MainLayout.jsx, Navbar.jsx, Sidebar.jsx
    notifications/  NotificationDropdown.jsx
    projects/       ProjectCard.jsx, ProjectFormModal.jsx, ProjectMembersModal.jsx
  context/          AuthContext.jsx, ThemeContext.jsx
  hooks/            useDebounce.js, useNotifications.js
  pages/            Landing, Login, Register, Dashboard, Projects, AllBugs,
                    ReportBug, BugDetails, KanbanBoard, MyBugs, Team, Profile, NotFound
  routes/           ProtectedRoute.jsx, RoleProtectedRoute.jsx
  services/         api.js, authService.js, projectService.js, bugService.js,
                    userService.js, dashboardService.js, notificationService.js
  utils/            constants.js, formatters.js, csvExport.js
  App.jsx
  main.jsx
  index.css
```

---

## 4. Key Implementation Decisions

1. **No Token Storage in Browser:** Axios uses `withCredentials: true` exclusively; only non-sensitive UI preferences (`bugtrack-theme`, `bugtrack-sidebar-collapsed`) are written to `localStorage`.
2. **Loop-Free 401 Handling:** Response interceptor invokes the unauthorized handler only for non-auth routes (excluding `/auth/me`, `/auth/login`, `/auth/register`).
3. **Strict Backend Contract Alignment:**
   - Strips empty query params before calling `GET /api/v1/bugs` (`.strict()` Zod query schema).
   - Converts `<input type="date">` values to ISO-8601 datetime (`YYYY-MM-DDT23:59:59.000Z`) for `dueDate`.
   - Enforces `environment` maxlength `500` to match the Mongoose model.
   - Reads `activity.user` as the actor field on `ActivityTimeline`.
   - Re-fetches `GET /api/v1/bugs/:id` after unpopulated mutation responses.
   - Derives developer filter options from permitted project members for non-admin users so they never trigger `403` on `/users`.
4. **Honest Handling of Pending Backend Features:**
   - Screenshot uploads show an explicit notice on Report Bug & Bug Details Attachments tab.
   - Password change and avatar upload forms are intentionally omitted from Profile.
   - Notifications use 30-second HTTP polling with `AbortController` cleanup instead of simulating Socket.IO.
   - CSV export clearly labels scope (`Export Filtered CSV` / `Export All CSV`) and fetches all matching pages (up to 20 pages / 2,000 rows) with OWASP formula-injection escaping.

---

## 5. Build & Lint Results

- `npm --prefix D:\BugTrack\client run lint` → **0 errors, 1 warning** (`Register.jsx` line 77: React Compiler hint for React Hook Form `watch()`).
- `npm --prefix D:\BugTrack\client run build` → **PASS** (Vite 8.4.4, 3061 modules transformed, 1.26s).

See [TESTING_REPORT.md](TESTING_REPORT.md) for full details and [KNOWN_LIMITATIONS.md](KNOWN_LIMITATIONS.md) for pending backend dependencies.
