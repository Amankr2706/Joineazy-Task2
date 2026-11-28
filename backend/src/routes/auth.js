import { Router } from 'express';
import bcrypt from 'bcryptjs';
import crypto from 'node:crypto';
import { query, transaction } from '../db.js';
import { fail, requireAuth, signToken, wrap } from '../http.js';
import { MAX_GROUP_SIZE } from '../data.js';

const router = Router();

const homeFor = (role) => (role === 'admin' ? '/admin' : '/dashboard');

const toUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  studentId: row.student_id,
  role: row.role,
});

router.post(
  '/login',
  wrap(async (req, res) => {
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
    const row = rows[0];
    if (!row || !bcrypt.compareSync(password, row.password_hash)) {
      fail('Incorrect email or password.', 401);
    }
    res.json({ token: signToken(row), user: toUser(row), redirectTo: homeFor(row.role) });
  }),
);

router.post(
  '/register',
  wrap(async (req, res) => {
    const name = String(req.body.name || '').trim();
    const email = String(req.body.email || '').trim().toLowerCase();
    const password = String(req.body.password || '');
    const role = req.body.role === 'admin' ? 'admin' : 'student';
    const studentId = String(req.body.studentId || '').trim();

    if (name.length < 2) fail('Please enter your full name.');
    if (!/^\S+@\S+\.\S+$/.test(email)) fail('Enter a valid email address.');
    if (password.length < 6) fail('Password needs at least 6 characters.');
    if (role === 'student' && !studentId) fail('Student ID is required.');

    const dupEmail = await query('SELECT 1 FROM users WHERE email = $1', [email]);
    if (dupEmail.rowCount) fail('That email is already registered.', 409);
    if (role === 'student') {
      const dupId = await query(
        'SELECT 1 FROM users WHERE lower(student_id) = lower($1)',
        [studentId],
      );
      if (dupId.rowCount) fail('That student ID is already in use.', 409);
    }

    const id = crypto.randomUUID();
    const user = await transaction(async (db) => {
      const { rows } = await db.query(
        `INSERT INTO users (id, name, email, student_id, password_hash, role)
         VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
        [
          id,
          name,
          email,
          role === 'student' ? studentId.toUpperCase() : null,
          bcrypt.hashSync(password, 10),
          role,
        ],
      );

      // Groups that invited this email before sign up: enroll the student in
      // that course and put them in the group (if there is room).
      if (role === 'student') {
        const invites = await db.query(
          `SELECT i.group_id, g.course_id FROM group_invites i
           JOIN groups g ON g.id = i.group_id WHERE i.email = $1`,
          [email],
        );
        for (const { group_id: groupId, course_id: courseId } of invites.rows) {
          await db.query(
            'DELETE FROM group_invites WHERE group_id = $1 AND email = $2',
            [groupId, email],
          );
          await db.query(
            `INSERT INTO enrollments (course_id, user_id) VALUES ($1,$2)
             ON CONFLICT DO NOTHING`,
            [courseId, id],
          );
          const count = await db.query(
            `SELECT count(*)::int AS n FROM group_members
             WHERE group_id = $1 AND status = 'active'`,
            [groupId],
          );
          const already = await db.query(
            `SELECT 1 FROM group_members
             WHERE user_id = $1 AND course_id = $2 AND status = 'active'`,
            [id, courseId],
          );
          if (count.rows[0].n < MAX_GROUP_SIZE && !already.rowCount) {
            if (count.rows[0].n === 0) {
              await db.query('UPDATE groups SET leader_id = $1 WHERE id = $2', [id, groupId]);
            }
            await db.query(
              'INSERT INTO group_members (group_id, user_id, course_id) VALUES ($1,$2,$3)',
              [groupId, id, courseId],
            );
          }
        }
      }
      return rows[0];
    });

    res.status(201).json({ token: signToken(user), user: toUser(user), redirectTo: homeFor(user.role) });
  }),
);

router.get('/me', requireAuth, (req, res) => res.json({ user: req.user }));

export default router;
