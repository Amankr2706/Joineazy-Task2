import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarClock,
  CheckCircle2,
  Circle,
  Clock,
  ExternalLink,
  Lock,
  UserRound,
  Users,
} from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAsync } from '../../lib/hooks.js';
import {
  fmtDate,
  fmtDateTime,
  statusOf,
  timeLeft,
  typeLabel,
} from '../../lib/format.js';
import ConfirmSubmitModal from '../../components/ConfirmSubmitModal.jsx';
import {
  Avatar,
  Badge,
  ErrorNote,
  Loading,
  ProgressBar,
  STATUS_BADGE,
} from '../../components/ui.jsx';

/** One step of the "upload, then acknowledge" tracker. */
function Step({ n, title, text, state }) {
  const done = state === 'done';
  return (
    <li className="flex gap-3">
      <span
        className={`mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center
                    rounded-full text-sm font-bold transition-colors
                    duration-500 ${
                      done
                        ? 'bg-emerald-500 text-white'
                        : state === 'current'
                          ? 'bg-brand-600 text-white'
                          : 'bg-ink/10 text-ink/50'
                    }`}
      >
        {done ? <CheckCircle2 size={16} /> : n}
      </span>
      <div>
        <p className="font-semibold">{title}</p>
        <p className="text-sm text-ink/60">{text}</p>
      </div>
    </li>
  );
}

export default function AssignmentPage() {
  const { id } = useParams();
  const { data, loading, error, reload } = useAsync(
    () => api.studentAssignment(id),
    [id],
  );
  const [confirming, setConfirming] = useState(null);
  const [justDone, setJustDone] = useState(false);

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

  const { assignment: a, course } = data;
  const status = statusOf(a);
  const badge = STATUS_BADGE[status];
  const isGroup = a.submissionType === 'group';
  const submitted = Boolean(a.submission);

  const handleDone = () => {
    setConfirming(null);
    setJustDone(true);
    reload();
  };

  return (
    <>
      <Link
        to={`/courses/${course.id}`}
        className="mb-5 inline-flex items-center gap-1.5 text-sm font-semibold
                   text-brand-700"
      >
        <ArrowLeft size={15} /> {course.code} {course.name}
      </Link>

      <div className="mb-8 max-w-3xl">
        <div className="mb-3 flex flex-wrap gap-2">
          <Badge tone={badge.tone}>{badge.label}</Badge>
          <Badge icon={isGroup ? Users : UserRound}>
            {typeLabel(a.submissionType)} submission
          </Badge>
          <Badge tone="brand">{course.code}</Badge>
        </div>
        <h1 className="text-3xl font-bold sm:text-4xl">{a.title}</h1>
        <p className="mt-3 whitespace-pre-line text-ink/70">
          {a.description || 'No description provided.'}
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          {/* ---------------------------- status ---------------------------- */}
          <section className="card p-6">
            <h2 className="mb-5 text-lg font-bold">Submission status</h2>

            {submitted ? (
              <div
                className="flex items-center gap-4 rounded-xl bg-emerald-50
                           p-5 text-emerald-900"
              >
                <span
                  className={`flex h-14 w-14 shrink-0 items-center
                              justify-center rounded-full bg-emerald-500
                              text-white ${
                                justDone ? 'animate-check animate-ring' : ''
                              }`}
                >
                  <CheckCircle2 size={30} />
                </span>
                <div>
                  <p className="text-lg font-bold">
                    {isGroup
                      ? 'Acknowledged for your group'
                      : 'Submission acknowledged'}
                  </p>
                  <p className="text-sm text-emerald-800/80">
                    {isGroup ? 'Leader ' : ''}
                    {a.submission.confirmedByName} confirmed on{' '}
                    {fmtDateTime(a.submission.confirmedAt)}
                  </p>
                </div>
              </div>
            ) : (
              <ol className="space-y-5">
                <Step
                  n={1}
                  state="current"
                  title="Upload your work"
                  text="Use the OneDrive link from your professor."
                />
                <Step
                  n={2}
                  state="todo"
                  title={
                    isGroup
                      ? 'Group leader acknowledges'
                      : 'Acknowledge your submission'
                  }
                  text={
                    isGroup
                      ? 'One acknowledgment covers every group member.'
                      : 'Confirm once your upload is complete.'
                  }
                />
              </ol>
            )}

            {!submitted && (
              <div className="mt-6">
                {a.canAcknowledge ? (
                  <button
                    className="btn-primary w-full sm:w-auto"
                    onClick={() => setConfirming(a)}
                  >
                    <CheckCircle2 size={16} />
                    {isGroup ? 'Acknowledge for my group' : 'Mark as submitted'}
                  </button>
                ) : (
                  <div
                    className="flex items-start gap-2.5 rounded-lg bg-ink/5 p-3.5
                               text-sm text-ink/70"
                  >
                    <Lock size={16} className="mt-0.5 shrink-0" />
                    <div>
                      <p>{a.blockedReason}</p>
                      {!a.group && isGroup && (
                        <Link
                          to={`/courses/${course.id}?tab=group`}
                          className="mt-1 inline-block font-semibold
                                     text-brand-700"
                        >
                          Set up your group
                        </Link>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}

            <div className="mt-6">
              <div className="mb-1.5 flex justify-between text-xs text-ink/55">
                <span>Progress</span>
                <span>{submitted ? '100%' : '0%'}</span>
              </div>
              <ProgressBar value={submitted ? 100 : 0} height="h-3" />
            </div>
          </section>

          {/* ------------------------- group members ------------------------ */}
          {isGroup && a.group && (
            <section className="card p-6">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="text-lg font-bold">{a.group.name}</h2>
                <Badge tone={submitted ? 'success' : 'warning'}>
                  {submitted ? 'Everyone covered' : 'Waiting for leader'}
                </Badge>
              </div>
              <ul className="divide-y divide-ink/10">
                {a.group.members.map((m) => (
                  <li
                    key={m.id}
                    className="flex items-center justify-between gap-3 py-3
                               first:pt-0 last:pb-0"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <Avatar name={m.name} size="sm" />
                      <p className="truncate font-medium">
                        {m.name}
                        {m.isLeader && (
                          <span className="ml-1.5 text-xs text-ink/50">
                            (leader)
                          </span>
                        )}
                      </p>
                    </div>
                    <span
                      className={`flex items-center gap-1.5 text-sm ${
                        submitted ? 'text-emerald-700' : 'text-ink/45'
                      }`}
                    >
                      {submitted ? (
                        <CheckCircle2 size={16} className="transition" />
                      ) : (
                        <Circle size={16} />
                      )}
                      {submitted ? 'Submitted' : 'Pending'}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>

        {/* ------------------------------ details ----------------------------- */}
        <aside className="card h-fit p-6">
          <h2 className="mb-4 text-lg font-bold">Details</h2>
          <dl className="space-y-4 text-sm">
            <div className="flex gap-3">
              <CalendarClock size={18} className="mt-0.5 text-ink/45" />
              <div>
                <dt className="text-ink/55">Deadline</dt>
                <dd className="font-semibold">{fmtDate(a.dueDate)}</dd>
              </div>
            </div>
            <div className="flex gap-3">
              <Clock size={18} className="mt-0.5 text-ink/45" />
              <div>
                <dt className="text-ink/55">Time</dt>
                <dd
                  className={`font-semibold ${
                    status === 'overdue' ? 'text-rose-700' : ''
                  }`}
                >
                  {submitted ? 'Submitted' : timeLeft(a.dueDate)}
                </dd>
              </div>
            </div>
            <div className="flex gap-3">
              {isGroup ? (
                <Users size={18} className="mt-0.5 text-ink/45" />
              ) : (
                <UserRound size={18} className="mt-0.5 text-ink/45" />
              )}
              <div>
                <dt className="text-ink/55">Submission type</dt>
                <dd className="font-semibold">
                  {typeLabel(a.submissionType)}
                  {isGroup && ' (leader acknowledges)'}
                </dd>
              </div>
            </div>
          </dl>
          <a
            href={a.link}
            target="_blank"
            rel="noopener noreferrer"
            className="btn-soft mt-6 w-full"
          >
            <ExternalLink size={15} /> Open OneDrive link
          </a>
        </aside>
      </div>

      <ConfirmSubmitModal
        assignment={confirming}
        onClose={() => setConfirming(null)}
        onDone={handleDone}
      />
    </>
  );
}
