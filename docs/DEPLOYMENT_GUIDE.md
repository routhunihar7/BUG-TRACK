# BugTrack — Deployment Guide

This guide covers deploying the BugTrack backend (`server/`) and frontend (`client/`) to production environments.

## 1. Prerequisites

- Node.js 20+ LTS and npm
- MongoDB Atlas cluster (M0+ with replica set enabled — **required** for the MongoDB transaction used in `DELETE /api/v1/bugs/:id`)
- HTTPS enabled on both frontend and backend domains (required because `cookieOptions()` sets `secure: true` when `NODE_ENV=production`)

> **Important Cookie Note:** Because cookies use `httpOnly: true`, `secure: true` (in production), and `sameSite: "lax"`, **prefer hosting frontend and API under the same parent site** (e.g., `app.example.com` and `api.example.com`) or proxy `/api` through your frontend platform. Pure cross-site deployments (`vercel.app` ↔ `onrender.com`) may block `SameSite=Lax` cookies in modern browsers.

---

## 2. Backend Environment Variables (`server/.env`)

```env
PORT=5000
NODE_ENV=production
CLIENT_URL=https://app.example.com
MONGO_URI=mongodb+srv://<username>:<password>@<cluster>.mongodb.net/<database>?retryWrites=true&w=majority
JWT_SECRET=<generate-a-64-byte-random-hex-secret>
JWT_EXPIRES_IN=7d
```

Generate a strong `JWT_SECRET`:
```bash
node -e "console.log(require('crypto').randomBytes(64).toString('hex'))"
```

### Backend Deploy Steps (Render / Railway / Fly.io / VPS)
1. Set root directory to `server/`.
2. Build / install command: `npm ci` (or `npm install`).
3. Start command: `npm start` (`node src/server.js`).
4. Configure all environment variables above in the host dashboard (never commit `.env`).
5. Allow outbound access to MongoDB Atlas (and whitelist host IP / `0.0.0.0/0` in Atlas Network Access only if required by dynamic IPs).
6. Verify health endpoint:
   ```bash
   curl https://api.example.com/api/v1/health
   ```
   Expected: HTTP `200` with `"database": "Connected"`.

---

## 3. Frontend Environment Variables (`client/.env`)

```env
VITE_API_URL=https://api.example.com/api/v1
```

### Frontend Deploy Steps (Vercel / Netlify / Cloudflare Pages)
1. Set root directory to `client/`.
2. Install command: `npm ci` (or `npm install`).
3. Build command: `npm run build`.
4. Output directory: `dist`.
5. Set `VITE_API_URL` in the host's build environment variables.
6. Configure SPA fallback rewrite so client-side routes (`/dashboard`, `/bugs/:id`, etc.) serve `index.html`:
   - **Vercel (`client/vercel.json`):**
     ```json
     { "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }
     ```
   - **Netlify (`client/public/_redirects`):**
     ```text
     /*  /index.html  200
     ```
7. Confirm `CLIENT_URL` on the backend **exactly matches** the deployed frontend origin (no trailing slash), otherwise CORS and `csrfProtection` will reject mutating requests with `403`.

---

## 4. Creating the First Admin Account

Public registration (`POST /api/v1/auth/register`) intentionally forces `role: "tester"`. To create the first Admin account:

1. Register a normal account through the UI (`/register`).
2. In **MongoDB Atlas → Browse Collections → `users`** (or via `mongosh`), locate that user by `email`.
3. Update its `role` field from `"tester"` to `"admin"`.
4. Refresh the app or sign in again. From then on, promote/manage team members via **Team Management (`/team`)**.

Never commit real credentials, database URIs, or admin promotion scripts with hardcoded passwords.

---

## 5. Post-Deployment Verification Checklist

- [ ] `GET /api/v1/health` returns `200` with `database: "Connected"`.
- [ ] Register & login work; `token` cookie appears with `HttpOnly` and `Secure`.
- [ ] Page reload keeps the authenticated session active.
- [ ] Mutating requests succeed from `CLIENT_URL` and fail from other origins (`403`).
- [ ] Dark/light theme, navigation, dashboard charts, projects, bugs, Kanban, and profile all load cleanly.
- [ ] No sensitive secrets or `.env` files exist in git history.
