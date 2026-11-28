import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Clock,
  Compass,
} from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAsync } from '../../lib/hooks.js';
import { useAuth } from '../../context/AuthContext.jsx';
import { useToast } from '../../context/ToastContext.jsx';
import { fmtDate, greeting, isOverdue, timeLeft } from '../../lib/format.js';
import CourseCard from '../../components/CourseCard.jsx';
import {
  EmptyState,
  ErrorNote,
  Loading,
  PageHeader,
  StatCard,
} from '../../components/ui.jsx';

export default function Dashboard() {
  const { user } = useAuth();
  const toast = useToast();
  const { data, loading, error, reload } = useAsync(
    () => Promise.all([api.studentCourses(), api.studentAssignments()]),
    [],
  );
  const [enrollingId, setEnrollingId] = useState(null);

  if (loading) return <Loading />;
  if (error) return <ErrorNote message={error} />;

  const [{ enrolled, available }, assignments] = data;
  const open = assignments.filter((a) => !a.submission);
  const overdue = open.filter((a) => isOverdue(a.dueDate));
  const upcoming = open.filter((a) => !isOverdue(a.dueDate)).slice(0, 4);
  const done = assignments.length - open.length;

  const enroll = async (course) => {
    setEnrollingId(course.id);
    try {
      await api.enroll(course.id);
      toast(`Enrolled in ${course.code}`);
      reload();
    } catch (err) {
      toast(err.message, 'error');
    }
    setEnrollingId(null);
  };

  return (
    <>
      <PageHeader
        title={`${greeting()}, ${user.name.split(' ')[0]}`}
        subtitle="Pick a course to see its assignments and your group."
      />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Courses"
          value={enrolled.length}
          icon={BookOpen}
          hint="You are enrolled in"
        />
        <StatCard
          label="Submitted"
          value={done}
          icon={CheckCircle2}
          tone="success"
          hint="Acknowledged"
        />
        <StatCard
          label="Still open"
          value={open.length - overdue.length}
          icon={Clock}
          tone="warning"
          hint="Not yet due"
        />
        <StatCard
          label="Overdue"
          value={overdue.length}
          icon={AlertTriangle}
          tone="danger"
          hint="Needs attention"
        />
      </div>

      <h2 className="mb-4 mt-10 text-2xl font-bold">My courses</h2>
      {enrolled.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title="You are not enrolled in any course"
          text="Enroll in a course below to see its assignments."
        />
      ) : (
        <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {enrolled.map((c) => (
            <CourseCard key={c.id} course={c} />
          ))}
        </div>
      )}

      {upcoming.length > 0 && (
        <section className="card mt-10 p-6">
          <div className="mb-5 flex items-center justify-between">
            <h2 className="text-xl font-bold">Coming up</h2>
            <Link
              to="/assignments"
              className="text-sm font-semibold text-brand-700"
            >
              View all assignments
            </Link>
          </div>
          <ul className="divide-y divide-ink/10">
            {upcoming.map((a) => (
              <li key={a.id}>
                <Link
                  to={`/assignments/${a.id}`}
                  className="flex flex-wrap items-center justify-between gap-3
                             py-3.5 first:pt-0 last:pb-0 hover:text-brand-700"
                >
                  <div className="min-w-0">
                    <p className="truncate font-semibold">{a.title}</p>
                    <p className="text-sm text-ink/55">
                      {a.courseCode} &middot; Due {fmtDate(a.dueDate)},{' '}
                      {timeLeft(a.dueDate)}
                    </p>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {available.length > 0 && (
        <>
          <h2 className="mb-4 mt-10 flex items-center gap-2 text-2xl font-bold">
            <Compass size={22} className="text-brand-600" /> Available courses
          </h2>
          <div className="grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
            {available.map((c) => (
              <CourseCard
                key={c.id}
                course={c}
                onEnroll={enroll}
                enrolling={enrollingId === c.id}
              />
            ))}
          </div>
        </>
      )}
    </>
  );
}
