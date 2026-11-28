/** Donut chart built from SVG circles. */
export function Donut({ segments, centerValue, centerLabel, size = 168 }) {
  const stroke = 22;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const total = segments.reduce((sum, s) => sum + s.value, 0);
  let offset = 0;

  return (
    <div className="relative" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          className="text-ink/10"
          strokeWidth={stroke}
        />
        {total > 0 &&
          segments.map((seg) => {
            const length = (seg.value / total) * circumference;
            const circle = (
              <circle
                key={seg.label}
                cx={size / 2}
                cy={size / 2}
                r={radius}
                fill="none"
                stroke={seg.color}
                strokeWidth={stroke}
                strokeDasharray={`${length} ${circumference - length}`}
                strokeDashoffset={-offset}
              />
            );
            offset += length;
            return circle;
          })}
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-3xl font-bold">{centerValue}</span>
        <span className="text-xs text-ink/55">{centerLabel}</span>
      </div>
    </div>
  );
}

/** Single-value ring, used for group progress. */
export function Ring({ value, size = 96, label }) {
  const stroke = 9;
  const radius = (size - stroke) / 2;
  const circumference = 2 * Math.PI * radius;
  const dash = (Math.min(value, 100) / 100) * circumference;

  return (
    <div className="relative shrink-0" style={{ width: size, height: size }}>
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#ffffff40"
          strokeWidth={stroke}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#ffffff"
          strokeWidth={stroke}
          strokeLinecap="round"
          strokeDasharray={`${dash} ${circumference}`}
          style={{ transition: 'stroke-dasharray .6s ease' }}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-display text-xl font-bold">{value}%</span>
        {label && <span className="text-[10px] opacity-70">{label}</span>}
      </div>
    </div>
  );
}

/** Vertical bars, one per assignment. Values are percentages. */
export function ColumnChart({ data }) {
  return (
    <div className="flex h-56 items-end gap-3 pt-6">
      {data.map((item) => (
        <div
          key={item.id}
          className="flex h-full flex-1 flex-col items-center justify-end gap-2"
          title={`${item.title}: ${item.done}/${item.total} ${item.unit || "groups"}`}
        >
          <span className="text-xs font-semibold">{item.percent}%</span>
          <div className="flex w-full flex-1 items-end rounded-md bg-ink/5">
            <div
              className="w-full rounded-md bg-brand-500 transition-all
                         duration-700"
              style={{ height: `${Math.max(item.percent, 3)}%` }}
            />
          </div>
          <span className="line-clamp-2 h-8 text-center text-[11px]
                           leading-4 text-ink/60">
            {item.title}
          </span>
        </div>
      ))}
    </div>
  );
}
