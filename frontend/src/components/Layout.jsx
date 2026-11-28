import { useEffect, useState } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import {
  BookOpen,
  ClipboardList,
  LayoutDashboard,
  LogOut,
  Menu,
  RotateCcw,
  Users,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useToast } from '../context/ToastContext.jsx';
import { api } from '../lib/api.js';
import { Avatar } from './ui.jsx';
import ThemeToggle from './ThemeToggle.jsx';

const STUDENT_LINKS = [
  { to: '/dashboard',   label: 'My courses',  icon: BookOpen },
  { to: '/assignments', label: 'Assignments', icon: ClipboardList },
];

const ADMIN_LINKS = [
  { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
];

export function Logo({ light }) {
  return (
    <div className="flex items-center gap-2.5">
      <span
        className={`flex h-9 w-9 items-center justify-center rounded-full
                    font-display text-lg font-bold ${
                      light
                        ? 'bg-white text-brand-700'
                        : 'bg-brand-600 text-white'
                    }`}
      >
        j
      </span>
      <span
        className={`font-display text-xl font-semibold
                    ${light ? 'text-white' : 'text-ink/80'}`}
      >
        joineazy
      </span>
    </div>
  );
}

function SidebarBody({ links, user, onLogout, onReset }) {
  return (
    <div
      className="flex h-full flex-col border-r border-ink/10 bg-surface px-3
                 py-6"
    >
      <div className="px-3">
        <Logo />
      </div>

      <nav className="mt-10 flex flex-1 flex-col gap-1">
        {links.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-full px-4 py-2.5 text-sm
               font-medium transition ${
                 isActive
                   ? 'bg-brand-100 text-brand-700'
                   : 'text-ink/70 hover:bg-ink/5'
               }`
            }
          >
            <Icon size={18} />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-2 border-t border-ink/10 pt-4">
        <div className="flex items-center gap-3 px-2">
          <Avatar name={user.name} />
          <div className="min-w-0">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="text-xs text-ink/55">
              {user.role === 'admin' ? 'Professor' : user.studentId}
            </p>
          </div>
        </div>
        <button
          onClick={onLogout}
          className="flex w-full items-center gap-3 rounded-full px-4 py-2
                     text-sm text-ink/70 hover:bg-ink/5"
        >
          <LogOut size={16} /> Sign out
        </button>
        <button
          onClick={onReset}
          className="flex w-full items-center gap-3 rounded-full px-4 py-2
                     text-xs text-ink/45 hover:bg-ink/5 hover:text-ink/70"
        >
          <RotateCcw size={14} /> Reset demo data
        </button>
      </div>
    </div>
  );
}

export default function Layout() {
  const { user, logout } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);

  useEffect(() => setOpen(false), [pathname]);

  const links = user.role === 'admin' ? ADMIN_LINKS : STUDENT_LINKS;

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const handleReset = async () => {
    try {
      await api.resetDemo();
      toast('Demo data restored');
      setTimeout(() => window.location.reload(), 500);
    } catch (err) {
      toast(err.message);
    }
  };

  const body = (
    <SidebarBody
      links={links}
      user={user}
      onLogout={handleLogout}
      onReset={handleReset}
    />
  );

  return (
    <div className="min-h-screen lg:pl-64">
      <ThemeToggle className="fixed right-16 top-3 z-30 lg:right-6 lg:top-5" />
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 lg:block">
        {body}
      </aside>

      <header
        className="sticky top-0 z-20 flex items-center justify-between
                   border-b border-ink/10 bg-canvas/90 px-4 py-3
                   backdrop-blur lg:hidden"
      >
        <Logo />
        <button
          onClick={() => setOpen(true)}
          className="rounded-lg p-2 hover:bg-ink/5"
          aria-label="Open menu"
        >
          <Menu size={22} />
        </button>
      </header>

      {open && (
        <div className="fixed inset-0 z-40 lg:hidden">
          <div
            className="absolute inset-0 animate-fade bg-ink/50"
            onClick={() => setOpen(false)}
          />
          <div className="absolute inset-y-0 left-0 w-72">
            <button
              onClick={() => setOpen(false)}
              className="absolute right-3 top-4 z-10 rounded-lg p-1.5
                         text-ink/60"
              aria-label="Close menu"
            >
              <X size={20} />
            </button>
            {body}
          </div>
        </div>
      )}

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-8 sm:py-10">
        <Outlet />
      </main>
    </div>
  );
}
