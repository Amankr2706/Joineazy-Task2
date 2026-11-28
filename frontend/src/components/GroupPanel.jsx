import { useState } from 'react';
import {
  Crown,
  History,
  LogOut,
  Mail,
  Plus,
  UserMinus,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { api } from '../lib/api.js';
import { useAsync } from '../lib/hooks.js';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { pct } from '../lib/format.js';
import {
  Avatar,
  Badge,
  ConfirmDialog,
  ErrorNote,
  Field,
  ProgressBar,
  Spinner,
} from './ui.jsx';

const MAX_SIZE = 5;

function PreviousGroups({ groups, onChanged }) {
  const toast = useToast();
  const [busyId, setBusyId] = useState(null);

  const rejoin = async (group) => {
    setBusyId(group.id);
    try {
      await api.rejoinGroup(group.id);
      toast(`Welcome back to ${group.name}`);
      onChanged();
    } catch (err) {
      toast(err.message, 'error');
      setBusyId(null);
    }
  };

  return (
    <section className="card mx-auto mb-6 max-w-lg p-6">
      <div className="mb-4 flex items-center gap-2">
        <History size={18} className="text-brand-600" />
        <h2 className="text-lg font-bold">Groups you were in</h2>
      </div>
      <ul className="space-y-3">
        {groups.map((g) => (
          <li
            key={g.id}
            className="flex items-center justify-between gap-3 rounded-lg
                       bg-brand-50 p-3.5"
          >
            <div className="min-w-0">
              <p className="truncate font-semibold">{g.name}</p>
              <p className="text-xs text-ink/60">
                {g.size} members now &middot; {g.progress.done}/
                {g.progress.total} submitted
              </p>
            </div>
            <button
              className="btn-primary shrink-0 px-4 py-2"
              disabled={g.full || busyId === g.id}
              onClick={() => rejoin(g)}
            >
              {g.full ? 'Full' : busyId === g.id ? 'Joining…' : 'Rejoin'}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}

function CreateGroup({ courseId, onCreated }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    if (name.trim().length < 3) {
      setError('Group name needs at least 3 characters.');
      return;
    }
    setBusy(true);
    try {
      await api.createGroup(courseId, name);
      toast('Group created');
      onCreated();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="card mx-auto max-w-lg p-8 text-center">
      <span
        className="mx-auto mb-4 inline-flex rounded-full bg-brand-50 p-3
                   text-brand-600"
      >
        <Users size={24} />
      </span>
      <h2 className="text-2xl font-bold">Start a group for this course</h2>
      <p className="mt-2 text-sm text-ink/60">
        Pick a name, then add classmates by email or student ID. You become
        the group leader, and only the leader can acknowledge group
        submissions.
      </p>
      <form onSubmit={submit} className="mt-6 space-y-3 text-left">
        {error && <ErrorNote message={error} />}
        <Field label="Group name">
          <input
            className="input"
            placeholder="e.g. Team Nova"
            value={name}
            onChange={(e) => setName(e.target.value)}
            maxLength={40}
          />
        </Field>
        <button className="btn-primary w-full" disabled={busy}>
          {busy ? <Spinner /> : <Plus size={16} />}{' '}
          {busy ? 'Creating…' : 'Create group'}
        </button>
      </form>
    </div>
  );
}

function AddMember({ courseId, group, onAdded }) {
  const toast = useToast();
  const [value, setValue] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: ungrouped, reload } = useAsync(
    () => api.listUngrouped(courseId),
    [courseId],
  );

  const add = async (identifier) => {
    setError('');
    setBusy(true);
    try {
      const result = await api.addMember(courseId, identifier);
      toast(
        result.invited
          ? `Invite saved for ${result.name}`
          : `${result.name} joined ${group.name}`,
      );
      setValue('');
      reload();
      onAdded();
    } catch (err) {
      setError(err.message);
    }
    setBusy(false);
  };

  const submit = (e) => {
    e.preventDefault();
    add(value);
  };

  const slots = MAX_SIZE - group.members.length - group.invites.length;
  const full = slots <= 0;

  return (
    <section className="card p-6">
      <h2 className="text-lg font-bold">Add a teammate</h2>
      <p className="mt-1 text-sm text-ink/60">
        Use a student ID or email. Classmates must be enrolled in this course.
        If the email has no account yet, they are added when they register.
      </p>

      <form onSubmit={submit} className="mt-4 flex gap-2">
        <input
          className="input"
          placeholder="Email or student ID"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          disabled={full}
        />
        <button className="btn-primary shrink-0" disabled={busy || full}>
          <UserPlus size={16} /> Add
        </button>
      </form>
      {error && (
        <div className="mt-3">
          <ErrorNote message={error} />
        </div>
      )}
      {full && (
        <p className="mt-3 text-sm text-ink/60">
          Your group is full ({MAX_SIZE} including invites).
        </p>
      )}

      {!full && ungrouped && ungrouped.length > 0 && (
        <div className="mt-5">
          <p className="mb-2 text-sm font-semibold">
            Classmates without a group
          </p>
          <div className="flex flex-wrap gap-2">
            {ungrouped
              .filter((s) => !group.members.some((m) => m.id === s.id))
              .map((s) => (
                <button
                  key={s.id}
                  disabled={busy}
                  onClick={() => add(s.email)}
                  className="flex items-center gap-2 rounded-full bg-surface
                             py-1 pl-1 pr-3 text-sm ring-1 ring-ink/15
                             transition hover:bg-brand-50
                             hover:ring-brand-500"
                >
                  <Avatar name={s.name} size="sm" />
                  {s.name}
                </button>
              ))}
          </div>
        </div>
      )}
    </section>
  );
}

/**
 * Everything about the student's group inside one course:
 * create, add/remove members, leave, rejoin, and group progress.
 */
export default function GroupPanel({
  courseId,
  group,
  previousGroups,
  assignments,
  onChanged,
}) {
  const { user } = useAuth();
  const toast = useToast();
  const [leaving, setLeaving] = useState(false);
  const [busy, setBusy] = useState(false);

  if (!group) {
    return (
      <>
        {previousGroups.length > 0 && (
          <PreviousGroups groups={previousGroups} onChanged={onChanged} />
        )}
        <CreateGroup courseId={courseId} onCreated={onChanged} />
      </>
    );
  }

  const isLeader = group.leaderId === user.id;
  const groupWork = assignments.filter((a) => a.submissionType === 'group');
  const done = groupWork.filter((a) => a.submission).length;

  const removeMember = async (member) => {
    try {
      await api.removeMember(courseId, member.id);
      toast(`${member.name} was removed`);
      onChanged();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const cancelInvite = async (email) => {
    try {
      await api.cancelInvite(courseId, email);
      toast('Invite cancelled');
      onChanged();
    } catch (err) {
      toast(err.message, 'error');
    }
  };

  const leave = async () => {
    setBusy(true);
    try {
      await api.leaveGroup(courseId);
      toast('You left the group. You can rejoin it any time.');
      setLeaving(false);
      onChanged();
    } catch (err) {
      toast(err.message, 'error');
    }
    setBusy(false);
  };

  return (
    <>
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold">{group.name}</h2>
          <p className="text-sm text-ink/60">
            {group.members.length} of {MAX_SIZE} members
          </p>
        </div>
        <button className="btn-soft" onClick={() => setLeaving(true)}>
          <LogOut size={16} /> Leave group
        </button>
      </div>

      <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr]">
        <div className="space-y-6">
          <section className="card p-6">
            <h3 className="mb-4 text-lg font-bold">Members</h3>
            <ul className="divide-y divide-ink/10">
              {group.members.map((m) => (
                <li
                  key={m.id}
                  className="flex items-center justify-between gap-3 py-3
                             first:pt-0 last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={m.name} />
                    <div className="min-w-0">
                      <p className="truncate font-semibold">
                        {m.name}
                        {m.id === user.id && (
                          <span className="ml-1.5 text-xs font-normal text-ink/50">
                            (you)
                          </span>
                        )}
                      </p>
                      <p className="truncate text-xs text-ink/55">
                        {m.studentId} &middot; {m.email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {m.isLeader && (
                      <Badge tone="warning" icon={Crown}>
                        Leader
                      </Badge>
                    )}
                    {isLeader && !m.isLeader && (
                      <button
                        onClick={() => removeMember(m)}
                        className="rounded-lg p-2 text-ink/45 hover:bg-rose-50
                                   hover:text-rose-700"
                        aria-label={`Remove ${m.name}`}
                      >
                        <UserMinus size={17} />
                      </button>
                    )}
                  </div>
                </li>
              ))}

              {group.invites.map((invite) => (
                <li
                  key={invite.email}
                  className="flex items-center justify-between gap-3 py-3
                             last:pb-0"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <span
                      className="flex h-9 w-9 items-center justify-center
                                 rounded-full bg-ink/5 text-ink/50"
                    >
                      <Mail size={16} />
                    </span>
                    <p className="truncate text-sm text-ink/70">
                      {invite.email}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge>Invited</Badge>
                    {isLeader && (
                      <button
                        onClick={() => cancelInvite(invite.email)}
                        className="rounded-lg p-2 text-ink/45 hover:bg-ink/5"
                        aria-label={`Cancel invite for ${invite.email}`}
                      >
                        <X size={16} />
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          </section>

          {isLeader ? (
            <AddMember courseId={courseId} group={group} onAdded={onChanged} />
          ) : (
            <p className="rounded-xl bg-ink/5 p-4 text-sm text-ink/60">
              Only the group leader can add or remove teammates and
              acknowledge group submissions.
            </p>
          )}
        </div>

        <section className="card h-fit p-6">
          <h3 className="text-lg font-bold">Group progress</h3>
          <p className="mt-1 text-sm text-ink/60">
            {done} of {groupWork.length} group assignments acknowledged
          </p>
          <div className="mt-4">
            <ProgressBar value={pct(done, groupWork.length)} height="h-3" />
          </div>
          <ul className="mt-6 space-y-3">
            {groupWork.map((a) => (
              <li key={a.id} className="flex items-center gap-2.5 text-sm">
                <span
                  className={`h-2.5 w-2.5 shrink-0 rounded-full ${
                    a.submission ? 'bg-emerald-500' : 'bg-ink/20'
                  }`}
                />
                <span className={a.submission ? '' : 'text-ink/60'}>
                  {a.title}
                </span>
              </li>
            ))}
            {groupWork.length === 0 && (
              <li className="text-sm text-ink/55">No group assignments yet.</li>
            )}
          </ul>
        </section>
      </div>

      <ConfirmDialog
        open={leaving}
        title="Leave this group?"
        message={
          'The group keeps its members and submissions. You can rejoin ' +
          'from this page whenever you want.'
        }
        confirmLabel="Leave group"
        busy={busy}
        onConfirm={leave}
        onClose={() => setLeaving(false)}
      />
    </>
  );
}
