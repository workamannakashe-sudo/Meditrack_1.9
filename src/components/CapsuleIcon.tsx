type CapsuleTone = 'blue' | 'pink' | 'sky' | 'purple';

const PALETTES: Record<CapsuleTone, {top: string; bottom: string; highlight: string}> = {
  blue: {top: '#3B82F6', bottom: '#93C5FD', highlight: '#DBEAFE'},
  pink: {top: '#FB7185', bottom: '#FECDD3', highlight: '#FFF1F2'},
  sky: {top: '#38BDF8', bottom: '#BAE6FD', highlight: '#E0F2FE'},
  purple: {top: '#9333EA', bottom: '#D8B4FE', highlight: '#F3E8FF'},
};

export function CapsuleIcon({tone}: {tone: CapsuleTone}) {
  const c = PALETTES[tone];
  const gid = `cap_${tone}`;

  return (
    <svg viewBox="0 0 64 64" className="h-12 w-12 shrink-0" aria-hidden="true">
      <defs>
        <linearGradient id={`${gid}_a`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c.top} />
          <stop offset="100%" stopColor={c.bottom} />
        </linearGradient>
      </defs>
      <g transform="rotate(-42 32 32)">
        {/* Shadow */}
        <rect x="13" y="23" width="38" height="22" rx="11" fill="rgba(15,23,42,0.10)" />
        {/* Lower half */}
        <rect x="12" y="20" width="40" height="22" rx="11" fill="#F8FAFC" stroke={c.bottom} strokeWidth="1" />
        {/* Colored half */}
        <path
          d="M12 31C12 24.92 16.92 20 23 20H33V42H23C16.92 42 12 37.08 12 31Z"
          fill={`url(#${gid}_a)`}
        />
        {/* Gloss reflection */}
        <rect x="18" y="24" width="24" height="4.5" rx="2.25" fill={c.highlight} opacity="0.72" />
      </g>
    </svg>
  );
}

export function getCapsuleTone(index: number): CapsuleTone {
  const tones: CapsuleTone[] = ['blue', 'pink', 'sky', 'purple'];
  return tones[index % tones.length];
}
