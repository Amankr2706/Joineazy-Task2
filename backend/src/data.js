import { query } from './db.js';

export const MAX_GROUP_SIZE = 5;

const iso = (d) => (d ? new Date(d).toISOString() : null);

export async function loadDb() {
  const [users, courses, enrolls, groups, members, invites, assignments, links, subs] =
    await query(`
      SELECT id, name, email, student_id AS "studentId", role FROM users ORDER BY created_at, id;
      SELECT id, code, name, description, professor_id, created_at FROM courses ORDER BY created_at, id;
      SELECT course_id, user_id FROM enrollments ORDER BY enrolled_at, user_id;
      SELECT id, course_id, name, leader_id, created_at FROM groups ORDER BY created_at, id;
      SELECT group_id, user_id, status FROM group_members ORDER BY joined_at, user_id;
      SELECT group_id, email, invited_at FROM group_invites ORDER BY invited_at;
      SELECT id, course_id, title, description, due_date, link, submission_type, target, created_at
        FROM assignments ORDER BY created_at, id;
      SELECT assignment_id, group_id FROM assignment_groups;
      SELECT id, assignment_id, user_id, group_id, confirmed_by, confirmed_at FROM submissions;
    `);

  return {
    users: users.rows,
    courses: courses.rows.map((c) => ({
      id: c.id,
      code: c.code,
      name: c.name,
      description: c.description,
      professorId: c.professor_id,
      createdAt: iso(c.created_at),
      studentIds: enrolls.rows.filter((e) => e.course_id === c.id).map((e) => e.user_id),
    })),
    groups: groups.rows.map((g) => ({
      id: g.id,
      courseId: g.course_id,
      name: g.name,
      leaderId: g.leader_id,
      createdAt: iso(g.created_at),
      memberIds: members.rows
        .filter((m) => m.group_id === g.id && m.status === 'active')
        .map((m) => m.user_id),
      formerMemberIds: members.rows
        .filter((m) => m.group_id === g.id && m.status === 'former')
        .map((m) => m.user_id),
      invites: invites.rows
        .filter((i) => i.group_id === g.id)
        .map((i) => ({ email: i.email, invitedAt: iso(i.invited_at) })),
    })),
    assignments: assignments.rows.map((a) => ({
      id: a.id,
      courseId: a.course_id,
      title: a.title,
      description: a.description,
      dueDate: iso(a.due_date),
      link: a.link,
      submissionType: a.submission_type,
      target: a.target,
      createdAt: iso(a.created_at),
      groupIds: links.rows.filter((l) => l.assignment_id === a.id).map((l) => l.group_id),
    })),
    submissions: subs.rows.map((s) => ({
      id: s.id,
      assignmentId: s.assignment_id,
      userId: s.user_id,
      groupId: s.group_id,
      confirmedBy: s.confirmed_by,
      confirmedAt: iso(s.confirmed_at),
    })),
  };
}

/* ------------------------------ lookups ------------------------------- */

export const userById = (db, id) => db.users.find((u) => u.id === id);
export const courseById = (db, id) => db.courses.find((c) => c.id === id);
export const isEnrolled = (course, userId) => course.studentIds.includes(userId);
export const isActive = (group) => group.memberIds.length > 0;

/** The group a student is currently in, inside one course. */
export const groupOf = (db, userId, courseId) =>
  db.groups.find((g) => g.courseId === courseId && g.memberIds.includes(userId));

export const courseAssignments = (db, courseId) =>
  db.assignments.filter((a) => a.courseId === courseId);

export const targetsGroup = (assignment, groupId) =>
  assignment.submissionType === 'group' &&
  (assignment.target === 'all' || assignment.groupIds.includes(groupId));

export const ungroupedStudents = (db, course) =>
  course.studentIds
    .map((id) => userById(db, id))
    .filter((u) => u && !groupOf(db, u.id, course.id));

/* ---------------------------- submissions ----------------------------- */

export const individualSubmission = (db, assignmentId, userId) =>
  db.submissions.find((s) => s.assignmentId === assignmentId && s.userId === userId) || null;

export const groupSubmission = (db, assignmentId, groupId) =>
  db.submissions.find((s) => s.assignmentId === assignmentId && s.groupId === groupId) || null;

export function withConfirmer(db, submission) {
  if (!submission) return null;
  const who = userById(db, submission.confirmedBy);
  return { ...submission, confirmedByName: who ? who.name : 'Unknown' };
}

/** Does this assignment apply to this student at all? */
export function appliesTo(db, assignment, userId) {
  if (assignment.submissionType === 'individual' || assignment.target === 'all') return true;
  const group = groupOf(db, userId, assignment.courseId);
  return Boolean(group && assignment.groupIds.includes(group.id));
}

/** The student's own submission (individual) or their group's (group). */
export function submissionFor(db, assignment, userId) {
  if (assignment.submissionType === 'individual') {
    return individualSubmission(db, assignment.id, userId);
  }
  const group = groupOf(db, userId, assignment.courseId);
  return group ? groupSubmission(db, assignment.id, group.id) : null;
}

/**
 * Everything the student UI needs for one assignment: the submission status,
 * their group, and whether this student is allowed to acknowledge it.
 * For group assignments only the group leader may acknowledge.
 */
export function studentAssignment(db, assignment, user) {
  const course = courseById(db, assignment.courseId);
  const group = groupOf(db, user.id, assignment.courseId);
  const submission = withConfirmer(db, submissionFor(db, assignment, user.id));
  const isGroup = assignment.submissionType === 'group';
  const isLeader = Boolean(group && group.leaderId === user.id);

  let canAcknowledge = !submission;
  let blockedReason = null;
  if (!submission && isGroup) {
    if (!group) {
      canAcknowledge = false;
      blockedReason = 'Create or join a group in this course first.';
    } else if (!isLeader) {
      canAcknowledge = false;
      blockedReason = 'Only your group leader can acknowledge this submission.';
    }
  }

  return {
    ...assignment,
    courseCode: course.code,
    courseName: course.name,
    submission,
    canAcknowledge,
    blockedReason,
    isLeader,
    group: isGroup && group ? hydrateGroup(db, group) : null,
  };
}

/* ---------------------------- progress / stats ------------------------ */

export function groupProgress(db, group) {
  const list = db.assignments.filter(
    (a) => a.courseId === group.courseId && targetsGroup(a, group.id),
  );
  const done = list.filter((a) => groupSubmission(db, a.id, group.id)).length;
  return { done, total: list.length };
}

export function hydrateGroup(db, group) {
  const members = group.memberIds
    .map((id) => userById(db, id))
    .filter(Boolean)
    .map((u) => ({ ...u, isLeader: u.id === group.leaderId }))
    .sort((a, b) => Number(b.isLeader) - Number(a.isLeader));
  return { ...group, members, progress: groupProgress(db, group) };
}

/** One student's progress inside a course. */
export function studentCourseProgress(db, course, userId) {
  const list = courseAssignments(db, course.id).filter((a) => appliesTo(db, a, userId));
  const done = list.filter((a) => submissionFor(db, a, userId)).length;
  return { done, total: list.length };
}

/**
 * The "units" an assignment is tracked over:
 * every enrolled student (individual) or every targeted group (group).
 */
export function assignmentUnits(db, assignment) {
  const course = courseById(db, assignment.courseId);
  if (assignment.submissionType === 'individual') {
    return course.studentIds
      .map((id) => userById(db, id))
      .filter(Boolean)
      .map((student) => ({
        student,
        submission: withConfirmer(db, individualSubmission(db, assignment.id, student.id)),
      }));
  }
  return db.groups
    .filter((g) => g.courseId === course.id && isActive(g) && targetsGroup(assignment, g.id))
    .map((group) => ({
      group,
      submission: withConfirmer(db, groupSubmission(db, assignment.id, group.id)),
    }));
}

export function assignmentStats(db, assignment) {
  const units = assignmentUnits(db, assignment);
  return {
    total: units.length,
    done: units.filter((u) => u.submission).length,
    unit: assignment.submissionType === 'group' ? 'groups' : 'students',
  };
}

export const statusOfUnit = (assignment, submission) =>
  submission
    ? 'submitted'
    : new Date(assignment.dueDate) < Date.now()
      ? 'overdue'
      : 'pending';

/** Submitted / pending / overdue counts across all assignments of a course. */
export function courseStats(db, course) {
  const status = { done: 0, pending: 0, overdue: 0 };
  courseAssignments(db, course.id).forEach((a) => {
    const { total, done } = assignmentStats(db, a);
    status.done += done;
    if (new Date(a.dueDate) < Date.now()) status.overdue += total - done;
    else status.pending += total - done;
  });
  const slots = status.done + status.pending + status.overdue;
  return { ...status, completion: slots ? Math.round((status.done / slots) * 100) : 0 };
}
