import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ArrowLeft, ClipboardList, UserRound } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAsync } from '../../lib/hooks.js';
import { pct } from '../../lib/format.js';
import AssignmentCard from '../../components/AssignmentCard.jsx';
import GroupPanel from '../../components/GroupPanel.jsx';
import {
  Badge,
  EmptyState,
  ErrorNote,
  Loading,
  ProgressBar,
} from '../../components/ui.jsx';

const TABS = [
  { value: 'assignments', label: 'Assignments' },
  { value: 'group',       label: 'My group' },
];

export default function CoursePage() {
  const { courseId } = useParams();
  const [params, setParams] = useSearchParams();
  const tab = params.get('tab') === 'group' ? 'group' : 'assignments';
  const { data, loading, error, reload } = useAsync(
    () => api.studentCourse(courseId),
    [courseId],
  );

  if (loading) return <Loading />;
  if (error) {
    return (
      <>
        <ErrorNote message={error} />
        <Link to="/dashboard" className="btn-soft mt-4">
          Back to my courses
        </Link>
      </>
    );
  }

  const { course, group, previousGroups, assignments } = data;
  const percent = pct(course.progress.done, course.progress.total);

  return (
    <>
      <Link
        to="/dashboard"
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold
                   text-brand-700"
      >
        <ArrowLeft size={15} /> My courses
      </Link>

      <div className="mb-6 max-w-3xl">
        <div className="mb-2 flex flex-wrap items-center gap-2">
          <Badge tone="brand">{course.code}</Badge>
          <span className="flex items-center gap-1.5 text-sm text-ink/55">
            <UserRound size={14} /> {course.professorName}
          </span>
        </div>
        <h1 className="text-3xl font-bold sm:text-4xl">{course.name}</h1>
        {course.description && (
          <p className="mt-2 text-ink/60">{course.description}</p>
        )}
      </div>

      <div className="card mb-6 p-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold">Your progress in this course</span>
          <span className="text-ink/60">
            {course.progress.done} of {course.progress.total} submitted
          </span>
        </div>
        <ProgressBar value={percent} height="h-3" />
      </div>

      <div className="mb-6 flex gap-1 rounded-lg bg-ink/5 p-1 sm:w-fit">
        {TABS.map((t) => (
          <button
            key={t.value}
            onClick={() => setParams(t.value === 'group' ? { tab: 'group' } : {})}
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

      {tab === 'assignments' ? (
        assignments.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="No assignments yet"
            text="Your professor has not posted any work for this course."
          />
        ) : (
          <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
            {assignments.map((a) => (
              <AssignmentCard key={a.id} assignment={a} />
            ))}
          </div>
        )
      ) : (
        <GroupPanel
          courseId={course.id}
          group={group}
          previousGroups={previousGroups}
          assignments={assignments}
          onChanged={reload}
        />
      )}
    </>
  );
}
