import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import AuthShell from '../components/AuthShell.jsx';
import { ErrorNote, Field, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const ROLES = [
  { value: 'student', label: 'Student' },
  { value: 'admin',   label: 'Professor' },
];

function validate(form) {
  const errors = {};
  if (form.name.trim().length < 2) errors.name = 'Enter your full name.';
  if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
    errors.email = 'Enter a valid email address.';
  }
  if (form.role === 'student' && !form.studentId.trim()) {
    errors.studentId = 'Student ID is required.';
  }
  if (form.password.length < 6) {
    errors.password = 'Password needs at least 6 characters.';
  }
  return errors;
}

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    role: 'student',
    name: '',
    email: '',
    studentId: '',
    password: '',
  });
  const [fieldErrors, setFieldErrors] = useState({});
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    if (fieldErrors[key]) setFieldErrors({ ...fieldErrors, [key]: '' });
  };

  const onSubmit = async (e) => {
    e.preventDefault();
    setError('');
    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) return;

    setBusy(true);
    try {
      const user = await register(form);
      navigate(user.redirectTo || (user.role === 'admin' ? '/admin' : '/dashboard'));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <AuthShell
      title="Create your account"
      subtitle="Students join courses and groups. Professors post and track work."
      footer={
        <>
          Already registered?{' '}
          <Link to="/login" className="font-semibold text-brand-700">
            Sign in
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <ErrorNote message={error} />}

        <div className="grid grid-cols-2 gap-1 rounded-lg bg-ink/5 p-1">
          {ROLES.map((role) => (
            <button
              key={role.value}
              type="button"
              onClick={() => setForm({ ...form, role: role.value })}
              className={`rounded-md py-2 text-sm font-semibold transition ${
                form.role === role.value
                  ? 'bg-surface shadow-card'
                  : 'text-ink/55 hover:text-ink'
              }`}
            >
              {role.label}
            </button>
          ))}
        </div>

        <Field label="Full name" error={fieldErrors.name}>
          <input
            className="input"
            placeholder="Aman Sharma"
            value={form.name}
            onChange={update('name')}
          />
        </Field>

        <Field label="Email" error={fieldErrors.email}>
          <input
            type="email"
            className="input"
            placeholder="you@college.edu"
            value={form.email}
            onChange={update('email')}
          />
        </Field>

        {form.role === 'student' && (
          <Field
            label="Student ID"
            hint="Teammates can add you with this ID."
            error={fieldErrors.studentId}
          >
            <input
              className="input"
              placeholder="S2111"
              value={form.studentId}
              onChange={update('studentId')}
            />
          </Field>
        )}

        <Field
          label="Password"
          hint="At least 6 characters."
          error={fieldErrors.password}
        >
          <input
            type="password"
            className="input"
            value={form.password}
            onChange={update('password')}
          />
        </Field>

        <button className="btn-primary w-full" disabled={busy}>
          {busy ? (
            <>
              <Spinner /> Creating account…
            </>
          ) : (
            'Create account'
          )}
        </button>
      </form>
    </AuthShell>
  );
}
