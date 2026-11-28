-- Joineazy database schema, Round 2 (PostgreSQL). Safe to run more than once.

CREATE TABLE IF NOT EXISTS users (
  id            TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  email         TEXT NOT NULL UNIQUE,
  student_id    TEXT UNIQUE,                       -- null for professors
  password_hash TEXT NOT NULL,
  role          TEXT NOT NULL CHECK (role IN ('student', 'admin')),  -- admin = professor
  created_at    TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- A course is taught by one professor.
CREATE TABLE IF NOT EXISTS courses (
  id           TEXT PRIMARY KEY,
  code         TEXT NOT NULL,
  name         TEXT NOT NULL,
  description  TEXT NOT NULL DEFAULT '',
  professor_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Which students are enrolled in which course.
CREATE TABLE IF NOT EXISTS enrollments (
  course_id   TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  user_id     TEXT NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
  enrolled_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (course_id, user_id)
);

-- Groups live inside a course.
CREATE TABLE IF NOT EXISTS groups (
  id         TEXT PRIMARY KEY,
  course_id  TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  name       TEXT NOT NULL,
  leader_id  TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
CREATE UNIQUE INDEX IF NOT EXISTS groups_name_per_course
  ON groups (course_id, lower(name));

-- status = 'former' lets a student who left rejoin later.
CREATE TABLE IF NOT EXISTS group_members (
  group_id  TEXT NOT NULL REFERENCES groups(id)  ON DELETE CASCADE,
  user_id   TEXT NOT NULL REFERENCES users(id)   ON DELETE CASCADE,
  course_id TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  status    TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'former')),
  joined_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, user_id)
);
-- A student can be in only one active group per course.
CREATE UNIQUE INDEX IF NOT EXISTS one_active_group_per_course
  ON group_members (user_id, course_id) WHERE status = 'active';

-- Email invites for students who have not registered yet.
CREATE TABLE IF NOT EXISTS group_invites (
  group_id   TEXT NOT NULL REFERENCES groups(id) ON DELETE CASCADE,
  email      TEXT NOT NULL,
  invited_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  PRIMARY KEY (group_id, email)
);

CREATE TABLE IF NOT EXISTS assignments (
  id              TEXT PRIMARY KEY,
  course_id       TEXT NOT NULL REFERENCES courses(id) ON DELETE CASCADE,
  title           TEXT NOT NULL,
  description     TEXT NOT NULL DEFAULT '',
  due_date        TIMESTAMPTZ NOT NULL,
  link            TEXT NOT NULL,                   -- OneDrive submission link
  submission_type TEXT NOT NULL DEFAULT 'group'
                  CHECK (submission_type IN ('individual', 'group')),
  target          TEXT NOT NULL DEFAULT 'all' CHECK (target IN ('all', 'groups')),
  created_by      TEXT REFERENCES users(id) ON DELETE SET NULL,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- Used only for group assignments with target = 'groups'.
CREATE TABLE IF NOT EXISTS assignment_groups (
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  group_id      TEXT NOT NULL REFERENCES groups(id)      ON DELETE CASCADE,
  PRIMARY KEY (assignment_id, group_id)
);

-- The acknowledgment record.
--   individual assignment -> user_id is set, group_id is null
--   group assignment      -> group_id is set (confirmed by the leader), user_id is null
CREATE TABLE IF NOT EXISTS submissions (
  id            TEXT PRIMARY KEY,
  assignment_id TEXT NOT NULL REFERENCES assignments(id) ON DELETE CASCADE,
  user_id       TEXT REFERENCES users(id)  ON DELETE CASCADE,
  group_id      TEXT REFERENCES groups(id) ON DELETE CASCADE,
  confirmed_by  TEXT REFERENCES users(id)  ON DELETE SET NULL,
  confirmed_at  TIMESTAMPTZ NOT NULL DEFAULT now(),
  CHECK ((user_id IS NOT NULL) <> (group_id IS NOT NULL))
);
CREATE UNIQUE INDEX IF NOT EXISTS one_submission_per_student
  ON submissions (assignment_id, user_id)  WHERE user_id  IS NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS one_submission_per_group
  ON submissions (assignment_id, group_id) WHERE group_id IS NOT NULL;
