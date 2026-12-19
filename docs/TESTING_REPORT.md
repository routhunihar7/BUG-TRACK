# BugTrack — Testing Report

All results below reflect **actual commands executed** against `D:\BugTrack` on **2026-12-19**. No results have been fabricated.

## 1. Summary Table

| Area | Command / Check | Result | Details |
|------|-----------------|--------|---------|
| Frontend Lint | `npm --prefix D:\BugTrack\client run lint` | **PASS** | 0 errors, 1 warning (React Compiler hint for React Hook Form `watch()` in `client/src/pages/Register.jsx:77`) |
| Frontend Build | `npm --prefix D:\BugTrack\client run build` | **PASS** | Vite 8.4.4 transformed 3061 modules and built cleanly in 1.26s |
| Server `npm test` | `npm --prefix D:\BugTrack\server test` | **FAIL** | Placeholder script: `Error: no test specified` (exit code 1) |
| User Model Script | `cd server && node scripts/testUser.js` | **PASS** | Hashing, correct password, wrong password, password privacy, cleanup all passed |
| Project/Bug Script | `server/scripts/testProjectBug.js` | **NOT RUNNABLE** | File contains a duplicate `Comment` model schema instead of test code |
| Remaining Models Script | `cd server && node scripts/testRemainingModels.js` | **FAIL** | Comment tests passed, then threw `ValidationError` on `Activity.create` (passes `performedBy` instead of required `user` field). Test data cleaned up. |
| Backend Startup | `npm --prefix D:\BugTrack\server run dev` | **PASS** | JWT verified, MongoDB connected, listening on port `5000` |
| API Smoke Test | Temporary tester script against live `http://localhost:5000/api/v1` | **PASS** | All tested endpoints responded as expected; temp user deleted (`deletedCount: 1`) |

---

## 2. Backend Model Test Outputs

### `scripts/testUser.js` (run from `D:\BugTrack\server`)
```text
MongoDB connected successfully
User created successfully
Password hashing: PASSED
Correct password test: PASSED
Wrong password test: PASSED
Password privacy test: PASSED
All User model tests passed
Test user cleaned up
```

### `scripts/testRemainingModels.js` (run from `D:\BugTrack\server`)
```text
MongoDB connected successfully
Test data created successfully
Comment creation: PASSED
Comment relationship: PASSED
Empty comment validation: PASSED
Test failed: ValidationError
Test data cleaned up
```

> **Note:** Running `node D:\BugTrack\server\scripts\testUser.js` from the repository root (`D:\BugTrack`) fails with `Test failed: Error` because `dotenv/config` reads `.env` from the current working directory. Always run server scripts from `D:\BugTrack\server`.

---

## 3. Live API Smoke Test Results

Executed against the live Express server + MongoDB with `Origin: http://localhost:5173` and a temporary registered tester account:

| Step | Endpoint | Status | Verified Behavior |
|------|----------|--------|-------------------|
| Health check | `GET /api/v1/health` | `200` | `success: true`, `database: "Connected"` |
| Register | `POST /api/v1/auth/register` | `201` | Role forced to `"tester"`, HTTP-only cookie set |
| Current user | `GET /api/v1/auth/me` | `200` | Cookie authenticated correctly |
| Dashboard stats | `GET /api/v1/dashboard/stats` | `200` | Returned all 12 standard keys |
| Dashboard analytics | `GET /api/v1/dashboard/analytics` | `200` | Returned all 6 analytics keys |
| List projects | `GET /api/v1/projects` | `200` | Returned `success: true` |
| List bugs | `GET /api/v1/bugs?page=1&limit=10&sort=newest` | `200` | Returned `success: true` |
| My assigned bugs | `GET /api/v1/bugs/assigned/me` | `200` | Returned `success: true` |
| Unread count | `GET /api/v1/notifications/unread-count` | `200` | Returned `success: true` |
| Admin-only guard | `GET /api/v1/users` (as Tester) | `403` | Properly blocked unauthorized role |
| Update profile | `PATCH /api/v1/users/me` | `200` | Updated display `name` |
| Logout | `POST /api/v1/auth/logout` | `200` | Cleared session cookie |
| Cleanup | MongoDB `users.deleteOne` | — | `CLEANUP_DELETED: 1` |

---

## 4. Not Yet Tested Automatically

The following items require manual QA or adding an automated test suite (`supertest` is installed in `server/devDependencies`, and `server/tests/` is currently empty):

- End-to-end browser UI flows for **Admin**, **Developer**, and **Tester** roles
- Full bug lifecycle transition matrix (valid & invalid transitions) via UI and Kanban drag-and-drop
- Comment creation, editing, deletion, and admin moderation via UI
- Project creation, editing, archiving, and member add/remove flows
- Team management role changes & active-bug protections
- Multi-page filtered CSV export verification in spreadsheet software
- Responsive visual checks (desktop, tablet, mobile) and dark/light mode contrast audit
- Screenshot capture across all pages (see `README.md` for manual checklist)

## 5. Identified Defects in Existing Repo

1. `server/scripts/testProjectBug.js` contains a schema file instead of tests.
2. `server/scripts/testRemainingModels.js` uses outdated field names (`performedBy`, `readAt`) and lowercase/long project keys.
3. `server/package.json` has no configured test runner in `"scripts.test"`.
4. `server/src/validators/bugValidator.js` allows `environment` length `1000` while `Bug.js` limits it to `500`.
5. `server/.env.example` contains a non-empty placeholder-like `JWT_SECRET` value; replace with an obvious placeholder before committing publicly.
