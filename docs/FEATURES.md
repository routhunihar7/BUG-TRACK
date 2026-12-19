# BugTrack — Features Status Matrix

This document accurately classifies every feature based on the actual source code in `D:\BugTrack`.

## 1. Legend
- **Implemented** — Working end-to-end across frontend and backend source code.
- **Partially Implemented** — Exists on one layer or with a documented fallback/scope limit.
- **Pending** — Not implemented yet; not simulated or faked in the UI.

---

## 2. Core Features

| Feature | Status | Details |
|---------|--------|---------|
| Public Landing Page | **Implemented** | Hero, product preview, feature cards, lifecycle steps, collaboration section, CTA, footer, theme toggle |
| Registration (Tester role) | **Implemented** | `POST /api/v1/auth/register`, strict Zod validation, password strength meter, forces `"tester"` role |
| Login & Logout | **Implemented** | `POST /api/v1/auth/login` & `/logout`, HTTP-only JWT cookie, rate-limited (20 / 15 min) |
| Session Persistence & Guards | **Implemented** | `GET /api/v1/auth/me`, `ProtectedRoute`, `RoleProtectedRoute`, safe 401 handling |
| Dashboard KPIs | **Implemented** | Live MongoDB counts from `GET /api/v1/dashboard/stats` (incl. admin-only user stats) |
| Dashboard Analytics Charts | **Implemented** | Recharts status donut, 7-day trend line, severity/priority bars, developer workload, resolution ring, recent bugs table |
| Project Management | **Implemented** | Card/table views, search, status filter, create/edit/archive (Admin), member add/remove (Admin), project details modal |
| All Bugs Table | **Implemented** | Server-side pagination, search, project/status/severity/priority/developer filters, sort, edit/delete actions |
| Report Bug Form | **Implemented** | React Hook Form + Zod v4, ISO `dueDate` conversion, active project selection, navigates to bug details |
| Bug Details Page | **Implemented** | Overview, Comments, Activity History (`activity.user`), Attachments viewer tabs, edit, delete, assign developer, lifecycle transitions |
| Comments System | **Implemented** | Add, list, edit own (`isEdited` badge), delete own, admin moderation, logged to Activity & Notifications |
| Activity History Timeline | **Implemented** | Chronological audit log of creation, updates, assignment, status transitions, comments |
| Kanban Board | **Implemented** | `@dnd-kit/core` 5-column board, filters, search, valid/invalid drop hints, optimistic move with rollback on backend error |
| My Bugs Queue | **Implemented** | `GET /api/v1/bugs/assigned/me`, KPI cards, table/card views, search/filters, quick authorized status transitions |
| Team Management (Admin) | **Implemented** | List users, filter/search, change roles, activate/deactivate with confirmations & backend admin/active-bug protections |
| Profile Settings | **Implemented** | Display user profile, edit display `name` (`PATCH /api/v1/users/me`), light/dark theme toggle |
| Dark / Light Mode | **Implemented** | Full theme system across pages, modals, tables, charts, dropdowns; persisted in `localStorage` |
| Responsive Design | **Implemented** | Collapsible desktop sidebar, mobile navigation drawer, horizontal Kanban scroll, responsive grids/tables |
| In-App Notifications | **Implemented** | Notification bell, unread count, list, mark one/all read, navigate to related bug/project (polling every 30s) |

---

## 3. Advanced & Pending Features

| Feature | Status | Actual Implementation State |
|---------|--------|-----------------------------|
| CSV Export | **Partially Implemented** | Client-side formula-safe export (`client/src/utils/csvExport.js`) fetches **all matching filtered pages** from `GET /api/v1/bugs` (up to 20 pages / 2,000 rows, explicitly disclosed if truncated). No dedicated backend `/api/v1/bugs/export` endpoint exists. |
| Screenshot Attachments | **Partially Implemented** | Mongoose schema (`Bug.attachments`) and frontend lightbox viewer exist; `deleteBug` blocks deleting bugs with attachments. **Upload and delete backend routes / Multer / cloud storage are pending.** |
| Real-Time Updates (Socket.IO) | **Pending** | `socket.io-client` is installed in `client/package.json`, but `server/src/sockets/` is empty and `socket.io` is not installed on the server. Notifications use 30s HTTP polling. |
| Email Notifications (SMTP) | **Pending** | No SMTP library or email service exists on the backend. |
| Password Change / Reset | **Pending** | Not exposed by `PATCH /api/v1/users/me` or `/auth` routes. Intentionally omitted from Profile UI. |
| Avatar Upload | **Pending** | `User.avatar` field exists in schema, but no upload route exists. UI displays deterministic initials avatars. |
| Automated Backend Test Suite | **Partially Implemented** | `supertest` is installed in `server/devDependencies`, `server/tests/` is empty, `npm test` is unconfigured, `testProjectBug.js` is mis-saved as a model file, and `testRemainingModels.js` fails on outdated field names. `testUser.js` passes. |
