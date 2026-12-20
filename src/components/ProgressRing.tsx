import {Check} from 'lucide-react';

interface ProgressRingProps {
  value: number; // 0 to 100
  size?: number;
  strokeWidth?: number;
  label?: string;
  sublabel?: string;
  showCheck?: boolean;
  checkPosition?: 'top' | 'bottom';
}

export function ProgressRing({
  value,
  size = 152,
  strokeWidth = 11,
  label,
  sublabel,
  showCheck = false,
  checkPosition = 'top',
}: ProgressRingProps) {
  const clamped = Math.max(0, Math.min(100, value));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative inline-flex items-center justify-center shrink-0"
      style={{width: size, height: size}}
    >
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${size} ${size}`}
        className="-rotate-90"
        role="progressbar"
        aria-valuenow={Math.round(clamped)}
        aria-valuemin={0}
        aria-valuemax={100}
      >
        <defs>
          <linearGradient id="mtRingGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#16C784" />
            <stop offset="100%" stopColor="#4CE0A8" />
          </linearGradient>
        </defs>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="currentColor"
          strokeWidth={strokeWidth}
          className="text-emerald-100/90 dark:text-slate-800"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#mtRingGrad)"
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
          style={{transition: 'stroke-dashoffset 450ms cubic-bezier(0.16, 1, 0.3, 1)'}}
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3">
        {showCheck && checkPosition === 'top' && (
          <span className="mb-1 flex h-6 w-6 items-center justify-center rounded-full bg-[#12B76A] text-white">
            <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
          </span>
        )}
        <span className="text-[28px] font-extrabold tracking-tight tabular-nums text-[var(--mt-fg)] leading-none">
          {label ?? `${Math.round(clamped)}%`}
        </span>
        {sublabel && (
          <span className="mt-1 text-[11px] font-semibold text-[var(--mt-fg-muted)] leading-tight whitespace-pre-line">
            {sublabel}
          </span>
        )}
        {showCheck && checkPosition === 'bottom' && (
          <span className="mt-1.5 flex h-5 w-5 items-center justify-center rounded-full bg-[#12B76A] text-white">
            <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
          </span>
        )}
      </div>
    </div>
  );
}
