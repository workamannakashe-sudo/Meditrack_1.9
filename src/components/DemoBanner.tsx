import {Info} from 'lucide-react';
import {I18N} from '../lib/i18n';
import {useAppStore} from '../store/useAppStore';

export function DemoBanner() {
  const demoMode = useAppStore((s) => s.prefs.demoMode);
  const userName = useAppStore((s) => s.prefs.userName);
  const lang = useAppStore((s) => s.prefs.language);
  if (!demoMode) return null;

  return (
    <div
      role="status"
      className="no-print mb-2 rounded-2xl border border-amber-300/80 bg-amber-50/90 text-amber-950 shadow-sm dark:border-amber-800 dark:bg-amber-950/70 dark:text-amber-100"
    >
      <div className="flex items-center justify-center gap-2 px-4 py-1.5 text-center text-xs font-medium">
        <Info className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span>
          {userName ? `Hi ${userName} · ` : ''}
          {I18N[lang].demoBanner}
        </span>
      </div>
    </div>
  );
}
