const DAY = 864e5;
const HOUR = 36e5;

export const fmtDate = (iso) =>
  new Date(iso).toLocaleDateString('en-IN', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });

export const fmtDateTime = (iso) =>
  new Date(iso).toLocaleString('en-IN', {
    day: 'numeric',
    month: 'short',
    hour: 'numeric',
    minute: '2-digit',
  });

export const isOverdue = (iso) => new Date(iso).getTime() < Date.now();

export const pct = (done, total) =>
  total ? Math.round((done / total) * 100) : 0;

export function timeLeft(iso) {
  const diff = new Date(iso).getTime() - Date.now();
  const abs = Math.abs(diff);
  const days = Math.floor(abs / DAY);
  const hours = Math.floor((abs % DAY) / HOUR);
  const text = days > 0 ? `${days}d ${hours}h` : `${hours}h`;
  return diff < 0 ? `${text} overdue` : `${text} left`;
}

export function statusOf(assignment) {
  if (assignment.submission) return 'submitted';
  return isOverdue(assignment.dueDate) ? 'overdue' : 'pending';
}

export function toInputDate(iso) {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
}

export function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export const typeLabel = (type) => (type === 'group' ? 'Group' : 'Individual');
