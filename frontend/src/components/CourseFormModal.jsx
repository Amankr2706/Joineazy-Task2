import { useEffect, useState } from 'react';
import { api } from '../lib/api.js';
import { useToast } from '../context/ToastContext.jsx';
import { ErrorNote, Field, Modal, Spinner } from './ui.jsx';

const EMPTY = { code: '', name: '', description: '' };

export default function CourseFormModal({ open, course, onClose, onSaved }) {
  const toast = useToast();
  const [form, setForm] = useState(EMPTY);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const editing = Boolean(course);

  useEffect(() => {
    if (!open) return;
    setError('');
    setBusy(false);
    setForm(course ? { ...course } : EMPTY);
  }, [open, course]);

  const update = (key) => (e) => setForm({ ...form, [key]: e.target.value });

  const submit = async (e) => {
    e.preventDefault();
    setError('');
    setBusy(true);
    try {
      await api.saveCourse({ ...form, id: course?.id });
      toast(editing ? 'Course updated' : 'Course created');
      onSaved();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={editing ? 'Edit course' : 'New course'}
      subtitle="Students can enroll from their dashboard."
    >
      <form onSubmit={submit} className="space-y-4">
        {error && <ErrorNote message={error} />}
        <div className="grid gap-4 sm:grid-cols-[1fr_2fr]">
          <Field label="Course code">
            <input
              className="input"
              placeholder="CS301"
              value={form.code}
              onChange={update('code')}
              maxLength={12}
            />
          </Field>
          <Field label="Course name">
            <input
              className="input"
              placeholder="Database Management Systems"
              value={form.name}
              onChange={update('name')}
            />
          </Field>
        </div>
        <Field label="Description">
          <textarea
            rows={3}
            className="input resize-none"
            placeholder="What is this course about?"
            value={form.description}
            onChange={update('description')}
          />
        </Field>
        <div className="flex justify-end gap-2 pt-2">
          <button type="button" className="btn-soft" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" disabled={busy}>
            {busy && <Spinner />}
            {busy ? 'Saving…' : editing ? 'Save changes' : 'Create course'}
          </button>
        </div>
      </form>
    </Modal>
  );
}
