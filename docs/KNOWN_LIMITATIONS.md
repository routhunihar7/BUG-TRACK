# BugTrack — Known Limitations & Technical Debt

## 1. Missing Backend Modules

1. **No Socket.IO Server:** `server/src/sockets/` is empty and `socket.io` is not installed in `server/package.json`. Real-time push for Kanban sync, comments, dashboard refresh, and notifications is not active; notifications fall back to 30-second HTTP polling.
2. **No Attachment Upload/Delete API:** `Bug.attachments` exists in MongoDB and the UI renders existing attachments with a lightbox preview, but there is no file upload/storage integration (e.g., Multer + Cloudinary/S3). Upload controls are disabled with an explanation.
3. **No Backend CSV Export Endpoint:** No `/api/v1/bugs/export` route exists. Client-side CSV export paginates through `GET /api/v1/bugs` (capped at 20 pages / 2,000 rows, disclosing truncation if reached).
4. **No Password Change / Reset Flow:** `PATCH /api/v1/users/me` strictly accepts `{ name }`. There is no forgot-password, reset-token, or update-password endpoint.
5. **No Avatar Upload Endpoint:** `User.avatar` defaults to `""`, and no upload route exists. The UI renders color-coded initials.
6. **No Email Notifications:** No SMTP provider or Nodemailer service exists on the backend.

## 2. Existing Backend & Script Issues

1. **Broken/Misplaced Scripts:**
   - `server/scripts/testProjectBug.js` accidentally contains a copy of the `Comment` Mongoose model schema rather than test code.
   - `server/scripts/testRemainingModels.js` throws `ValidationError` because it passes `performedBy` instead of `user` to `Activity.create(...)`, uses project key `` `RM${id}` `` (violating `/^[A-Z0-9]{2,10}$/`), and sets `notification.readAt` (not in schema).
2. **No Configured Test Runner:** `server/package.json` `"test"` script is still `"echo \"Error: no test specified\" && exit 1"`, and `server/tests/` is empty.
3. **Validator vs. Model Length Mismatch:** `server/src/validators/bugValidator.js` allows `environment` up to 1000 chars while `server/src/models/Bug.js` enforces `maxlength: 500`. The frontend enforces `500` to prevent database errors.
4. **`.env.example` Secret Hygiene:** `server/.env.example` currently contains a non-empty hex string for `JWT_SECRET`. It should be replaced with an obvious placeholder before pushing to a public repository.
5. **Unpopulated Mutation Responses:** `POST /bugs`, `PATCH /bugs/:id`, `PATCH /bugs/:id/assign`, and `PATCH /bugs/:id/status` return unpopulated `bug` documents. The frontend re-fetches `GET /api/v1/bugs/:id` after mutations.
6. **Non-Admin Developer Filter Scope:** `GET /api/v1/users` is Admin-only, so non-admins on All Bugs derive developer filter options from members of their permitted projects returned by `GET /api/v1/projects`.
7. **Cookie/CSRF Same-Origin Requirement:** `csrfMiddleware.js` strictly matches `Origin === (process.env.CLIENT_URL || "http://localhost:5173")`. Accessing the frontend via `127.0.0.1:5173` instead of `localhost:5173` will cause `403 Invalid request origin` on mutating requests.

## 3. Frontend Notes

- `client/src/pages/Register.jsx` produces 1 ESLint warning (`react-hooks/incompatible-library`) from React Hook Form's `watch()` under React Compiler lint rules. It does not affect build or runtime behavior.
- Production Vite bundle prints a chunk-size advisory warning for the main `index` chunk (~522 kB) — code splitting with `manualChunks` is a straightforward future improvement.
- Automated Playwright/Cypress E2E tests and automated screenshot capture are not currently installed in the repository.

## 4. Recommended Future Improvements

- Add Multer + Cloudinary/S3 endpoints for screenshot attachments (PNG/JPEG/WebP, max 5 MB, max 5 per bug).
- Implement authenticated Socket.IO server in `server/src/sockets/` with project-scoped rooms.
- Add `GET /api/v1/bugs/export` streaming CSV endpoint with formula-injection protection.
- Add password change/reset and email notification workflows.
- Fix `server/scripts/testProjectBug.js` and `testRemainingModels.js`, and add `supertest` integration tests under `server/tests/`.
- Replace the `JWT_SECRET` value in `server/.env.example` with a placeholder string.
- Add seed script to bootstrap the initial Admin account securely without manual MongoDB edits.
