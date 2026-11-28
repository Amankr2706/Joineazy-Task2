import jwt from 'jsonwebtoken';
import { query } from './db.js';

/** An error that carries an HTTP status and a message for the user. */
export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}

export const fail = (message, status = 400) => {
  throw new HttpError(status, message);
};

/** Lets route handlers be async without try/catch everywhere. */
export const wrap = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);

export const signToken = (user) =>
  jwt.sign({ id: user.id, role: user.role }, process.env.JWT_SECRET, {
    expiresIn: '7d',
  });

/** Reads the Bearer token, loads the user, and puts it on req.user. */
export const requireAuth = wrap(async (req, _res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) fail('Please sign in again.', 401);

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    fail('Please sign in again.', 401);
  }

  const { rows } = await query(
    `SELECT id, name, email, student_id AS "studentId", role
     FROM users WHERE id = $1`,
    [payload.id],
  );
  if (!rows[0]) fail('Please sign in again.', 401);
  req.user = rows[0];
  next();
});

export const requireRole = (role, message) => (req, _res, next) => {
  if (req.user.role !== role) return next(new HttpError(403, message));
  next();
};

// eslint-disable-next-line no-unused-vars
export function errorHandler(err, _req, res, _next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ message: err.message });
  }
  console.error(err);
  res.status(500).json({ message: 'Server error. Please try again.' });
}
