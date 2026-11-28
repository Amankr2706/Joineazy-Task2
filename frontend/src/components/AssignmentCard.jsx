import { Link } from 'react-router-dom';
import { CheckCircle2, Clock, ExternalLink, UserRound, Users } from 'lucide-react';
import {
  fmtDate,
  fmtDateTime,
  statusOf,
  timeLeft,
  typeLabel,
} from '../lib/format.js';
import { Badge, STATUS_BADGE } from './ui.jsx';

/** Assignment card. The whole title area opens the assignment page. */
export default function AssignmentCard({ assignment, showCourse }) {
  const status = statusOf(assignment);
  const badge = STATUS_BADGE[status];
  const { submission } = assignment;
  const isGroup = assignment.submissionType === 'group';

  return (
    <article className="card flex flex-col p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1.5">
          <Badge tone={badge.tone}>{badge.label}</Badge>
          <Badge icon={isGroup ? Users : UserRound}>
            {typeLabel(assignment.submissionType)}
          </Badge>
        </div>
        {!submission && (
          <span
            className={`flex items-center gap-1 text-xs font-medium ${
              status === 'overdue' ? 'text-rose-700' : 'text-ink/55'
            }`}
          >
            <Clock size={13} /> {timeLeft(assignment.dueDate)}
          </span>
        )}
      </div>

      {showCourse && (
        <p className="mb-1 text-xs font-semibold text-brand-700">
          {assignment.courseCode}
        </p>
      )}
      <Link
        to={`/assignments/${assignment.id}`}
        className="text-lg font-bold leading-snug hover:text-brand-700"
      >
        {assignment.title}
      </Link>
      <p className="mt-1.5 line-clamp-2 text-sm text-ink/60">
        {assignment.description || 'No description provided.'}
      </p>
      <p className="mt-3 text-xs text-ink/50">
        Due {fmtDate(assignment.dueDate)}
      </p>

      <div className="mt-5 flex-1" />

      {submission ? (
        <div
          className="flex items-start gap-2.5 rounded-lg bg-emerald-50 p-3
                     text-sm text-emerald-900"
        >
          <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
          <p>
            {isGroup ? 'Acknowledged by leader ' : 'Acknowledged by '}
            <strong>{submission.confirmedByName}</strong>
            <span className="block text-xs text-emerald-800/70">
              {fmtDateTime(submission.confirmedAt)}
            </span>
          </p>
        </div>
      ) : (
        <div className="flex flex-wrap gap-2">
          <a
            href={assignment.link}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-soft flex-1"
          >
            <ExternalLink size={15} /> OneDrive
          </a>
          <Link
            to={`/assignments/${assignment.id}`}
            className="btn-primary flex-1"
          >
            Open
          </Link>
        </div>
      )}
    </article>
  );
}
