import { Link } from 'react-router-dom';
import { ArrowRight, ClipboardList, UserRound, Users } from 'lucide-react';
import { pct } from '../lib/format.js';
import { Badge, ProgressBar } from './ui.jsx';

export default function CourseCard({ course, onEnroll, enrolling }) {
  const percent = pct(course.progress.done, course.progress.total);
  const enrolled = !onEnroll;

  const body = (
    <>
      <div className="mb-3 flex items-center justify-between gap-2">
        <Badge tone="brand">{course.code}</Badge>
        {enrolled && course.groupName && (
          <span className="flex items-center gap-1 text-xs text-ink/55">
            <Users size={13} /> {course.groupName}
          </span>
        )}
      </div>

      <h3 className="text-lg font-bold leading-snug">{course.name}</h3>
      <p className="mt-1 flex items-center gap-1.5 text-sm text-ink/55">
        <UserRound size={14} /> {course.professorName}
      </p>
      <p className="mt-2 line-clamp-2 text-sm text-ink/60">
        {course.description || 'No description yet.'}
      </p>

      <div className="mt-5 flex-1" />

      {enrolled ? (
        <>
          <div className="mb-1.5 flex items-center justify-between text-xs">
            <span className="flex items-center gap-1 text-ink/55">
              <ClipboardList size={13} /> {course.progress.done} of{' '}
              {course.progress.total} done
            </span>
            <span className="font-semibold">{percent}%</span>
          </div>
          <ProgressBar value={percent} />
          <span
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold
                       text-brand-700 transition group-hover:gap-2"
          >
            Open course <ArrowRight size={15} />
          </span>
        </>
      ) : (
        <>
          <p className="mb-3 text-xs text-ink/55">
            {course.studentCount} students &middot; {course.assignmentCount}{' '}
            assignments
          </p>
          <button
            className="btn-primary w-full"
            disabled={enrolling}
            onClick={() => onEnroll(course)}
          >
            {enrolling ? 'Enrolling…' : 'Enroll'}
          </button>
        </>
      )}
    </>
  );

  return enrolled ? (
    <Link
      to={`/courses/${course.id}`}
      className="card group flex flex-col p-5 transition
                 hover:-translate-y-0.5 hover:shadow-lift"
    >
      {body}
    </Link>
  ) : (
    <article className="card flex flex-col p-5">{body}</article>
  );
}
