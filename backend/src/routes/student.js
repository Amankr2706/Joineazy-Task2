import { Router } from 'express';
import crypto from 'node:crypto';
import { query, transaction } from '../db.js';
import { fail, requireAuth, requireRole, wrap } from '../http.js';
import {
  MAX_GROUP_SIZE,
  appliesTo,
  courseAssignments,
  courseById,
  groupOf,
  groupSubmission,
  hydrateGroup,
  individualSubmission,
  isEnrolled,
  loadDb,
  studentAssignment,
  studentCourseProgress,
  ungroupedStudents,
  userById,
} from '../data.js';

const router = Router();
router.use(requireAuth, requireRole('student', 'Student access required.'));

const byDue = (a, b) => new Date(a.dueDate) - new Date(b.dueDate);

/** Course card shown on the student dashboard. */
function courseCard(db, course, userId) {
  const group = groupOf(db, userId, course.id);
  return {
    id: course.id,
    code: course.code,
    name: course.name,
    description: course.description,
    professorName: userById(db, course.professorId)?.name || 'Professor',
    studentCount: course.studentIds.length,
    assignmentCount: courseAssignments(db, course.id).length,
    progress: studentCourseProgress(db, course, userId),
    groupName: group ? group.name : null,
  };
}

/** Loads the data and makes sure the student is enrolled in the course. */
async function enrolledCourse(req) {
  const db = await loadDb();
  const course = courseById(db, req.params.id) || fail('Course not found.', 404);
  if (!isEnrolled(course, req.user.id)) fail('Enroll in this course first.', 403);
  return { db, course };
}

/* -------------------------------- courses ------------------------------ */

router.get(
  '/courses',
  wrap(async (req, res) => {
    const db = await loadDb();
    res.json({
      enrolled: db.courses
        .filter((c) => isEnrolled(c, req.user.id))
        .map((c) => courseCard(db, c, req.user.id)),
      available: db.courses
        .filter((c) => !isEnrolled(c, req.user.id))
        .map((c) => courseCard(db, c, req.user.id)),
    });
  }),
);

router.post(
  '/courses/:id/enroll',
  wrap(async (req, res) => {
    const db = await loadDb();
    const course = courseById(db, req.params.id) || fail('Course not found.', 404);
    await query(
      `INSERT INTO enrollments (course_id, user_id) VALUES ($1,$2) ON CONFLICT DO NOTHING`,
      [course.id, req.user.id],
    );
    res.status(201).json({ ok: true });
  }),
);

/** One course: its assignments, the student's group and progress. */
router.get(
  '/courses/:id',
  wrap(async (req, res) => {
    const { db, course } = await enrolledCourse(req);
    const group = groupOf(db, req.user.id, course.id);

    const assignments = courseAssignments(db, course.id)
      .filter((a) => appliesTo(db, a, req.user.id))
      .map((a) => studentAssignment(db, a, req.user))
      .sort(byDue);

    const previousGroups = group
      ? []
      : db.groups
          .filter((g) => g.courseId === course.id && g.formerMemberIds.includes(req.user.id))
          .map((g) => ({
            id: g.id,
            name: g.name,
            size: g.memberIds.length,
            full: g.memberIds.length >= MAX_GROUP_SIZE,
            progress: hydrateGroup(db, g).progress,
          }));

    res.json({
      course: courseCard(db, course, req.user.id),
      group: group ? hydrateGroup(db, group) : null,
      previousGroups,
      assignments,
    });
  }),
);

/* -------------------------------- groups ------------------------------- */

router.get(
  '/courses/:id/ungrouped',
  wrap(async (req, res) => {
    const { db, course } = await enrolledCourse(req);
    res.json(ungroupedStudents(db, course));
  }),
);

router.post(
  '/courses/:id/groups',
  wrap(async (req, res) => {
    const { db, course } = await enrolledCourse(req);
    const name = String(req.body.name || '').trim();

    if (groupOf(db, req.user.id, course.id)) fail('You are already in a group for this course.');
    if (name.length < 3) fail('Group name needs at least 3 characters.');
    if (db.groups.some((g) => g.courseId === course.id && g.name.toLowerCase() === name.toLowerCase())) {
      fail('A group with that name already exists in this course.', 409);
    }

    const id = crypto.randomUUID();
    await transaction(async (c) => {
      await c.query(
        'INSERT INTO groups (id, course_id, name, leader_id) VALUES ($1,$2,$3,$4)',
        [id, course.id, name, req.user.id],
      );
      await c.query(
        'INSERT INTO group_members (group_id, user_id, course_id) VALUES ($1,$2,$3)',
        [id, req.user.id, course.id],
      );
    });
    res.status(201).json({ id });
  }),
);

router.post(
  '/courses/:id/group/members',
  wrap(async (req, res) => {
    const { db, course } = await enrolledCourse(req);
    const group = groupOf(db, req.user.id, course.id) || fail('Create a group first.');
    const key = String(req.body.identifier || '').trim().toLowerCase();

    if (group.leaderId !== req.user.id) fail('Only the group leader can add members.', 403);
    if (!key) fail('Enter a student email or ID.');
    if (group.memberIds.length + group.invites.length >= MAX_GROUP_SIZE) {
      fail(`Groups can have at most ${MAX_GROUP_SIZE} members.`);
    }

    const target = db.users.find(
      (u) =>
        u.role === 'student' &&
        (u.email === key || (u.studentId || '').toLowerCase() === key),
    );

    // Not registered yet: keep an invite that auto-joins on sign up.
    if (!target) {
      if (!/^\S+@\S+\.\S+$/.test(key)) {
        fail('No student has that ID yet. Invite them with their email.');
      }
      if (group.invites.some((i) => i.email === key)) {
        fail('That email already has a pending invite.', 409);
      }
      await query('INSERT INTO group_invites (group_id, email) VALUES ($1,$2)', [group.id, key]);
      return res.status(201).json({ name: key, invited: true });
    }

    if (!isEnrolled(course, target.id)) {
      fail(`${target.name} is not enrolled in ${course.code}.`);
    }
    if (groupOf(db, target.id, course.id)) {
      fail(`${target.name} is in another group. They must leave it first.`);
    }
    await query(
      `INSERT INTO group_members (group_id, user_id, course_id, status, joined_at)
       VALUES ($1,$2,$3,'active',now())
       ON CONFLICT (group_id, user_id)
       DO UPDATE SET status = 'active', joined_at = now()`,
      [group.id, target.id, course.id],
    );
    res.status(201).json({ ...target, invited: false });
  }),
);

router.delete(
  '/courses/:id/group/invites',
  wrap(async (req, res) => {
    const { db, course } = await enrolledCourse(req);
    const group = groupOf(db, req.user.id, course.id) || fail('You are not in a group.');
    if (group.leaderId !== req.user.id) fail('Only the leader can cancel invites.', 403);
    await query('DELETE FROM group_invites WHERE group_id = $1 AND email = $2', [
      group.id,
      String(req.query.email || ''),
    ]);
    res.json({ ok: true });
  }),
);

router.delete(
  '/courses/:id/group/members/:memberId',
  wrap(async (req, res) => {
    const { db, course } = await enrolledCourse(req);
    const group = groupOf(db, req.user.id, course.id) || fail('You are not in a group.');
    if (group.leaderId !== req.user.id) fail('Only the leader can remove members.', 403);
    if (req.params.memberId === req.user.id) fail('Use "Leave group" to remove yourself.');
    await query('DELETE FROM group_members WHERE group_id = $1 AND user_id = $2', [
      group.id,
      req.params.memberId,
    ]);
    res.json({ ok: true });
  }),
);

router.post(
  '/courses/:id/group/leave',
  wrap(async (req, res) => {
    const { db, course } = await enrolledCourse(req);
    const group = groupOf(db, req.user.id, course.id) || fail('You are not in a group.');
    const remaining = group.memberIds.filter((id) => id !== req.user.id);

    // The group and its confirmations stay, so the student can rejoin later.
    await transaction(async (c) => {
      await c.query(
        `UPDATE group_members SET status = 'former' WHERE group_id = $1 AND user_id = $2`,
        [group.id, req.user.id],
      );
      if (remaining.length === 0) {
        await c.query('UPDATE groups SET leader_id = NULL WHERE id = $1', [group.id]);
      } else if (group.leaderId === req.user.id) {
        await c.query('UPDATE groups SET leader_id = $1 WHERE id = $2', [remaining[0], group.id]);
      }
    });
    res.json({ ok: true });
  }),
);

router.post(
  '/groups/:id/rejoin',
  wrap(async (req, res) => {
    const db = await loadDb();
    const group = db.groups.find((g) => g.id === req.params.id) || fail('Group not found.', 404);

    if (groupOf(db, req.user.id, group.courseId)) fail('You are already in a group.');
    if (!group.formerMemberIds.includes(req.user.id)) fail('You were not in that group.');
    if (group.memberIds.length >= MAX_GROUP_SIZE) fail('That group is full.');

    await transaction(async (c) => {
      if (group.memberIds.length === 0) {
        await c.query('UPDATE groups SET leader_id = $1 WHERE id = $2', [req.user.id, group.id]);
      }
      await c.query(
        `UPDATE group_members SET status = 'active', joined_at = now()
         WHERE group_id = $1 AND user_id = $2`,
        [group.id, req.user.id],
      );
    });
    res.json({ ok: true });
  }),
);

/* ------------------------------ assignments ---------------------------- */

/** Every assignment from every enrolled course. */
router.get(
  '/assignments',
  wrap(async (req, res) => {
    const db = await loadDb();
    const list = db.courses
      .filter((c) => isEnrolled(c, req.user.id))
      .flatMap((c) => courseAssignments(db, c.id))
      .filter((a) => appliesTo(db, a, req.user.id))
      .map((a) => studentAssignment(db, a, req.user))
      .sort(byDue);
    res.json(list);
  }),
);

router.get(
  '/assignments/:id',
  wrap(async (req, res) => {
    const db = await loadDb();
    const assignment = db.assignments.find((a) => a.id === req.params.id) || fail('Assignment not found.', 404);
    const course = courseById(db, assignment.courseId);
    if (!isEnrolled(course, req.user.id)) fail('Enroll in this course first.', 403);
    if (!appliesTo(db, assignment, req.user.id)) fail('This assignment is not for your group.', 403);

    res.json({
      assignment: studentAssignment(db, assignment, req.user),
      course: courseCard(db, course, req.user.id),
    });
  }),
);

/**
 * Acknowledge a submission.
 *  - individual assignment: the student acknowledges their own work
 *  - group assignment: ONLY the group leader can; it then counts for every
 *    member because the record belongs to the group
 */
router.post(
  '/assignments/:id/confirm',
  wrap(async (req, res) => {
    const db = await loadDb();
    const assignment = db.assignments.find((a) => a.id === req.params.id) || fail('Assignment not found.', 404);
    const course = courseById(db, assignment.courseId);

    if (!isEnrolled(course, req.user.id)) fail('Enroll in this course first.', 403);
    if (!appliesTo(db, assignment, req.user.id)) fail('This assignment is not for your group.', 403);

    let userId = null;
    let groupId = null;

    if (assignment.submissionType === 'individual') {
      if (individualSubmission(db, assignment.id, req.user.id)) {
        fail('You already acknowledged this assignment.', 409);
      }
      userId = req.user.id;
    } else {
      const group = groupOf(db, req.user.id, course.id) || fail('Create or join a group in this course first.');
      if (group.leaderId !== req.user.id) {
        fail('Only the group leader can acknowledge a group submission.', 403);
      }
      if (groupSubmission(db, assignment.id, group.id)) {
        fail('Your group already acknowledged this assignment.', 409);
      }
      groupId = group.id;
    }

    try {
      await query(
        `INSERT INTO submissions (id, assignment_id, user_id, group_id, confirmed_by)
         VALUES ($1,$2,$3,$4,$5)`,
        [crypto.randomUUID(), assignment.id, userId, groupId, req.user.id],
      );
    } catch (err) {
      if (err.code === '23505') fail('This was already acknowledged.', 409);
      throw err;
    }
    res.status(201).json({ ok: true });
  }),
);

export default router;
