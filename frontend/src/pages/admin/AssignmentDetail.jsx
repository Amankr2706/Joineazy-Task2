import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, ExternalLink, Pencil, Search } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAsync } from '../../lib/hooks.js';
import { fmtDate, fmtDateTime, isOverdue, pct, typeLabel } from '../../lib/format.js';
import AssignmentFormModal from '../../components/AssignmentFormModal.jsx';
import {
  Avatar,
  AvatarStack,
  Badge,
  EmptyState,
  ErrorNote,
  Loading,
  ProgressBar,
} from '../../components/ui.jsx';

const FILTERS = [
  { value: 'all',       label: 'All' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'pending',   label: 'Pending' },
  { value: 'overdue',   label: 'Overdue' },
];

function StatusBadge({ status }) {
  if (status === 'submitted') return <Badge tone="success">Submitted</Badge>;
  if (status === 'overdue') return <Badge tone="danger">Overdue</Badge>;
  return <Badge tone="warning">Pending</Badge>;
}

export default function AssignmentDetail() {
  const { id } = useParams();
  const [status, setStatus] = useState('all');
  // The server filters the rows by status (?status=...).
  const { data, loading, error, reload } = useAsync(
    () => api.adminAssignment(id, status),
    [id, status],
  );
  const courseId = data?.course.id;
  const courseData = useAsync(
    () => (courseId ? api.adminCourse(courseId) : Promise.resolve(null)),
    [courseId],
  );
  const [tab, setTab] = useState('groups');
  const [query, setQuery] = useState('');
  const [editing, setEditing] = useState(false);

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

  const { assignment, course, stats, counts, groupRows, studentRows } = data;
  const isGroup = assignment.submissionType === 'group';
  const view = isGroup ? tab : 'students';
  const overdue = isOverdue(assignment.dueDate);
  const q = query.trim().toLowerCase();

  const groups = groupRows.filter(
    ({ group }) => !q || group.name.toLowerCase().includes(q),
  );
  const students = studentRows.filter(
    ({ student, groupName }) =>
      !q ||
      student.name.toLowerCase().includes(q) ||
      (groupName || '').toLowerCase().includes(q),
  );

  const tabs = [
    { value: 'groups',   label: 'Group-wise' },
    { value: 'students', label: 'Student-wise' },
  ];

  return (
    <>
      <Link
        to={`/admin/courses/${course.id}`}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold
                   text-brand-700"
      >
        <ArrowLeft size={15} /> {course.code} {course.name}
      </Link>

      <div className="mb-8 flex flex-wrap items-start justify-between gap-4">
        <div className="max-w-2xl">
          <div className="mb-2 flex flex-wrap gap-2">
            <Badge tone={overdue ? 'danger' : 'brand'}>
              {overdue ? 'Past due' : 'Open'}
            </Badge>
            <Badge>{typeLabel(assignment.submissionType)}</Badge>
            <Badge>Due {fmtDate(assignment.dueDate)}</Badge>
          </div>
          <h1 className="text-3xl font-bold sm:text-4xl">{assignment.title}</h1>
          <p className="mt-2 text-ink/60">{assignment.description}</p>
        </div>
        <div className="flex gap-2">
          <a
            href={assignment.link}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-soft"
          >
            <ExternalLink size={15} /> OneDrive
          </a>
          <button className="btn-primary" onClick={() => setEditing(true)}>
            <Pencil size={15} /> Edit
          </button>
        </div>
      </div>

      <div className="card mb-6 p-5">
        <div className="mb-2 flex justify-between text-sm">
          <span className="font-semibold">
            {isGroup ? 'Group completion' : 'Student completion'}
          </span>
          <span className="text-ink/60">
            {stats.done} of {stats.total} {stats.unit} acknowledged
          </span>
        </div>
        <ProgressBar value={pct(stats.done, stats.total)} height="h-3" />
      </div>

      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setStatus(f.value)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold
                          transition ${
                            status === f.value
                              ? 'bg-ink text-white'
                              : 'bg-surface text-ink/70 ring-1 ring-ink/10 ' +
                                'hover:bg-ink/5'
                          }`}
            >
              {f.label}
              <span className="ml-1.5 opacity-60">{counts[f.value]}</span>
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {isGroup && (
            <div className="flex gap-1 rounded-lg bg-ink/5 p-1">
              {tabs.map((t) => (
                <button
                  key={t.value}
                  onClick={() => setTab(t.value)}
                  className={`rounded-md px-4 py-1.5 text-sm font-semibold
                              transition ${
                                view === t.value
                                  ? 'bg-surface shadow-card'
                                  : 'text-ink/55 hover:text-ink'
                              }`}
                >
                  {t.label}
                </button>
              ))}
            </div>
          )}
          <div className="relative w-full sm:w-56">
            <Search
              size={16}
              className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40"
            />
            <input
              className="input pl-9"
              placeholder={view === 'groups' ? 'Search groups' : 'Search students'}
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
        </div>
      </div>

      <div className="card overflow-x-auto">
        {view === 'groups' ? (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-ink/10 text-ink/55">
              <tr>
                <th className="px-5 py-3 font-semibold">Group</th>
                <th className="px-5 py-3 font-semibold">Members</th>
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Acknowledged by leader</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {groups.map(({ group, submission, status: s }) => (
                <tr key={group.id}>
                  <td className="px-5 py-4 font-semibold">{group.name}</td>
                  <td className="px-5 py-4">
                    <AvatarStack names={group.members.map((m) => m.name)} />
                  </td>
                  <td className="px-5 py-4">
                    <StatusBadge status={s} />
                  </td>
                  <td className="px-5 py-4 text-ink/65">
                    {submission
                      ? `${submission.confirmedByName}, ${fmtDateTime(
                          submission.confirmedAt,
                        )}`
                      : 'Not yet'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <table className="w-full min-w-[640px] text-left text-sm">
            <thead className="border-b border-ink/10 text-ink/55">
              <tr>
                <th className="px-5 py-3 font-semibold">Student</th>
                {isGroup && <th className="px-5 py-3 font-semibold">Group</th>}
                <th className="px-5 py-3 font-semibold">Status</th>
                <th className="px-5 py-3 font-semibold">Acknowledged by</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-ink/10">
              {students.map(({ student, groupName, submission, status: s }) => (
                <tr key={student.id}>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center gap-3">
                      <Avatar name={student.name} size="sm" />
                      <div>
                        <p className="font-semibold">{student.name}</p>
                        <p className="text-xs text-ink/50">{student.studentId}</p>
                      </div>
                    </div>
                  </td>
                  {isGroup && (
                    <td className="px-5 py-3.5 text-ink/65">
                      {groupName || 'No group'}
                    </td>
                  )}
                  <td className="px-5 py-3.5">
                    <StatusBadge status={s} />
                  </td>
                  <td className="px-5 py-3.5 text-ink/65">
                    {submission
                      ? `${submission.confirmedByName}, ${fmtDateTime(
                          submission.confirmedAt,
                        )}`
                      : 'Not yet'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {((view === 'groups' && groups.length === 0) ||
          (view === 'students' && students.length === 0)) && (
          <div className="p-6">
            <EmptyState
              title="Nothing to show"
              text="No rows match this filter or search."
            />
          </div>
        )}
      </div>

      <AssignmentFormModal
        open={editing}
        courseId={course.id}
        assignment={assignment}
        groups={courseData.data ? courseData.data.groups : []}
        onClose={() => setEditing(false)}
        onSaved={() => {
          setEditing(false);
          reload();
        }}
      />
    </>
  );
}
