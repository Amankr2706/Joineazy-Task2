import { Moon, Sun } from 'lucide-react';
import { useTheme } from '../context/ThemeContext.jsx';

/** Icon button (default) or full-width labelled row (variant="row"). */
export default function ThemeToggle({ variant = 'icon', className = '' }) {
  const { theme, toggle } = useTheme();
  const dark = theme === 'dark';
  const Icon = dark ? Sun : Moon;
  const label = dark ? 'Switch to light mode' : 'Switch to dark mode';

  if (variant === 'row') {
    return (
      <button
        onClick={toggle}
        aria-label={label}
        className={`flex w-full items-center gap-3 rounded-full px-4 py-2
                    text-sm text-ink/70 hover:bg-ink/5 ${className}`}
      >
        <Icon size={16} /> {dark ? 'Light mode' : 'Dark mode'}
      </button>
    );
  }

  return (
    <button
      onClick={toggle}
      aria-label={label}
      title={label}
      className={`rounded-full p-2 text-ink/70 hover:bg-ink/5 ${className}`}
    >
      <Icon size={20} />
    </button>
  );
}
