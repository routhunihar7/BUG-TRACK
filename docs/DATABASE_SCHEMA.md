# BugTrack — Database Schema

BugTrack uses **MongoDB** with **Mongoose 9** (`server/src/models/`). All 6 collections use `{ timestamps: true }` (`createdAt`, `updatedAt`).

## 1. Entity-Relationship Diagram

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

---

## 2. Collection Schemas

### 2.1 `users` (`server/src/models/User.js`)

| Field | Type | Constraints / Validation | Default | Notes |
|-------|------|--------------------------|---------|-------|
| `name` | String | `required`, `trim`, `minlength: 2`, `maxlength: 50` | — | Display name |
| `email` | String | `required`, `unique`, `lowercase`, `trim`, regex `/^[^\s@]+@[^\s@]+\.[^\s@]+$/` | — | Login identifier |
| `password` | String | `required`, `minlength: 8`, `select: false`, UTF-8 byte length `<= 72` | — | Bcrypt hashed (`cost 12`) in `pre("save")` hook; deleted in `toJSON` |
| `role` | String | `enum: ["admin", "developer", "tester"]` | `"tester"` | Public registration forces `"tester"` |
| `avatar` | String | — | `""` | Schema field ready; no upload endpoint yet |
| `isActive` | Boolean | — | `true` | Inactive users cannot log in or pass `protect` |
| `createdAt` / `updatedAt` | Date | Auto timestamps | — | — |

- **Methods:** `comparePassword(enteredPassword)` via `bcrypt.compare`.
- **Indexes:** Unique index on `email`.

---

### 2.2 `projects` (`server/src/models/Project.js`)

| Field | Type | Constraints / Validation | Default | Notes |
|-------|------|--------------------------|---------|-------|
| `name` | String | `required`, `trim`, `minlength: 3`, `maxlength: 100` | — | Project title |
| `description` | String | `required`, `trim`, `maxlength: 1000` | — | Project summary |
| `key` | String | `required`, `unique`, `uppercase`, `trim`, match `/^[A-Z0-9]{2,10}$/` | — | Short identifier (e.g. `WEB`) |
| `owner` | ObjectId | `ref: "User"`, `required` | — | Cannot be removed from `members` |
| `members` | `[ObjectId]` | `ref: "User"` | `[]` | Creator auto-added on creation |
| `status` | String | `enum: ["active", "completed", "archived"]` | `"active"` | Only `"active"` projects permit bug/comment mutations |
| `createdAt` / `updatedAt` | Date | Auto timestamps | — | — |

- **Indexes:** Unique index on `key`.

---

### 2.3 `bugs` (`server/src/models/Bug.js`)

| Field | Type | Constraints / Validation | Default | Notes |
|-------|------|--------------------------|---------|-------|
| `title` | String | `required`, `trim`, `minlength: 5`, `maxlength: 150` | — | Issue summary |
| `description` | String | `required`, `maxlength: 5000` | — | Full description |
| `project` | ObjectId | `ref: "Project"`, `required` | — | Parent project |
| `reportedBy` | ObjectId | `ref: "User"`, `required` | — | Reporter |
| `assignedTo` | ObjectId | `ref: "User"` | `null` | Must be active project member with role `"developer"` |
| `severity` | String | `enum: ["critical", "high", "medium", "low"]` | `"medium"` | Technical impact |
| `priority` | String | `enum: ["P0", "P1", "P2", "P3"]` | `"P2"` | Scheduling urgency |
| `status` | String | `enum: ["open", "in-progress", "resolved", "closed", "reopened"]` | `"open"` | Transitions enforced by `validateTransition` |
| `stepsToReproduce` | String | `maxlength: 5000` | `""` | Optional repro steps |
| `expectedResult` | String | `maxlength: 2000` | `""` | Optional expected behavior |
| `actualResult` | String | `maxlength: 2000` | `""` | Optional actual behavior |
| `environment` | String | `maxlength: 500` | `""` | Note: Zod validator allows 1000; model enforces 500 |
| `attachments` | `[Subdocument]` | `{ url: String (req), publicId: String (req), filename: String (req) }` | `[]` | Schema exists; upload/delete API not yet implemented |
| `dueDate` | Date | nullable | `null` | Target resolution date |
| `resolvedAt` | Date | nullable | `null` | Set on `"resolved"`, reset to `null` on `"reopened"` |
| `createdAt` / `updatedAt` | Date | Auto timestamps | — | — |

- **Indexes:**
  - `{ project: 1, status: 1 }`
  - `{ assignedTo: 1, status: 1 }`
  - `{ title: "text", description: "text" }`

---

### 2.4 `comments` (`server/src/models/Comment.js`)

| Field | Type | Constraints / Validation | Default | Notes |
|-------|------|--------------------------|---------|-------|
| `bug` | ObjectId | `ref: "Bug"`, `required` | — | Parent bug |
| `author` | ObjectId | `ref: "User"`, `required` | — | Comment author |
| `content` | String | `required`, `trim`, `minlength: 1`, `maxlength: 2000` | — | Comment text |
| `isEdited` | Boolean | — | `false` | Set to `true` on `PATCH` |
| `createdAt` / `updatedAt` | Date | Auto timestamps | — | — |

- **Indexes:** `{ bug: 1, createdAt: 1 }`

---

### 2.5 `activities` (`server/src/models/Activity.js`)

| Field | Type | Constraints / Validation | Default | Notes |
|-------|------|--------------------------|---------|-------|
| `bug` | ObjectId | `ref: "Bug"`, `required` | — | Target bug |
| `project` | ObjectId | `ref: "Project"`, `required` | — | Parent project |
| `user` | ObjectId | `ref: "User"`, `required` | — | **Actor field** (note: `testRemainingModels.js` mistakenly uses `performedBy`) |
| `action` | String | `required`, `enum`: `bug_created`, `bug_updated`, `bug_assigned`, `status_changed`, `comment_added`, `comment_updated`, `comment_deleted`, `attachment_added`, `attachment_removed` | — | Event type |
| `description` | String | `required`, `maxlength: 1000` | — | Human-readable summary |
| `oldValue` | Mixed | — | `null` | Previous value snapshot |
| `newValue` | Mixed | — | `null` | Updated value snapshot |
| `createdAt` / `updatedAt` | Date | Auto timestamps | — | — |

- **Indexes:** `{ bug: 1, createdAt: -1 }`

---

### 2.6 `notifications` (`server/src/models/Notification.js`)

| Field | Type | Constraints / Validation | Default | Notes |
|-------|------|--------------------------|---------|-------|
| `recipient` | ObjectId | `ref: "User"`, `required` | — | Target user |
| `sender` | ObjectId | `ref: "User"` | `null` | Actor triggering notification |
| `bug` | ObjectId | `ref: "Bug"` | `null` | Optional related bug |
| `project` | ObjectId | `ref: "Project"` | `null` | Optional related project |
| `type` | String | `required`, `enum`: `project_added`, `bug_assigned`, `status_changed`, `comment_added`, `critical_bug` | — | Notification category |
| `title` | String | `required`, `maxlength: 150` | — | Short heading |
| `message` | String | `required`, `maxlength: 1000` | — | Body text |
| `isRead` | Boolean | — | `false` | Read indicator (note: no `readAt` field exists in schema) |
| `createdAt` / `updatedAt` | Date | Auto timestamps | — | — |

- **Indexes:** `{ recipient: 1, isRead: 1, createdAt: -1 }`

---

## 3. Schema vs. Script Discrepancies Found

1. `server/scripts/testProjectBug.js` contains a copy of the `Comment` Mongoose model rather than a Project/Bug test script.
2. `server/scripts/testRemainingModels.js`:
   - Passes `performedBy` instead of `user` to `Activity.create(...)` (causes `ValidationError`).
   - Uses project key `` `RM${id}` `` (contains lowercase letters / can exceed 10 chars vs `/^[A-Z0-9]{2,10}$/`).
   - Assigns `notification.readAt` which is not defined in `Notification.js`.
3. `server/src/validators/bugValidator.js` allows `environment` up to 1000 chars while `Bug.js` enforces `maxlength: 500`.
