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

### **Login**  :
<img width="1826" height="967" alt="Screenshot (193)" src="https://github.com/user-attachments/assets/2220ee95-1a8a-4bd6-9876-3d9a497d6f98" />

### **Student Dashboard**  :
<img width="1896" height="902" alt="Screenshot (195)" src="https://github.com/user-attachments/assets/7f9806bc-3328-47c4-a414-10fa72adecac" />

### **Course Page**  :
<img width="1892" height="906" alt="Screenshot (194)" src="https://github.com/user-attachments/assets/e725f37f-e5c7-4e87-9776-4766cc2f3e38" />

### **Assignment Page**  :
<img width="1889" height="903" alt="Screenshot (196)" src="https://github.com/user-attachments/assets/76833825-0a35-44e5-827f-a3612cc99cc7" />

### **Professor Dashboard  :
<img width="1896" height="893" alt="Screenshot (197)" src="https://github.com/user-attachments/assets/a3a868ee-5b9a-4c32-8115-604293a52674" />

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
