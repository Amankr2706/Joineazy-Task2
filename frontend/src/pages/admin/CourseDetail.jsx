import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ClipboardList,
  ExternalLink,
  Gauge,
  Pencil,
  Plus,
  Trash2,
  Users,
  UsersRound,
} from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAsync } from '../../lib/hooks.js';
import { fmtDate, isOverdue, pct, typeLabel } from '../../lib/format.js';
import { useToast } from '../../context/ToastContext.jsx';
import AssignmentFormModal from '../../components/AssignmentFormModal.jsx';
import CourseFormModal from '../../components/CourseFormModal.jsx';
import {
  Avatar,
  AvatarStack,
  Badge,
  ConfirmDialog,
  EmptyState,
  ErrorNote,
  Loading,
  ProgressBar,
  StatCard,
} from '../../components/ui.jsx';

const TABS = [
  { value: 'assignments', label: 'Assignments' },
  { value: 'groups',      label: 'Groups' },
  { value: 'students',    label: 'Students' },
];

export default function CourseDetail() {
  const { courseId } = useParams();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(
    () => api.adminCourse(courseId),
    [courseId],
  );
  const [tab, setTab] = useState('assignments');
  const [formOpen, setFormOpen] = useState(false);
  const [editing, setEditing] = useState(null);
  const [editingCourse, setEditingCourse] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [busy, setBusy] = useState(false);

  if (loading && !data) return <Loading />;
  if (error) {
    return (
      <>
        <ErrorNote message={error} />
        <Link to="/admin" className="btn-soft mt-4">
          Back to dashboard
        </Link>
      </>
    );
  }

  const { course, students, groups, assignments } = data;

  const openNew = () => {
    setEditing(null);
    setFormOpen(true);
  };
  const openEdit = (assignment) => {
    setEditing(assignment);
    setFormOpen(true);
  };

  const handleDelete = async () => {
    setBusy(true);
    try {
      await api.deleteAssignment(deleting.id);
      toast('Assignment deleted');
      setDeleting(null);
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
    setBusy(false);
  };

  return (
    <>
      <Link
        to="/admin"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold
                   text-brand-700"
      >
        <ArrowLeft size={15} /> Dashboard
      </Link>

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <Badge tone="brand">{course.code}</Badge>
          <h1 className="mt-2 text-3xl font-bold sm:text-4xl">{course.name}</h1>
          {course.description && (
            <p className="mt-2 text-ink/60">{course.description}</p>
          )}
        </div>
        <div className="flex gap-2">
          <button className="btn-soft" onClick={() => setEditingCourse(true)}>
            <Pencil size={15} /> Edit course
          </button>
          <button className="btn-primary" onClick={openNew}>
            <Plus size={16} /> New assignment
          </button>
        </div>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Students" value={course.studentCount} icon={Users} hint="Enrolled" />
        <StatCard label="Groups" value={course.groupCount} icon={UsersRound} hint="Formed by students" />
        <StatCard label="Assignments" value={course.assignmentCount} icon={ClipboardList} hint="Posted" />
        <StatCard
          label="Completion"
          value={`${course.stats.completion}%`}
          icon={Gauge}
          tone="success"
          hint={`${course.stats.pending} pending, ${course.stats.overdue} overdue`}
        />
      </div>

      <div className="mb-6 mt-8 flex gap-1 rounded-lg bg-ink/5 p-1 sm:w-fit">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setTab(t.value)}
            className={`flex-1 rounded-md px-5 py-1.5 text-sm font-semibold
                        transition sm:flex-none ${
                          tab === t.value
                            ? 'bg-surface shadow-card'
                            : 'text-ink/55 hover:text-ink'
                        }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* ------------------------------ assignments ------------------------- */}
      {tab === 'assignments' &&
        (assignments.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No assignments yet"
            text="Create the first assignment and enrolled students see it instantly."
            action={
              <button className="btn-primary" onClick={openNew}>
                <Plus size={16} /> New assignment
              </button>
            }
          />
        ) : (
          <div className="space-y-4">
            {assignments.map((a) => {
              const percent = pct(a.stats.done, a.stats.total);
              const overdue = isOverdue(a.dueDate);
              return (
                <article key={a.id} className="card p-5">
                  <div className="flex flex-wrap items-start justify-between gap-4">
                    <div className="min-w-0 flex-1">
                      <div className="mb-1.5 flex flex-wrap items-center gap-2">
                        <Badge tone={overdue ? 'danger' : 'brand'}>
                          {overdue ? 'Past due' : 'Open'}
                        </Badge>
                        <Badge>{typeLabel(a.submissionType)}</Badge>
                        {a.submissionType === 'group' && (
                          <Badge>
                            {a.target === 'all'
                              ? 'All groups'
                              : `${a.groupIds.length} groups`}
                          </Badge>
                        )}
                      </div>
                      <Link
                        to={`/admin/assignments/${a.id}`}
                        className="text-lg font-bold hover:text-brand-700"
                      >
                        {a.title}
                      </Link>
                      <p className="mt-1 text-sm text-ink/55">
                        Due {fmtDate(a.dueDate)}
                      </p>
                    </div>

                    <div className="flex items-center gap-1">
                      <a
                        href={a.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="rounded-lg p-2 text-ink/50 hover:bg-ink/5"
                        aria-label="Open OneDrive link"
                      >
                        <ExternalLink size={17} />
                      </a>
                      <button
                        onClick={() => openEdit(a)}
                        className="rounded-lg p-2 text-ink/50 hover:bg-ink/5"
                        aria-label="Edit assignment"
                      >
                        <Pencil size={17} />
                      </button>
                      <button
                        onClick={() => setDeleting(a)}
                        className="rounded-lg p-2 text-ink/50 hover:bg-rose-50
                                   hover:text-rose-700"
                        aria-label="Delete assignment"
                      >
                        <Trash2 size={17} />
                      </button>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center gap-4">
                    <div className="flex-1">
                      <ProgressBar value={percent} />
                    </div>
                    <span className="w-32 text-right text-sm text-ink/60">
                      {a.stats.done}/{a.stats.total} {a.stats.unit}
                    </span>
                    <Link
                      to={`/admin/assignments/${a.id}`}
                      className="btn-soft px-3 py-1.5"
                    >
                      View status
                    </Link>
                  </div>
                </article>
              );
            })}
          </div>
        ))}

      {/* --------------------------------- groups ---------------------------- */}
      {tab === 'groups' &&
        (groups.length === 0 ? (
          <EmptyState
            icon={UsersRound}
            title="No groups yet"
            text="Students create groups from their course page."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {groups.map((g) => (
              <article key={g.id} className="card p-5">
                <h3 className="text-lg font-bold">{g.name}</h3>
                <p className="mt-0.5 text-sm text-ink/55">
                  Leader:{' '}
                  {g.members.find((m) => m.isLeader)?.name || 'None'}
                </p>
                <div className="mt-4">
                  <AvatarStack names={g.members.map((m) => m.name)} />
                </div>
                <div className="mt-5 flex justify-between text-xs">
                  <span className="text-ink/55">
                    {g.progress.done}/{g.progress.total} group assignments
                  </span>
                  <span className="font-semibold">
                    {pct(g.progress.done, g.progress.total)}%
                  </span>
                </div>
                <div className="mt-1.5">
                  <ProgressBar value={pct(g.progress.done, g.progress.total)} />
                </div>
              </article>
            ))}
          </div>
        ))}

      {/* ------------------------------- students ---------------------------- */}
      {tab === 'students' && (
        <div className="card overflow-x-auto">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-ink/10 text-ink/55">
              <tr>
                <th className="px-5 py-3 font-semibold">Student</th>
                <th className="px-5 py-3 font-semibold">Email</th>
                <th className="px-5 py-3 font-semibold">Group</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {students.map((s) => (
                <tr key={s.id}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={s.name} size="sm" />
                      <div>
                        <p className="font-semibold">{s.name}</p>
                        <p className="text-xs text-ink/50">{s.studentId}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-5 py-3.5 text-ink/65">{s.email}</td>
                  <td className="px-5 py-3.5 text-ink/65">
                    {s.groupName || 'No group'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {students.length === 0 && (
            <div className="p-6">
              <EmptyState
                title="No students yet"
                text="Students enroll from their dashboard."
              />
            </div>
          )}
        </div>
      )}

      <AssignmentFormModal
        open={formOpen}
        courseId={course.id}
        assignment={editing}
        groups={groups}
        onClose={() => setFormOpen(false)}
        onSaved={() => {
          setFormOpen(false);
          reload();
        }}
      />

      <CourseFormModal
        open={editingCourse}
        course={course}
        onClose={() => setEditingCourse(false)}
        onSaved={() => {
          setEditingCourse(false);
          reload();
        }}
      />

      <ConfirmDialog
        open={Boolean(deleting)}
        title="Delete this assignment?"
        message={`"${deleting?.title}" and all of its acknowledgments will be removed.`}
        confirmLabel="Delete"
        busy={busy}
        onConfirm={handleDelete}
        onClose={() => setDeleting(null)}
      />
    </>
  );
}
