import { useMemo, useState } from 'react';
import { ClipboardList, Search } from 'lucide-react';
import { api } from '../../lib/api.js';
import { useAsync } from '../../lib/hooks.js';
import { pct, statusOf } from '../../lib/format.js';
import AssignmentCard from '../../components/AssignmentCard.jsx';
import {
  EmptyState,
  ErrorNote,
  Loading,
  PageHeader,
  ProgressBar,
} from '../../components/ui.jsx';

const FILTERS = [
  { value: 'all',       label: 'All' },
  { value: 'pending',   label: 'Pending' },
  { value: 'submitted', label: 'Submitted' },
  { value: 'overdue',   label: 'Overdue' },
];

/** Every assignment from every enrolled course, with filters. */
export default function Assignments() {
  const { data, loading, error } = useAsync(
    () => api.studentAssignments(),
    [],
  );
  const [filter, setFilter] = useState('all');
  const [query, setQuery] = useState('');

  const visible = useMemo(() => {
    if (!data) return [];
    const q = query.trim().toLowerCase();
    return data.filter((a) => {
      const matchesFilter = filter === 'all' || statusOf(a) === filter;
      const matchesQuery =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.courseCode.toLowerCase().includes(q);
      return matchesFilter && matchesQuery;
    });
  }, [data, filter, query]);

  if (loading) return <Loading />;
  if (error) return <ErrorNote message={error} />;

  const done = data.filter((a) => a.submission).length;
  const countFor = (value) =>
    value === 'all'
      ? data.length
      : data.filter((a) => statusOf(a) === value).length;

  return (
    <>
      <PageHeader
        title="Assignments"
        subtitle="Everything from your courses in one place."
      />

      <div className="card mb-6 p-5">
        <div className="mb-2 flex items-center justify-between text-sm">
          <span className="font-semibold">Overall progress</span>
          <span className="text-ink/60">
            {done} of {data.length} submitted
          </span>
        </div>
        <ProgressBar value={pct(done, data.length)} height="h-2.5" />
      </div>

      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap gap-1.5">
          {FILTERS.map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value)}
              className={`rounded-full px-3.5 py-1.5 text-sm font-semibold
                          transition ${
                            filter === f.value
                              ? 'bg-ink text-white'
                              : 'bg-surface text-ink/70 ring-1 ring-ink/10 ' +
                                'hover:bg-ink/5'
                          }`}
            >
              {f.label}
              <span className="ml-1.5 opacity-60">{countFor(f.value)}</span>
            </button>
          ))}
        </div>

        <div className="relative w-full sm:w-64">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-ink/40"
          />
          <input
            className="input pl-9"
            placeholder="Search assignments"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      {visible.length === 0 ? (
        <EmptyState
          icon={ClipboardList}
          title="No assignments match"
          text="Try a different filter, or enroll in a course first."
          action={
            <button
              className="btn-soft"
              onClick={() => {
                setFilter('all');
                setQuery('');
              }}
            >
              Clear filters
            </button>
          }
        />
      ) : (
        <div className="grid gap-5 md:grid-cols-2 xl:grid-cols-3">
          {visible.map((a) => (
            <AssignmentCard key={a.id} assignment={a} showCourse />
          ))}
        </div>
      )}
    </>
  );
}
