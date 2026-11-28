# Joineazy — Courses, Groups & Assignment Management (Round 2)

A full-stack, role-based web app. **Professors** run courses, post individual or
group assignments and track every student's progress. **Students** enroll in
courses, form groups per course and acknowledge their submissions. In a group
assignment **only the group leader can acknowledge**, and it counts for every
member.

Round 2 builds on the Round 1 prototype: a polished, responsive UI, a course
based data model, and stricter backend rules.

## 🚀 Tech Stack

- **Frontend:** React (Vite) + Tailwind CSS + React Router + lucide-react
- **Backend:** Node.js + Express + JWT auth + bcrypt
- **Database:** PostgreSQL (`pg`) — 9 related tables
- **DevOps:** Docker + Docker Compose (database, API, nginx-served frontend)

## 📂 Project structure

```
joineazy/
├── backend/
│   ├── db/schema.sql          (tables, constraints, indexes)
│   ├── src/
│   │   ├── routes/            (auth.js, student.js, admin.js)
│   │   ├── data.js            (loads data, progress + status rules)
│   │   ├── db.js              (connection, schema setup, demo data, reset)
│   │   ├── http.js            (JWT check, role check, error handling)
│   │   └── index.js           (server start-up)
│   ├── Dockerfile
│   └── .env
├── frontend/
│   ├── src/
│   │   ├── components/        (Layout, CourseCard, AssignmentCard, GroupPanel, modals, charts, ui)
│   │   ├── context/           (AuthContext, ThemeContext, ToastContext)
│   │   ├── lib/               (api.js, format.js, hooks.js)
│   │   ├── pages/             (Login, Register, student/, admin/)
│   │   ├── App.jsx
│   │   └── main.jsx
│   ├── Dockerfile
│   ├── nginx.conf
│   └── vercel.json
├── docker-compose.yml
└── README.md
```

## 🎨 UI/UX design choices

| Choice | Why |
|---|---|
| **Course cards in a responsive grid** | A course is the natural starting point. Each card is fully clickable and shows progress, so students see where they stand before opening anything. |
| **Course → Assignment drill-down** | Students never face one long mixed list. Course page has two tabs: *Assignments* and *My group*. |
| **Assignment page with a step tracker** | "Upload your work" then "Acknowledge" makes the process obvious. Once acknowledged, the tracker is replaced by a green confirmation with an animated check. |
| **Leader-only acknowledgment, explained in the UI** | Members see a lock note ("Only your group leader can acknowledge…") instead of a mysterious disabled button. Every member sees a per-person "Submitted" check once the leader confirms. |
| **Progress bars, badges and status colours** | Green = submitted, yellow = pending, red = overdue, used the same way on every screen (student and professor). |
| **Two-step confirmation modal** | Acknowledging is irreversible, so it asks "Have you submitted?" then "Confirm". |
| **Form validation with inline messages + button spinners** | Login and register check fields before sending, show the message under the field, and show a spinner while waiting for the server. |
| **Professor dashboard = courses + analytics** | Course cards show student count and a stacked submitted/pending/overdue bar. Below them: a donut chart, completion per assignment, and the latest acknowledgments. |
| **Status filters with counts** | On an assignment's page the professor filters by All / Submitted / Pending / Overdue; the filter runs on the server. |
| **Dark / light mode** | One toggle on every page, saved in the browser, no flash on load. |
| **Reduced motion respected** | Animations switch off for users who ask for it. |

## 📸 Screenshots

Login, student dashboard, course page, assignment page, professor dashboard and
assignment status page.

## Running locally

### Option A — Docker (easiest)

```bash
docker compose up --build
```
App on `http://localhost:8080`, API on `http://localhost:4000/api/health`.

### Option B — Without Docker

You need Node 18+ and a PostgreSQL database (local, or a free online one such
as Neon).

#### 1. Backend

```bash
cd backend
cp .env.example .env
# edit .env: set DATABASE_URL and JWT_SECRET
npm install
npm start
```
Runs on `http://localhost:4000`. On first start it creates all tables and adds
demo data. (An older Round 1 database is upgraded automatically; its demo data
is replaced.)

#### 2. Frontend

```bash
cd frontend
npm install
npm run dev
```
Runs on `http://localhost:5173`. The dev server forwards `/api` to the backend.

### Demo accounts

| Role | Email | Password |
|---|---|---|
| Student | aman@student.com | student123 |
| Professor | prof@joineazy.com | admin123 |
| Professor (other course) | prof2@joineazy.com | admin123 |

The **Reset demo data** button in the sidebar restores the original data.

## 🗄️ Database schema

```mermaid
erDiagram
  users ||--o{ courses : "teaches (professor_id)"
  users ||--o{ enrollments : "enrolls"
  courses ||--o{ enrollments : "has"
  courses ||--o{ groups : "has"
  courses ||--o{ assignments : "has"
  groups ||--o{ group_members : "has"
  users ||--o{ group_members : "joins"
  groups ||--o{ group_invites : "invites"
  assignments ||--o{ assignment_groups : "targets"
  groups ||--o{ assignment_groups : "assigned"
  assignments ||--o{ submissions : "receives"
  users ||--o{ submissions : "individual"
  groups ||--o{ submissions : "group"
```

| Table | Purpose |
|---|---|
| `users` | Students and professors (`role`), hashed password |
| `courses` | Code, name, description, the professor who teaches it |
| `enrollments` | Which students are in which course |
| `groups` | Group name and leader, **inside one course** |
| `group_members` | Membership (`active` / `former` for rejoin). One active group per student per course (unique index) |
| `group_invites` | Email invites for people who have not registered yet |
| `assignments` | Belongs to a course; `submission_type` = individual or group; `target` = all or specific groups |
| `assignment_groups` | Which groups a group assignment is for |
| `submissions` | The acknowledgment record: `user_id` for individual work, `group_id` for group work, plus who confirmed and when |

Key constraints:
- `submissions` must have **either** `user_id` **or** `group_id` (CHECK), and each is unique per assignment, so nobody can acknowledge twice.
- A group submission is one row owned by the group, so **it automatically shows for every member**.

## Architecture

```
Browser (React)  --/api + JWT-->  Express (auth, roles, rules)  --SQL-->  PostgreSQL
```

1. React sends `Authorization: Bearer <token>` with every request.
2. Express verifies the token, checks the role, and applies the rules (leader-only
   acknowledgment, one group per course, professors only see their own courses).
3. PostgreSQL stores the data; constraints back the rules up.
4. Login returns the token, the user and a `redirectTo` path (`/admin` or
   `/dashboard`) so each role lands on the right screen.

## API reference

All routes start with `/api`. Everything except login/register needs the JWT header.

| Method | Route | Who | Description |
|---|---|---|---|
| POST | `/auth/register` | anyone | Create account, returns JWT + `redirectTo` |
| POST | `/auth/login` | anyone | Log in, returns JWT + `redirectTo` |
| GET | `/auth/me` | any | Current user |
| GET | `/student/courses` | student | Enrolled and available courses with progress |
| GET | `/student/courses/:id` | student | Course, assignments, my group |
| POST | `/student/courses/:id/enroll` | student | Enroll in a course |
| POST | `/student/courses/:id/groups` | student | Create a group (I become leader) |
| POST | `/student/courses/:id/group/members` | leader | Add member by email or student ID |
| DELETE | `/student/courses/:id/group/members/:memberId` | leader | Remove a member |
| DELETE | `/student/courses/:id/group/invites?email=` | leader | Cancel an invite |
| POST | `/student/courses/:id/group/leave` | student | Leave the group |
| GET | `/student/courses/:id/ungrouped` | student | Classmates without a group |
| POST | `/student/groups/:id/rejoin` | student | Rejoin a group I left |
| GET | `/student/assignments` | student | All my assignments |
| GET | `/student/assignments/:id` | student | One assignment with status and permissions |
| POST | `/student/assignments/:id/confirm` | student / leader | Acknowledge (group work: leader only) |
| GET | `/admin/overview` | professor | Dashboard: course cards, charts, activity |
| POST | `/admin/courses` | professor | Create course |
| PUT | `/admin/courses/:id` | professor | Edit course |
| GET | `/admin/courses/:id` | professor | Students, groups, assignments of a course |
| POST | `/admin/assignments` | professor | Create assignment (`courseId`, `submissionType`, …) |
| PUT | `/admin/assignments/:id` | professor | Edit assignment |
| DELETE | `/admin/assignments/:id` | professor | Delete assignment |
| GET | `/admin/assignments/:id?status=` | professor | Monitor submissions; filter `submitted`, `pending`, `overdue` |
| POST | `/reset` | any signed-in | Restore the original demo data |
| GET | `/health` | no | Health check |

## Key design decisions

- **Groups belong to a course.** A student can lead one group in Databases and be a member of another in Web Dev.
- **Acknowledgment is a record, not a flag.** Individual and group work use the same `submissions` table, which keeps tracking and analytics in one place.
- **Server enforces the rules.** The UI hides the button for non-leaders, but the API also rejects it (HTTP 403).
- **Professors are scoped to their own courses.** Every admin route checks ownership.
- **Simple data loading.** Each request loads the (class-sized) dataset in one database round trip and computes progress in JavaScript; writes use plain SQL.
- **JWT in the Authorization header**, 7-day expiry, bcrypt password hashes.

## Deployment

**Database — Neon (PostgreSQL)**
1. Create a project at https://neon.tech (Postgres 18, region closest to your users)
2. Click **Connect**, copy the connection string (keep `?sslmode=require`)
3. Use it as `DATABASE_URL`. Tables and demo data are created when the backend starts

**Backend — Render**
1. New → Web Service, point it at the repo, root directory `backend`
2. Build command `npm install`, start command `npm start`
3. Environment variables: `DATABASE_URL`, `JWT_SECRET`
4. Use the same region as the database

**Frontend — Vercel**
1. Import the repo, root directory `frontend`
2. Build command `npm run build`, output directory `dist`
3. Environment variable `VITE_API_URL` = `https://<your-render-url>/api`
   (the app adds `/api` itself if you leave it out)
4. `frontend/vercel.json` makes page refreshes work with React Router

> Render's free tier sleeps when idle, so the first request can take 30–50 s.
> Neon's free tier also pauses an idle database. Open the app once before a demo.
