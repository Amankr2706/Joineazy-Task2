import { Router } from 'express';
import crypto from 'node:crypto';
import { query, transaction } from '../db.js';
import { fail, requireAuth, requireRole, wrap } from '../http.js';
import {
  assignmentStats,
  assignmentUnits,
  courseAssignments,
  courseById,
  courseStats,
  groupOf,
  groupSubmission,
  hydrateGroup,
  isActive,
  loadDb,
  statusOfUnit,
  userById,
  withConfirmer,
  individualSubmission,
} from '../data.js';

const router = Router();
router.use(requireAuth, requireRole('admin', 'Professor access required.'));

const pct = (done, total) => (total ? Math.round((done / total) * 100) : 0);

/** A course the logged-in professor teaches, or a 404/403. */
function ownCourse(db, courseId, professorId) {
  const course = courseById(db, courseId) || fail('Course not found.', 404);
  if (course.professorId !== professorId) fail('That is not one of your courses.', 403);
  return course;
}

/** Course card with the numbers the professor dashboard shows. */
function courseCard(db, course) {
  const assignments = courseAssignments(db, course.id);
  return {
    id: course.id,
    code: course.code,
    name: course.name,
    description: course.description,
    studentCount: course.studentIds.length,
    groupCount: db.groups.filter((g) => g.courseId === course.id && isActive(g)).length,
    assignmentCount: assignments.length,
    stats: courseStats(db, course),
  };
}

/* -------------------------------- courses ------------------------------ */

function cleanCourse(body) {
  const code = String(body.code || '').trim().toUpperCase();
  const name = String(body.name || '').trim();
  if (code.length < 2) fail('Enter a course code, for example CS301.');
  if (name.length < 3) fail('Course name needs at least 3 characters.');
  return { code, name, description: String(body.description || '').trim() };
}

router.post(
  '/courses',
  wrap(async (req, res) => {
    const data = cleanCourse(req.body);
    const id = crypto.randomUUID();
    await query(
      `INSERT INTO courses (id, code, name, description, professor_id) VALUES ($1,$2,$3,$4,$5)`,
      [id, data.code, data.name, data.description, req.user.id],
    );
    res.status(201).json({ id });
  }),
);

router.put(
  '/courses/:id',
  wrap(async (req, res) => {
    ownCourse(await loadDb(), req.params.id, req.user.id);
    const data = cleanCourse(req.body);
    await query(`UPDATE courses SET code=$2, name=$3, description=$4 WHERE id=$1`, [
      req.params.id,
      data.code,
      data.name,
      data.description,
    ]);
    res.json({ ok: true });
  }),
);

router.get(
  '/courses/:id',
  wrap(async (req, res) => {
    const db = await loadDb();
    const course = ownCourse(db, req.params.id, req.user.id);

    const students = course.studentIds
      .map((id) => userById(db, id))
      .filter(Boolean)
      .map((u) => ({ ...u, groupName: groupOf(db, u.id, course.id)?.name || null }));

    res.json({
      course: courseCard(db, course),
      students,
      groups: db.groups
        .filter((g) => g.courseId === course.id && isActive(g))
        .map((g) => hydrateGroup(db, g)),
      assignments: courseAssignments(db, course.id)
        .map((a) => ({ ...a, stats: assignmentStats(db, a) }))
        .sort((a, b) => new Date(b.dueDate) - new Date(a.dueDate)),
    });
  }),
);

/* ------------------------------ assignments ---------------------------- */

/** Validates the assignment form and returns clean values. */
function cleanAssignment(db, body, professorId) {
  const course = ownCourse(db, String(body.courseId || ''), professorId);
  const title = String(body.title || '').trim();
  const link = String(body.link || '').trim();
  const submissionType = body.submissionType === 'individual' ? 'individual' : 'group';
  // Targeting specific groups only makes sense for group assignments.
  const target = submissionType === 'group' && body.target === 'groups' ? 'groups' : 'all';
  const groupIds = target === 'groups' ? body.groupIds || [] : [];

  if (title.length < 3) fail('Title needs at least 3 characters.');
  if (!body.dueDate || Number.isNaN(new Date(body.dueDate).getTime())) fail('Pick a due date.');
  if (!/^https?:\/\/\S+\.\S+/.test(link)) fail('Enter a valid OneDrive link.');
  if (target === 'groups' && groupIds.length === 0) fail('Select at least one group.');
  if (groupIds.some((g) => !db.groups.some((x) => x.id === g && x.courseId === course.id))) {
    fail('One of the selected groups is not in this course.');
  }
  return {
    courseId: course.id,
    title,
    description: String(body.description || '').trim(),
    dueDate: new Date(body.dueDate).toISOString(),
    link,
    submissionType,
    target,
    groupIds,
  };
}

async function writeAssignment(id, data, professorId, isNew) {
  await transaction(async (c) => {
    if (isNew) {
      await c.query(
        `INSERT INTO assignments
           (id, course_id, title, description, due_date, link, submission_type, target, created_by)
         VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9)`,
        [id, data.courseId, data.title, data.description, data.dueDate, data.link,
         data.submissionType, data.target, professorId],
      );
    } else {
      const res = await c.query(
        `UPDATE assignments
         SET title=$2, description=$3, due_date=$4, link=$5, submission_type=$6, target=$7
         WHERE id = $1`,
        [id, data.title, data.description, data.dueDate, data.link, data.submissionType, data.target],
      );
      if (!res.rowCount) fail('Assignment not found.', 404);
      await c.query('DELETE FROM assignment_groups WHERE assignment_id = $1', [id]);
      // Changing the type would make old acknowledgments meaningless.
      await c.query(
        `DELETE FROM submissions WHERE assignment_id = $1
         AND ((user_id IS NOT NULL AND $2::text = 'group') OR (group_id IS NOT NULL AND $2::text = 'individual'))`,
        [id, data.submissionType],
      );
    }
    for (const groupId of data.groupIds) {
      await c.query(
        `INSERT INTO assignment_groups (assignment_id, group_id) VALUES ($1,$2)
         ON CONFLICT DO NOTHING`,
        [id, groupId],
      );
    }
  });
}

/** Loads an assignment and checks it belongs to one of the professor's courses. */
function ownAssignment(db, id, professorId) {
  const assignment = db.assignments.find((a) => a.id === id) || fail('Assignment not found.', 404);
  const course = ownCourse(db, assignment.courseId, professorId);
  return { assignment, course };
}

/**
 * Monitor one assignment. Optional ?status=submitted|pending|overdue filters
 * the rows. Group assignments return group rows and student rows; individual
 * assignments return student rows only.
 */
router.get(
  '/assignments/:id',
  wrap(async (req, res) => {
    const db = await loadDb();
    const { assignment, course } = ownAssignment(db, req.params.id, req.user.id);
    const isGroup = assignment.submissionType === 'group';
    const units = assignmentUnits(db, assignment);
    const stats = assignmentStats(db, assignment);

    const withStatus = (row) => ({ ...row, status: statusOfUnit(assignment, row.submission) });
    const wanted = ['submitted', 'pending', 'overdue'].includes(req.query.status)
      ? req.query.status
      : null;
    const keep = (row) => !wanted || row.status === wanted;

    // Status counts for the filter chips (over the unfiltered list).
    const all = units.map(withStatus);
    const counts = {
      all: all.length,
      submitted: all.filter((r) => r.status === 'submitted').length,
      pending: all.filter((r) => r.status === 'pending').length,
      overdue: all.filter((r) => r.status === 'overdue').length,
    };

    let groupRows = [];
    let studentRows;
    if (isGroup) {
      groupRows = all.map((r) => ({
        group: hydrateGroup(db, r.group),
        submission: r.submission,
        status: r.status,
      }));
      const targeted = new Set(units.map((u) => u.group.id));
      studentRows = course.studentIds
        .map((id) => userById(db, id))
        .filter(Boolean)
        .map((student) => {
          const group = groupOf(db, student.id, course.id);
          // With target = specific groups, skip students outside those groups.
          if (assignment.target === 'groups' && !(group && targeted.has(group.id))) return null;
          const submission = group
            ? withConfirmer(db, groupSubmission(db, assignment.id, group.id))
            : null;
          return withStatus({ student, groupName: group?.name || null, submission });
        })
        .filter(Boolean);
    } else {
      studentRows = all.map((r) => ({
        ...r,
        groupName: groupOf(db, r.student.id, course.id)?.name || null,
      }));
    }

    res.json({
      assignment,
      course: { id: course.id, code: course.code, name: course.name },
      stats,
      counts,
      groupRows: groupRows.filter(keep),
      studentRows: studentRows.filter(keep),
    });
  }),
);

router.post(
  '/assignments',
  wrap(async (req, res) => {
    const db = await loadDb();
    const data = cleanAssignment(db, req.body, req.user.id);
    const id = crypto.randomUUID();
    await writeAssignment(id, data, req.user.id, true);
    res.status(201).json({ id });
  }),
);

router.put(
  '/assignments/:id',
  wrap(async (req, res) => {
    const db = await loadDb();
    ownAssignment(db, req.params.id, req.user.id);
    const data = cleanAssignment(db, req.body, req.user.id);
    await writeAssignment(req.params.id, data, req.user.id, false);
    res.json({ ok: true });
  }),
);

router.delete(
  '/assignments/:id',
  wrap(async (req, res) => {
    ownAssignment(await loadDb(), req.params.id, req.user.id);
    await query('DELETE FROM assignments WHERE id = $1', [req.params.id]);
    res.json({ ok: true });
  }),
);

/* -------------------------------- dashboard ---------------------------- */

/** Professor dashboard: course cards plus analytics across all their courses. */
router.get(
  '/overview',
  wrap(async (req, res) => {
    const db = await loadDb();
    const mine = db.courses.filter((c) => c.professorId === req.user.id);
    const myIds = new Set(mine.map((c) => c.id));
    const myAssignments = db.assignments.filter((a) => myIds.has(a.courseId));

    const status = { done: 0, pending: 0, overdue: 0 };
    mine.forEach((c) => {
      const s = courseStats(db, c);
      status.done += s.done;
      status.pending += s.pending;
      status.overdue += s.overdue;
    });
    const slots = status.done + status.pending + status.overdue;

    const perAssignment = myAssignments.map((a) => {
      const stats = assignmentStats(db, a);
      const code = courseById(db, a.courseId).code;
      return {
        id: a.id,
        title: `${code} ${a.title}`,
        dueDate: a.dueDate,
        ...stats,
        percent: pct(stats.done, stats.total),
      };
    });

    const activity = db.submissions
      .filter((s) => myAssignments.some((a) => a.id === s.assignmentId))
      .sort((a, b) => new Date(b.confirmedAt) - new Date(a.confirmedAt))
      .slice(0, 6)
      .map((s) => ({
        id: s.id,
        label: s.groupId
          ? db.groups.find((g) => g.id === s.groupId)?.name || 'A group'
          : userById(db, s.userId)?.name || 'A student',
        by: userById(db, s.confirmedBy)?.name || 'Unknown',
        title: myAssignments.find((a) => a.id === s.assignmentId)?.title,
        at: s.confirmedAt,
      }));

    res.json({
      counts: {
        courses: mine.length,
        students: new Set(mine.flatMap((c) => c.studentIds)).size,
        groups: db.groups.filter((g) => myIds.has(g.courseId) && isActive(g)).length,
        assignments: myAssignments.length,
      },
      status,
      completion: pct(status.done, slots),
      courses: mine.map((c) => courseCard(db, c)),
      perAssignment,
      activity,
    });
  }),
);

export default router;
