import {AlertTriangle, CheckCircle2, Cpu, Sparkles} from 'lucide-react';
import {I18N} from '../lib/i18n';
import {useAppStore} from '../store/useAppStore';

interface EngineBadgeProps {
  engineLabel: 'Rule-based' | 'Rule-based (offline)' | 'AI-enhanced (Gemini)';
  verified: boolean;
}

export function EngineBadge({engineLabel, verified}: EngineBadgeProps) {
  const lang = useAppStore((s) => s.prefs.language);
  const t = I18N[lang];
  const isAi = engineLabel === 'AI-enhanced (Gemini)';

  return (
    <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
      <span
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 whitespace-nowrap ${
          isAi
            ? 'border-[#0F8B8D]/40 bg-[#E5F3F3] text-[#0B6E70] dark:border-[#22B0B2]/40 dark:bg-[#102F35] dark:text-[#7CE4E5]'
            : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
        }`}
      >
        {isAi ? (
          <Sparkles className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <Cpu className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{engineLabel}</span>
      </span>

      <span
        className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 whitespace-nowrap ${
          verified
            ? 'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200'
            : 'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200'
        }`}
      >
        {verified ? (
          <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        ) : (
          <AlertTriangle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        )}
        <span>{verified ? t.labs.verifiedByRules : t.labs.checkOriginal}</span>
      </span>
    </div>
  );
}
