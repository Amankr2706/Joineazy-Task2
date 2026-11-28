import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Eye, EyeOff, GraduationCap, Presentation } from 'lucide-react';
import AuthShell from '../components/AuthShell.jsx';
import { ErrorNote, Field, Spinner } from '../components/ui.jsx';
import { useAuth } from '../context/AuthContext.jsx';

const DEMOS = [
  {
    label: 'Try as student',
    icon: GraduationCap,
    email: 'aman@student.com',
    password: 'student123',
  },
  {
    label: 'Try as professor',
    icon: Presentation,
    email: 'prof@joineazy.com',
    password: 'admin123',
  },
];

function validate(form) {
  const errors = {};
  if (!form.email.trim()) errors.email = 'Enter your email address.';
  else if (!/^\S+@\S+\.\S+$/.test(form.email.trim())) {
    errors.email = 'That does not look like a valid email.';
  }
  if (!form.password) errors.password = 'Enter your password.';
  return errors;
}

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: '', password: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const update = (key) => (e) => {
    setForm({ ...form, [key]: e.target.value });
    if (fieldErrors[key]) setFieldErrors({ ...fieldErrors, [key]: '' });
  };

  const submit = async (credentials) => {
    setError('');
    setBusy(true);
    try {
      const user = await login(credentials.email, credentials.password);
      // The backend says where each role should land.
      navigate(user.redirectTo || (user.role === 'admin' ? '/admin' : '/dashboard'));
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const errors = validate(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length === 0) submit(form);
  };

  return (
    <AuthShell
      title="Welcome back"
      subtitle="Sign in to see your courses and assignments."
      footer={
        <>
          New here?{' '}
          <Link to="/register" className="font-semibold text-brand-700">
            Create an account
          </Link>
        </>
      }
    >
      <form onSubmit={onSubmit} noValidate className="space-y-4">
        {error && <ErrorNote message={error} />}

        <Field label="Email" error={fieldErrors.email}>
          <input
            type="email"
            autoComplete="email"
            className="input"
            placeholder="you@college.edu"
            value={form.email}
            onChange={update('email')}
          />
        </Field>

        <Field label="Password" error={fieldErrors.password}>
          <div className="relative">
            <input
              type={show ? 'text' : 'password'}
              autoComplete="current-password"
              className="input pr-11"
              placeholder="Your password"
              value={form.password}
              onChange={update('password')}
            />
            <button
              type="button"
              onClick={() => setShow(!show)}
              className="absolute right-3 top-1/2 -translate-y-1/2
                         text-ink/45 hover:text-ink"
              aria-label={show ? 'Hide password' : 'Show password'}
            >
              {show ? <EyeOff size={18} /> : <Eye size={18} />}
            </button>
          </div>
        </Field>

        <button className="btn-primary w-full" disabled={busy}>
          {busy ? (
            <>
              <Spinner /> Signing in…
            </>
          ) : (
            'Sign in'
          )}
        </button>
      </form>

      <div className="my-6 flex items-center gap-3 text-xs text-ink/45">
        <span className="h-px flex-1 bg-ink/10" />
        Demo accounts
        <span className="h-px flex-1 bg-ink/10" />
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {DEMOS.map(({ label, icon: Icon, ...creds }) => (
          <button
            key={label}
            type="button"
            disabled={busy}
            onClick={() => submit(creds)}
            className="btn-soft"
          >
            <Icon size={16} /> {label}
          </button>
        ))}
      </div>
    </AuthShell>
  );
}
