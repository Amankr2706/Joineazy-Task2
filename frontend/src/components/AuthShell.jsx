import { Logo } from './Layout.jsx';
import ThemeToggle from './ThemeToggle.jsx';

export default function AuthShell({ title, subtitle, children, footer }) {
  return (
    <div className="relative flex min-h-screen items-center justify-center px-6 py-12">
      <ThemeToggle className="fixed right-4 top-4 z-30" />

      <div className="w-full max-w-md animate-pop">
        <div className="mb-10">
          <Logo />
        </div>
        <h1 className="text-4xl font-bold">{title}</h1>
        <p className="mt-2 text-ink/60">{subtitle}</p>
        <div className="mt-8">{children}</div>
        <p className="mt-8 text-sm text-ink/60">{footer}</p>
      </div>
    </div>
  );
}
