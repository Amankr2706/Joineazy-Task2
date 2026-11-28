import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  Gauge,
  Plus,
  Users,
} from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAsync } from '../../lib/hooks.js';
import { fmtDateTime, pct } from '../../lib/format.js';
import { ColumnChart, Donut } from '../../components/charts.jsx';
import CourseFormModal from '../../components/CourseFormModal.jsx';
import {
  Badge,
  EmptyState,
  ErrorNote,
  Loading,
  PageHeader,
  ProgressBar,
  StatCard,
} from '../../components/ui.jsx';

const LEGEND = [
  { key: 'done',    label: 'Submitted', color: '#34a853' },
  { key: 'pending', label: 'Pending',   color: '#fbbc04' },
  { key: 'overdue', label: 'Overdue',   color: '#ea4335' },
];

/** Professor course card: student count and submission status at a glance. */
function CourseCard({ course }) {
  const { stats } = course;
  const total = stats.done + stats.pending + stats.overdue;
  return (
    <Link
      to={`/admin/courses/${course.id}`}
      className="card group flex flex-col p-5 transition
                 hover:-translate-y-0.5 hover:shadow-lift"
    >
      <div className="mb-3 flex items-center justify-between">
        <Badge tone="brand">{course.code}</Badge>
        <span className="flex items-center gap-1 text-xs text-ink/55">
          <Users size={13} /> {course.studentCount} students
        </span>
      </div>
      <h3 className="text-lg font-bold leading-snug">{course.name}</h3>
      <p className="mt-1 line-clamp-2 text-sm text-ink/60">
        {course.description || 'No description yet.'}
      </p>

      <div className="mt-5 flex-1" />

      <div className="mb-1.5 flex justify-between text-xs">
        <span className="text-ink/55">
          {course.assignmentCount} assignments &middot; {course.groupCount}{' '}
          groups
        </span>
        <span className="font-semibold">{stats.completion}%</span>
      </div>
      <ProgressBar value={stats.completion} />

      {/* stacked status bar: submitted / pending / overdue */}
      <div className="mt-3 flex h-1.5 overflow-hidden rounded-full bg-ink/10">
        {LEGEND.map((l) => (
          <div
            key={l.key}
            style={{
              width: `${pct(stats[l.key], total)}%`,
              background: l.color,
            }}
          />
        ))}
      </div>
      <p className="mt-2 text-xs text-ink/55">
        {stats.done} submitted &middot; {stats.pending} pending &middot;{' '}
        {stats.overdue} overdue
      </p>
    </Link>
  );
}

export default function Overview() {
  const { data, loading, error, reload } = useAsync(
    () => api.adminOverview(),
    [],
  );
  const [creating, setCreating] = useState(false);

  if (loading) return <Loading />;
  if (error) return <ErrorNote message={error} />;

  const { counts, status, completion, courses, perAssignment, activity } = data;

  return (
    <>
      <PageHeader
        title="Professor dashboard"
        subtitle="Your courses and how every student is progressing."
        actions={
          <button className="btn-primary" onClick={() => setCreating(true)}>
            <Plus size={16} /> New course
          </button>
        }
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Courses"
          value={counts.courses}
          icon={BookOpen}
          hint="You teach"
        />
        <StatCard
          label="Students"
          value={counts.students}
          icon={Users}
          hint="Enrolled across courses"
        />
        <StatCard
          label="Assignments"
          value={counts.assignments}
          icon={ClipboardList}
          hint="Posted so far"
        />
        <StatCard
          label="Completion"
          value={`${completion}%`}
          icon={Gauge}
          tone="success"
          hint="Of all submissions"
        />
      </div>

      <h2 className="mb-4 mt-10 text-2xl font-bold">Your courses</h2>
      {courses.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="No courses yet"
          text="Create your first course, then post assignments for students."
          action={
            <button className="btn-primary" onClick={() => setCreating(true)}>
              <Plus size={16} /> New course
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {courses.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
      )}

      <div className="mt-10 grid gap-6 lg:grid-cols-[1fr_1.5fr]">
        <section className="card p-6">
          <h2 className="text-lg font-bold">Submission status</h2>
          <div className="mt-6 flex flex-col items-center gap-6">
            <Donut
              centerValue={`${completion}%`}
              centerLabel="submitted"
              segments={LEGEND.map((l) => ({
                label: l.label,
                color: l.color,
                value: status[l.key],
              }))}
            />
            <ul className="w-full space-y-2.5 text-sm">
              {LEGEND.map((l) => (
                <li key={l.key} className="flex items-center gap-2.5">
                  <span
                    className="h-3 w-3 rounded-sm"
                    style={{ background: l.color }}
                  />
                  {l.label}
                  <span className="ml-auto font-semibold">
                    {status[l.key]}
                  </span>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="card p-6">
          <h2 className="text-lg font-bold">Completion by assignment</h2>
          <p className="text-sm text-ink/55">
            Share of students or groups that acknowledged.
          </p>
          {perAssignment.length > 0 ? (
            <ColumnChart data={perAssignment} />
          ) : (
            <p className="py-16 text-center text-sm text-ink/55">
              Post an assignment to see analytics.
            </p>
          )}
        </section>
      </div>

      <section className="card mt-6 p-6">
        <h2 className="mb-5 text-lg font-bold">Latest acknowledgments</h2>
        {activity.length === 0 ? (
          <p className="text-sm text-ink/55">Nothing acknowledged yet.</p>
        ) : (
          <ul className="grid gap-4 md:grid-cols-2">
            {activity.map((item) => (
              <li key={item.id} className="flex gap-3">
                <CheckCircle2
                  size={18}
                  className="mt-0.5 shrink-0 text-emerald-600"
                />
                <div className="text-sm">
                  <p>
                    <strong>{item.label}</strong> submitted{' '}
                    <span className="text-ink/70">{item.title}</span>
                  </p>
                  <p className="text-xs text-ink/50">
                    Acknowledged by {item.by}, {fmtDateTime(item.at)}
                  </p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>

      <CourseFormModal
        open={creating}
        onClose={() => setCreating(false)}
        onSaved={() => {
          setCreating(false);
          reload();
        }}
      />
    </>
  );
}
