import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import pg from 'pg';
import bcrypt from 'bcryptjs';

const { Pool } = pg;
const here = path.dirname(fileURLToPath(import.meta.url));

export const pool = new Pool({ connectionString: process.env.DATABASE_URL });
export const query = (text, params) => pool.query(text, params);

/** Run several queries as one all-or-nothing transaction. */
export async function transaction(work) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await work(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

export async function initDb() {

  const old = await query(`SELECT to_regclass('public.courses') AS t`);
  if (!old.rows[0].t) {
    await query(`DROP TABLE IF EXISTS submissions, assignment_groups, assignments,
                 group_invites, group_members, groups, enrollments, courses, users CASCADE`);
  }

  const schema = fs.readFileSync(path.join(here, '../db/schema.sql'), 'utf8');
  await query(schema);

  const { rows } = await query('SELECT count(*)::int AS n FROM users');
  if (rows[0].n === 0) {
    await seed();
    console.log('Empty database: demo data added.');
  }
}

const daysFromNow = (n) => new Date(Date.now() + n * 864e5);

/** Wipes every table and puts the original demo data back. */
export const resetDb = () => seed();

async function seed() {
  const studentHash = bcrypt.hashSync('student123', 10);
  const adminHash = bcrypt.hashSync('admin123', 10);

  // Turn a value into a safe SQL literal (all values here are our own constants)
  const q = (v) =>
    v === null ? 'NULL'
    : v instanceof Date ? `'${v.toISOString()}'`
    : `'${String(v).replace(/'/g, "''")}'`;
  const rows = (list) => list.map((r) => `(${r.map(q).join(',')})`).join(',');

  const students = [
    ['u1', 'Aman Sharma', 'aman@student.com', 'S2101'],
    ['u2', 'Diya Patel', 'diya@student.com', 'S2102'],
    ['u3', 'Kabir Singh', 'kabir@student.com', 'S2103'],
    ['u4', 'Isha Verma', 'isha@student.com', 'S2104'],
    ['u5', 'Rohan Das', 'rohan@student.com', 'S2105'],
    ['u6', 'Anaya Gupta', 'anaya@student.com', 'S2106'],
    ['u7', 'Vikram Rao', 'vikram@student.com', 'S2107'],
    ['u8', 'Sara Khan', 'sara@student.com', 'S2108'],
    ['u9', 'Neel Joshi', 'neel@student.com', 'S2109'],
    ['u10', 'Tara Nair', 'tara@student.com', 'S2110'],
  ];
  const users = [
    ['u0', 'Prof. Meera Iyer', 'prof@joineazy.com', null, adminHash, 'admin'],
    ['u11', 'Prof. Rahul Mehta', 'prof2@joineazy.com', null, adminHash, 'admin'],
    ...students.map(([id, name, email, sid]) => [id, name, email, sid, studentHash, 'student']),
  ];

  const courses = [
    ['c1', 'CS301', 'Database Management Systems', 'Relational design, SQL and transactions.', 'u0'],
    ['c2', 'CS305', 'Web Development', 'Modern full stack web apps with React and Node.', 'u0'],
    ['c3', 'CS310', 'Cloud Computing', 'Containers, deployment and cloud services.', 'u11'],
  ];
  const range = (a, b) => Array.from({ length: b - a + 1 }, (_, i) => `u${a + i}`);
  const enrollments = [
    ...range(1, 10).map((u) => ['c1', u]),
    ...range(1, 8).map((u) => ['c2', u]),
    ...['u1', 'u2', 'u3', 'u9', 'u10'].map((u) => ['c3', u]),
  ];

  const created = daysFromNow(-20);
  const groups = [
    ['g1', 'c1', 'Team Quasar', 'u1', created],
    ['g2', 'c1', 'Pixel Pioneers', 'u4', created],
    ['g3', 'c1', 'Byte Brigade', 'u7', created],
    ['g4', 'c2', 'Web Weavers', 'u1', created],
    ['g5', 'c2', 'Stack Stars', 'u5', created],
  ];
  const members = [
    ['g1', 'u1', 'c1'], ['g1', 'u2', 'c1'], ['g1', 'u3', 'c1'],
    ['g2', 'u4', 'c1'], ['g2', 'u5', 'c1'], ['g2', 'u6', 'c1'],
    ['g3', 'u7', 'c1'], ['g3', 'u8', 'c1'],
    ['g4', 'u1', 'c2'], ['g4', 'u2', 'c2'],
    ['g5', 'u5', 'c2'], ['g5', 'u6', 'c2'], ['g5', 'u7', 'c2'],
  ];

  const link = 'https://onedrive.live.com/';
  const posted = daysFromNow(-14);
  // id, course, title, description, due, link, type, target, creator, created
  const A = (id, course, title, desc, days, type, target, by) =>
    [id, course, title, desc, daysFromNow(days), link, type, target, by, posted];
  const assignments = [
    A('a1', 'c1', 'Database Design Case Study', 'Model a library system in 3NF and submit the ER diagram with SQL.', -3, 'group', 'all', 'u0'),
    A('a2', 'c1', 'SQL Query Lab', 'Solve the 15 query problems on the lab sheet.', 2, 'individual', 'all', 'u0'),
    A('a3', 'c1', 'Normalization Worksheet', 'Normalize the given tables up to BCNF.', -8, 'individual', 'all', 'u0'),
    A('a4', 'c2', 'REST API Prototype', 'Build a CRUD API with JWT auth and document each endpoint.', 3, 'group', 'all', 'u0'),
    A('a5', 'c2', 'UI/UX Research Report', 'Run five user interviews and present findings with wireframes.', 6, 'group', 'all', 'u0'),
    A('a6', 'c2', 'JavaScript Mini Project', 'Build a small interactive project with plain JavaScript.', 5, 'individual', 'all', 'u0'),
    A('a7', 'c3', 'Cloud Deployment Lab', 'Containerise the project and deploy it with a short runbook.', 10, 'group', 'all', 'u11'),
    A('a8', 'c3', 'Docker Basics', 'Write a Dockerfile and compose file for the sample app.', 4, 'individual', 'all', 'u11'),
  ];
  const assignmentGroups = [];

  // id, assignment, user (individual), group (group), confirmed by, when
  const submissions = [
    ['s1', 'a1', null, 'g1', 'u1', daysFromNow(-4)],
    ['s2', 'a1', null, 'g2', 'u4', daysFromNow(-3.5)],
    ['s3', 'a3', 'u1', null, 'u1', daysFromNow(-9)],
    ['s4', 'a3', 'u2', null, 'u2', daysFromNow(-9.5)],
    ['s5', 'a3', 'u4', null, 'u4', daysFromNow(-8.5)],
    ['s6', 'a2', 'u1', null, 'u1', daysFromNow(-1)],
    ['s7', 'a4', null, 'g5', 'u5', daysFromNow(-0.5)],
    ['s8', 'a8', 'u2', null, 'u2', daysFromNow(-0.2)],
  ];

  // One script = one trip to the database (fast, even on an online DB)
  const script = `
    TRUNCATE submissions, assignment_groups, assignments, group_invites,
             group_members, groups, enrollments, courses, users CASCADE;
    INSERT INTO users (id, name, email, student_id, password_hash, role) VALUES ${rows(users)};
    INSERT INTO courses (id, code, name, description, professor_id) VALUES ${rows(courses)};
    INSERT INTO enrollments (course_id, user_id) VALUES ${rows(enrollments)};
    INSERT INTO groups (id, course_id, name, leader_id, created_at) VALUES ${rows(groups)};
    INSERT INTO group_members (group_id, user_id, course_id) VALUES ${rows(members)};
    INSERT INTO assignments (id, course_id, title, description, due_date, link, submission_type, target, created_by, created_at) VALUES ${rows(assignments)};
    INSERT INTO submissions (id, assignment_id, user_id, group_id, confirmed_by, confirmed_at) VALUES ${rows(submissions)};
  `;
  await transaction((db) => db.query(script));
}
