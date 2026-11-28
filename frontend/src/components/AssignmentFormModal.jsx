import { useEffect, useState } from 'react';
import { Users, UserRound } from 'lucide-react';
import { api } from '../lib/api.js';
import { toInputDate } from '../lib/format.js';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorNote, Field, Modal, Spinner } from './ui.jsx';

const EMPTY = {
  title: '',
  description: '',
  dueDate: '',
  link: '',
  submissionType: 'group',
  target: 'all',
  groupIds: [],
};

/** Segmented two-option switch used for submission type and target. */
function Switch({ value, options, onChange }) {
  return (
    <div className="grid grid-cols-2 gap-1 rounded-lg bg-ink/5 p-1">
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          onClick={() => onChange(opt.value)}
          className={`flex items-center justify-center gap-2 rounded-md py-2
                      text-sm font-semibold transition ${
                        value === opt.value
                          ? 'bg-surface shadow-card'
                          : 'text-ink/55 hover:text-ink'
                      }`}
        >
          {opt.icon && <opt.icon size={15} />} {opt.label}
        </button>
      ))}
    </div>
  );
}

/** Create or edit an assignment inside a course. Pass `assignment` to edit. */
export default function AssignmentFormModal({
  open,
  courseId,
  assignment,
  groups,
  onClose,
  onSaved,
}) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const editing = Boolean(assignment);

  useEffect(() => {
    if (!open) return;
    setError('');
    setBusy(false);
    setForm(
      assignment
        ? { ...assignment, dueDate: toInputDate(assignment.dueDate) }
        : EMPTY,
    );
  }, [open, assignment]);

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const toggleGroup = (id) => {
    const has = form.groupIds.includes(id);
    setForm({
      ...form,
      groupIds: has
        ? form.groupIds.filter((g) => g !== id)
        : [...form.groupIds, id],
    });
  };

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.saveAssignment({ ...form, courseId, id: assignment?.id });
      toast(editing ? 'Assignment updated' : 'Assignment published');
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const isGroup = form.submissionType === 'group';

  return (
    <Modal
      open={open}
      onClose={onClose}
      wide
      title={editing ? 'Edit assignment' : 'New assignment'}
      subtitle="Students in this course see it the moment you save it."
    >
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorNote message={error} />}

        <Field label="Title">
          <input
            className="input"
            placeholder="e.g. Database Design Case Study"
            value={form.title}
            onChange={update('title')}
          />
        </Field>

        <Field label="Description">
          <textarea
            rows={3}
            className="input resize-none"
            placeholder="What should students submit?"
            value={form.description}
            onChange={update('description')}
          />
        </Field>

        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Due date and time">
            <input
              type="datetime-local"
              className="input"
              value={form.dueDate}
              onChange={update('dueDate')}
            />
          </Field>
          <Field label="OneDrive submission link">
            <input
              type="url"
              className="input"
              placeholder="https://onedrive.live.com/..."
              value={form.link}
              onChange={update('link')}
            />
          </Field>
        </div>

        <fieldset>
          <legend className="mb-2 text-sm font-semibold">Submission type</legend>
          <Switch
            value={form.submissionType}
            onChange={(v) => setForm({ ...form, submissionType: v })}
            options={[
              { value: 'individual', label: 'Individual', icon: UserRound },
              { value: 'group',      label: 'Group',      icon: Users },
            ]}
          />
          <p className="mt-2 text-xs text-ink/55">
            {isGroup
              ? 'Only the group leader acknowledges, and it counts for the whole group.'
              : 'Every student acknowledges their own submission.'}
          </p>
        </fieldset>

        {isGroup && (
          <fieldset>
            <legend className="mb-2 text-sm font-semibold">Assign to</legend>
            <Switch
              value={form.target}
              onChange={(v) => setForm({ ...form, target: v })}
              options={[
                { value: 'all',    label: 'All groups' },
                { value: 'groups', label: 'Specific groups' },
              ]}
            />

            {form.target === 'groups' && (
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {groups.length === 0 && (
                  <p className="text-sm text-ink/55">
                    No groups exist in this course yet. Students create them.
                  </p>
                )}
                {groups.map((g) => (
                  <label
                    key={g.id}
                    className="flex cursor-pointer items-center gap-2.5
                               rounded-lg border border-ink/15 px-3 py-2.5
                               text-sm has-[:checked]:border-brand-500
                               has-[:checked]:bg-brand-50"
                  >
                    <input
                      type="checkbox"
                      className="accent-brand-700"
                      checked={form.groupIds.includes(g.id)}
                      onChange={() => toggleGroup(g.id)}
                    />
                    <span className="font-medium">{g.name}</span>
                    <span className="ml-auto text-xs text-ink/50">
                      {g.members.length} members
                    </span>
                  </label>
                ))}
              </div>
            )}
          </fieldset>
        )}

        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-soft" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={busy}>
            {busy && <Spinner />}
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Publish assignment'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
