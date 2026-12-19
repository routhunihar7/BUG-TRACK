# BugTrack — API Documentation

**Base URL:** `http://localhost:5000/api/v1`

**Authentication:** JWT stored in HTTP-only cookie named `token`. Send requests with credentials enabled (`withCredentials: true`).

**CSRF Requirement:** All non-`GET`/`HEAD`/`OPTIONS` requests must include an `Origin` header matching `CLIENT_URL` (default `http://localhost:5173`), otherwise the server returns `403 Invalid request origin`.

**Standard Error Format:**
```json
{
  "success": false,
  "message": "Error description"
}
```
Validation errors (`ZodError`) return `400`:
```json
{
  "success": false,
  "message": "Validation failed",
  "errors": [{ "field": "fieldName", "message": "Validation message" }]
}
```

---

## 1. Health Endpoints

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| `GET` | `/` (root server) | Public | Returns plain text `"Welcome to BugTrack API"`. |
| `GET` | `/api/v1/health` | Public | Returns `200` if MongoDB connected (`readyState === 1`), else `503`. |

**Response (`200`):**
```json
{
  "success": true,
  "message": "BugTrack API health check",
  "database": "Connected"
}
```

---

## 2. Authentication (`/auth`)

Rate limit on `/register` and `/login`: **20 requests per 15 minutes** per IP (`429` on exceed).

### `POST /auth/register`
- **Auth:** Public
- **Body (`.strict()`):**
  ```json
  {
    "name": "string (2-50 chars, trimmed)",
    "email": "valid email (lowercased, trimmed)",
    "password": "string (min 8, max 72 UTF-8 bytes, upper, lower, digit, special char)"
  }
  ```
- **Behavior:** Always creates the account with `role: "tester"`. Rejects duplicate email with `409`. Sets HTTP-only `token` cookie.
- **Response (`201`):**
  ```json
  { "success": true, "message": "Registration successful", "user": { "_id": "...", "name": "...", "email": "...", "role": "tester", "avatar": "", "isActive": true, "createdAt": "...", "updatedAt": "..." } }
  ```

### `POST /auth/login`
- **Auth:** Public
- **Body (`.strict()`):**
  ```json
  { "email": "valid email", "password": "string (1-72 chars)" }
  ```
- **Behavior:** Rejects invalid credentials or inactive accounts with `401 Invalid email or password`. Sets HTTP-only `token` cookie.
- **Response (`200`):** `{ "success": true, "message": "Login successful", "user": { ... } }`

### `GET /auth/me`
- **Auth:** Protected (`protect`)
- **Response (`200`):** `{ "success": true, "user": { ... } }`

### `POST /auth/logout`
- **Auth:** Public (CSRF Origin checked)
- **Behavior:** Clears `token` cookie using matching `cookieOptions()`.
- **Response (`200`):** `{ "success": true, "message": "Logout successful" }`

---

## 3. Dashboard (`/dashboard`)

All endpoints require `protect`. Data is scoped to all projects for Admins, or owned/member projects for Developers and Testers.

### `GET /dashboard/stats`
- **Response (`200`):**
  ```json
  {
    "success": true,
    "stats": {
      "totalProjects": 0,
      "activeProjects": 0,
      "totalBugs": 0,
      "openBugs": 0,
      "inProgressBugs": 0,
      "resolvedBugs": 0,
      "closedBugs": 0,
      "reopenedBugs": 0,
      "criticalBugs": 0,
      "myAssignedBugs": 0,
      "overdueBugs": 0,
      "resolutionRate": 0
    }
  }
  ```
- **Admin-only extra fields in `stats`:** `totalUsers`, `totalDevelopers` (active), `totalTesters` (active).
- **Definitions:**
  - `criticalBugs`: severity `"critical"` and status not in `["resolved", "closed"]`.
  - `overdueBugs`: `dueDate < now` and status not in `["resolved", "closed"]`.
  - `resolutionRate`: `((resolvedBugs + closedBugs) / totalBugs * 100)` rounded to 2 decimals (`0` when `totalBugs === 0`).

### `GET /dashboard/analytics`
- **Response (`200`):**
  ```json
  {
    "success": true,
    "analytics": {
      "statusDistribution": [{ "name": "open", "count": 0 }],
      "severityDistribution": [{ "name": "critical", "count": 0 }],
      "priorityDistribution": [{ "name": "P0", "count": 0 }],
      "developerWorkload": [{ "developerId": "...", "name": "...", "assignedBugs": 0 }],
      "bugTrend": [{ "date": "YYYY-MM-DD", "count": 0 }],
      "recentBugs": []
    }
  }
  ```
  - `statusDistribution`, `severityDistribution`, and `priorityDistribution` always include zero-count buckets.
  - `developerWorkload` counts active bugs (`open`, `in-progress`, `reopened`) per assigned developer.
  - `bugTrend` covers the last 7 UTC days (zero-filled).
  - `recentBugs` returns the 5 newest bugs with populated `project` (`name key`), `assignedTo` (`name`), and `reportedBy` (`name`).

---

## 4. Projects (`/projects`)

All endpoints require `protect`.

| Method | Endpoint | Roles / Guards | Request Body / Params | Response |
|--------|----------|----------------|-----------------------|----------|
| `GET` | `/projects` | Any authenticated | — | `200 { success, count, projects }` (populated `owner`, `members`) |
| `POST` | `/projects` | `admin` | `{ name (3-100), description (1-1000), key (^[A-Z0-9]{2,10}$) }` | `201 { success, message, project }` (`409` duplicate key) |
| `GET` | `/projects/:id` | `projectAccess` | `:id` ObjectId | `200 { success, project }` (populated `owner`, `members`) |
| `PATCH` | `/projects/:id` | `admin`, `projectAccess` | `{ name?, description?, status?: "active" \| "completed" }` (at least 1 field) | `200 { success, message, project }` (`400` if archived) |
| `POST` | `/projects/:id/members` | `admin`, `projectAccess` | `{ userId }` (must be active user) | `200 { success, message, project }` (`404` missing user, `409` already member/archived). Creates `project_added` notification. |
| `DELETE` | `/projects/:id/members/:userId` | `admin`, `projectAccess` | `:userId` ObjectId (cannot remove owner) | `200 { success, message, project }` (`400` owner, `409` missing/archived) |
| `PATCH` | `/projects/:id/archive` | `admin`, `projectAccess` | — | `200 { success, message, project }` (sets `status: "archived"`) |

---

## 5. Bugs (`/bugs`)

All endpoints require `protect`.

### `GET /bugs` and `GET /bugs/assigned/me`
- **Access:** Scoped to permitted projects for non-admins. `/assigned/me` additionally filters `assignedTo: req.user._id`.
- **Query Params (`.strict()` — reject unknown keys):**
  | Param | Type / Values | Default |
  |-------|---------------|---------|
  | `project` | 24-hex ObjectId | — |
  | `status` | `open`, `in-progress`, `resolved`, `closed`, `reopened` | — |
  | `severity` | `critical`, `high`, `medium`, `low` | — |
  | `priority` | `P0`, `P1`, `P2`, `P3` | — |
  | `assignedTo` | 24-hex ObjectId | — |
  | `search` | string (max 100, regex-escaped search over `title` & `description`) | — |
  | `page` | integer `1–10000` | `1` |
  | `limit` | integer `1–100` | `10` |
  | `sort` | `newest`, `oldest`, `updated` | `newest` |
- **Response (`200`):**
  ```json
  { "success": true, "count": 10, "total": 42, "page": 1, "totalPages": 5, "bugs": [] }
  ```
  Each bug populates `project` (`name key status`), `reportedBy` (`name email role`), and `assignedTo` (`name email role`).

### `POST /bugs`
- **Access:** Any user who can access the target active project.
- **Body (`.strict()`):**
  - Required: `project` (ObjectId), `title` (5–150), `description` (1–5000)
  - Optional: `severity` (default `medium`), `priority` (default `P2`), `stepsToReproduce` (max 5000), `expectedResult` (max 2000), `actualResult` (max 2000), `environment` (max 1000 in Zod, **500 in Mongoose model**), `dueDate` (ISO-8601 datetime or `null`)
- **Side Effects:** Logs `bug_created` activity. If `severity === "critical"`, notifies `project.owner` (`type: "critical_bug"`).
- **Response (`201`):** `{ "success": true, "message": "Bug reported successfully", "bug": { ... } }` (unpopulated)

### `GET /bugs/:id`
- **Guards:** `bugAccess`
- **Response (`200`):** `{ "success": true, "bug": { ... } }` (populated `project`, `reportedBy`, `assignedTo`)

### `PATCH /bugs/:id`
- **Guards:** `bugAccess`, `requireActiveProject`, Admin **or** bug reporter (`reportedBy`).
- **Body (`.strict()`):** Any subset of `title`, `description`, `severity`, `priority`, `stepsToReproduce`, `expectedResult`, `actualResult`, `environment`, `dueDate` (at least 1 field).
- **Side Effects:** Logs `bug_updated` activity with `oldValue` / `newValue`.
- **Response (`200`):** `{ "success": true, "message": "Bug updated successfully", "bug": { ... } }` (unpopulated)

### `PATCH /bugs/:id/assign`
- **Guards:** `authorize("admin")`, `bugAccess`, `requireActiveProject`
- **Body (`.strict()`):** `{ "assignedTo": "ObjectId of active developer who is a project member" }`
- **Restrictions:** Only allowed when bug `status` is `open`, `reopened`, or `in-progress` (else `409`).
- **Side Effects:** Logs `bug_assigned` activity; notifies assigned developer (`type: "bug_assigned"`).
- **Response (`200`):** `{ "success": true, "message": "Developer assigned successfully", "bug": { ... } }` (unpopulated)

### `PATCH /bugs/:id/status`
- **Guards:** `bugAccess`, `requireActiveProject`, `validateTransition`
- **Body (`.strict()`):** `{ "status": "open" | "in-progress" | "resolved" | "closed" | "reopened" }`
- **Transition Matrix:**
  - `open → in-progress` (assigned `developer` or `admin`; requires `assignedTo`)
  - `in-progress → resolved` (assigned `developer` or `admin`; requires `assignedTo`; sets `resolvedAt`)
  - `resolved → closed` or `reopened` (`tester` or `admin`; `reopened` resets `resolvedAt: null`)
  - `closed → reopened` (`tester` or `admin`; resets `resolvedAt: null`)
  - `reopened → in-progress` (assigned `developer` or `admin`; requires `assignedTo`)
- **Side Effects:** Uses optimistic concurrency check on previous `status` and `assignedTo` (`409` on race). Logs `status_changed` activity. Notifies `reportedBy` and `assignedTo`.
- **Response (`200`):** `{ "success": true, "message": "Bug status updated successfully", "bug": { ... } }` (unpopulated)

### `DELETE /bugs/:id`
- **Guards:** `authorize("admin")`, `bugAccess`, `requireActiveProject`
- **Restrictions:** Only `open` bugs with **no attachments** (`400` otherwise). Runs inside a MongoDB transaction deleting related comments, activities, notifications, and the bug itself.
- **Response (`200`):** `{ "success": true, "message": "Bug deleted successfully" }`

---

## 6. Comments (`/bugs/:id/comments`)

All endpoints require `protect` and `bugAccess`. Mutations also require `requireActiveProject`.

| Method | Endpoint | Auth / Rule | Body | Response |
|--------|----------|-------------|------|----------|
| `GET` | `/bugs/:id/comments` | Project access | — | `200 { success, count, comments }` (sorted oldest first, populates `author`: `name email role avatar`) |
| `POST` | `/bugs/:id/comments` | Active project | `{ content (1-2000) }` | `201 { success, message, comment }`. Logs `comment_added`; notifies reporter & assignee. |
| `PATCH` | `/bugs/:id/comments/:commentId` | Author only, active project | `{ content (1-2000) }` | `200 { success, message, comment }` (sets `isEdited: true`). Logs `comment_updated`. |
| `DELETE` | `/bugs/:id/comments/:commentId` | Author or `admin`, active project | — | `200 { success, message }`. Logs `comment_deleted`. |

---

## 7. Activities (`/bugs/:id/activities`)

| Method | Endpoint | Auth / Guards | Response |
|--------|----------|---------------|----------|
| `GET` | `/bugs/:id/activities` | `protect`, `bugAccess` | `200 { success, count, activities }` (latest 100, newest first, populates actor field `user` with `name email role avatar`) |

---

## 8. Notifications (`/notifications`)

All endpoints require `protect`. Non-admins only see notifications where `project` is `null` or in their permitted projects.

| Method | Endpoint | Description | Response |
|--------|----------|-------------|----------|
| `GET` | `/notifications` | Returns latest 100 notifications for current user (populates `sender`, `bug`, `project`) | `200 { success, count, notifications }` |
| `GET` | `/notifications/unread-count` | Returns count of unread notifications | `200 { success, unreadCount }` |
| `PATCH` | `/notifications/:id/read` | Marks a single notification as read | `200 { success, message, notification }` (`404` if not found) |
| `PATCH` | `/notifications/read-all` | Marks all unread permitted notifications as read | `200 { success, message, updatedCount }` |

---

## 9. Users (`/users`)

All endpoints require `protect`. Password hashes are always excluded.

| Method | Endpoint | Roles | Body | Rules / Response |
|--------|----------|-------|------|------------------|
| `GET` | `/users` | `admin` | — | `200 { success, count, users }` (newest first) |
| `GET` | `/users/me` | Any | — | `200 { success, user }` |
| `PATCH` | `/users/me` | Any | `{ name (2-50) }` (`.strict()`) | `200 { success, message, user }`. Only `name` is editable. |
| `PATCH` | `/users/:id/role` | `admin` | `{ role: "admin" \| "developer" \| "tester" }` | Blocks self-change (`400`), modifying existing admins (`403`), and changing a developer's role while they have `open`/`in-progress`/`reopened` bugs (`409`). |
| `PATCH` | `/users/:id/status` | `admin` | `{ isActive: boolean }` | Blocks self-deactivation (`400`), modifying admins (`403`), and deactivating users with active bugs (`409`). |

---

## 10. Endpoints NOT Implemented on Backend

The following features are **not** currently exposed by the Express server:
- File/screenshot attachment upload & deletion routes (e.g. `POST/DELETE /bugs/:id/attachments`)
- Server-side CSV export route (`GET /bugs/export`)
- Password change or reset endpoints
- Avatar upload endpoint
- Email notification / SMTP integration
- Socket.IO server handshake & real-time events
