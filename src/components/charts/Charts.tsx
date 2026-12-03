import React, { useState } from 'react';

interface RevenuePoint {
  label: string;
  val: number;
  target?: number;
  filled?: boolean;
}

export const InteractiveBarChart: React.FC<{
  data: RevenuePoint[];
  height?: number;
  currency?: string;
}> = ({ data, height = 176, currency = 'MAD' }) => {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const maxVal = Math.max(...data.map((d) => Math.max(d.val, d.target ?? 0)), 1);

  return (
    <div className="relative select-none">
      <div className="flex items-end gap-2 sm:gap-3" style={{ height }}>
        {data.map((item, idx) => {
          const pct = Math.max(8, Math.round((item.val / maxVal) * 100));
          const targetPct = item.target
            ? Math.round((item.target / maxVal) * 100)
            : null;
          const isHovered = hoveredIdx === idx;
          const isHighlight = item.filled || isHovered;

          return (
            <div
              key={item.label}
              className="group relative flex h-full flex-1 flex-col items-center justify-end gap-2"
              onMouseEnter={() => setHoveredIdx(idx)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {isHovered && (
                <div
                  className="pointer-events-none absolute -top-11 z-20 rounded-lg bg-[var(--bg-invert)] px-2.5 py-1.5 text-[11px] font-medium whitespace-nowrap text-[var(--text-invert)] shadow-lg"
                >
                  <div className="font-semibold">
                    {item.val.toLocaleString('fr-FR')} {currency}
                  </div>
                  {item.target && (
                    <div className="text-[10px] opacity-75">
                      Obj. {item.target.toLocaleString('fr-FR')}
                    </div>
                  )}
                </div>
              )}

              <div className="relative flex w-full flex-1 items-end justify-center">
                {targetPct !== null && (
                  <div
                    className="pointer-events-none absolute right-0 left-0 border-t border-dashed border-[var(--border-strong)]"
                    style={{ bottom: `${targetPct}%` }}
                  />
                )}
                <div
                  className={`w-full max-w-[34px] rounded-t-lg transition-all duration-300 ${
                    isHighlight
                      ? 'bg-[var(--bg-invert)]'
                      : 'bg-[var(--bg-surface-muted)] group-hover:bg-[var(--border-strong)]'
                  }`}
                  style={{ height: `${pct}%` }}
                />
              </div>

              <span
                className={`text-[10.5px] transition ${
                  isHighlight
                    ? 'font-semibold text-[var(--text-primary)]'
                    : 'text-[var(--text-muted)]'
                }`}
              >
                {item.label}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

interface DonutSlice {
  label: string;
  pct: number;
  color: string;
  amount?: string;
}

export const InteractiveDonutChart: React.FC<{
  slices: DonutSlice[];
  centerLabel?: string;
  centerValue?: string;
}> = ({ slices, centerLabel = 'Total', centerValue = '100%' }) => {
  const [activeIdx, setActiveIdx] = useState<number | null>(null);
  const radius = 42;
  const circumference = 2 * Math.PI * radius;

  let cumulativePct = 0;
  const segments = slices.map((s) => {
    const dashLength = (s.pct / 100) * circumference;
    const offset = -(cumulativePct / 100) * circumference;
    cumulativePct += s.pct;
    return { ...s, dashLength, offset };
  });

  const activeSlice = activeIdx !== null ? slices[activeIdx] : null;

  return (
    <div className="flex flex-col items-center gap-5 sm:flex-row">
      <div className="relative flex shrink-0 items-center justify-center">
        <svg width="118" height="118" viewBox="0 0 118 118">
          <circle
            cx="59"
            cy="59"
            r={radius}
            fill="none"
            stroke="var(--bg-surface-muted)"
            strokeWidth="12"
          />
          {segments.map((seg, i) => (
            <circle
              key={seg.label}
              cx="59"
              cy="59"
              r={radius}
              fill="none"
              stroke={seg.color}
              strokeWidth={activeIdx === i ? '15' : '12'}
              strokeDasharray={`${seg.dashLength} ${circumference}`}
              strokeDashoffset={seg.offset}
              transform="rotate(-90 59 59)"
              className="cursor-pointer transition-all duration-200"
              onMouseEnter={() => setActiveIdx(i)}
              onMouseLeave={() => setActiveIdx(null)}
            />
          ))}
        </svg>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className="font-editorial text-lg font-bold leading-none text-[var(--text-primary)]">
            {activeSlice ? `${activeSlice.pct}%` : centerValue}
          </span>
          <span className="mt-1 max-w-[68px] truncate text-[10px] text-[var(--text-muted)]">
            {activeSlice ? activeSlice.label : centerLabel}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 space-y-2">
        {slices.map((s, i) => (
          <div
            key={s.label}
            onMouseEnter={() => setActiveIdx(i)}
            onMouseLeave={() => setActiveIdx(null)}
            className={`flex cursor-pointer items-center gap-2.5 rounded-lg px-2 py-1 text-xs transition ${
              activeIdx === i ? 'bg-[var(--bg-surface-muted)]' : ''
            }`}
          >
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            <span className="flex-1 truncate text-[var(--text-secondary)]">
              {s.label}
            </span>
            {s.amount && (
              <span className="hidden text-[11px] text-[var(--text-muted)] sm:inline">
                {s.amount}
              </span>
            )}
            <span className="font-code text-[11.5px] font-semibold text-[var(--text-primary)]">
              {s.pct}%
            </span>
          </div>
        ))}
      </div>
    </div>
  );
};
