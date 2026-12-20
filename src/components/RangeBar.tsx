import type {LabStatus} from '../types';

interface RangeBarProps {
  value: number;
  refLow: number | null;
  refHigh: number | null;
  status: LabStatus;
}

export function RangeBar({value, refLow, refHigh, status}: RangeBarProps) {
  const low = refLow ?? 0;
  const high = refHigh ?? Math.max(low * 2.2, value * 1.4, 100);
  const span = Math.max(high - low, 1);
  const minBound = Math.max(0, low - span * 0.45);
  const maxBound = high + span * 0.45;
  const totalSpan = Math.max(maxBound - minBound, 1);

  const zoneLeftPct = Math.max(0, Math.min(100, ((low - minBound) / totalSpan) * 100));
  const zoneRightPct = Math.max(zoneLeftPct, Math.min(100, ((high - minBound) / totalSpan) * 100));
  const markerPct = Math.max(2, Math.min(98, ((value - minBound) / totalSpan) * 100));

  const markerColor =
    status === 'Normal'
      ? 'bg-emerald-600'
      : status === 'Low'
        ? 'bg-blue-600'
        : status === 'High'
          ? 'bg-orange-600'
          : 'bg-red-700';

  return (
    <div
      className="relative h-3 w-full min-w-[96px] max-w-[160px] rounded-full bg-slate-200 dark:bg-slate-800"
      role="img"
      aria-label={`Value marker positioned as ${status}`}
    >
      {/* Shaded normal reference zone */}
      <div
        className="absolute top-0 bottom-0 rounded-full bg-emerald-500/35 dark:bg-emerald-400/30"
        style={{
          left: `${zoneLeftPct}%`,
          width: `${Math.max(4, zoneRightPct - zoneLeftPct)}%`,
        }}
      />
      {/* Value marker */}
      <div
        className={`absolute top-1/2 h-4 w-2 -translate-x-1/2 -translate-y-1/2 rounded-sm ring-2 ring-white dark:ring-slate-900 ${markerColor}`}
        style={{left: `${markerPct}%`}}
      />
    </div>
  );
}
