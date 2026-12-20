import {MessageSquareText} from 'lucide-react';
import type {ConnectionInsight} from '../lib/insights';
import {I18N} from '../lib/i18n';
import {useAppStore} from '../store/useAppStore';

export function InsightsCard({
  insights,
  compact = false,
}: {
  insights: ConnectionInsight[];
  compact?: boolean;
}) {
  const lang = useAppStore((s) => s.prefs.language);
  const t = I18N[lang];

  if (insights.length === 0) return null;

  return (
    <section
      className={`${
        compact
          ? 'rounded-xl border border-slate-200 bg-slate-50 p-3 print-avoid-break'
          : 'mt-card rounded-2xl p-5'
      }`}
    >
      <div className="flex items-center gap-2">
        <MessageSquareText
          className={compact ? 'h-4 w-4 text-[#0F8B8D]' : 'h-5 w-5 text-[#0F8B8D]'}
          aria-hidden="true"
        />
        <h3 className={compact ? 'text-xs font-bold text-slate-900' : 'text-base font-semibold text-[var(--mt-fg)]'}>
          {t.labs.insightsTitle}
        </h3>
      </div>

      <ul className={compact ? 'mt-2 space-y-1.5' : 'mt-3 space-y-2.5'}>
        {insights.map((ins) => (
          <li
            key={ins.id}
            className={
              compact
                ? 'text-[11px] leading-snug text-slate-800'
                : 'rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 py-2.5 text-sm leading-relaxed text-[var(--mt-fg)]'
            }
          >
            <span className="font-semibold">{ins.title}: </span>
            <span>{ins.message}</span>
          </li>
        ))}
      </ul>

      <p
        className={
          compact
            ? 'mt-2 text-[10px] font-medium text-slate-600'
            : 'mt-3 text-xs font-medium text-[var(--mt-fg-muted)]'
        }
      >
        {t.labs.insightsDisclaimer}
      </p>
    </section>
  );
}
