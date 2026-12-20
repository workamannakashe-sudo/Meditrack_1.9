import {AlertOctagon, ArrowDown, ArrowUp, CheckCircle2} from 'lucide-react';
import {I18N} from '../lib/i18n';
import {useAppStore} from '../store/useAppStore';
import type {LabStatus} from '../types';

export function StatusChip({status, compact = false}: {status: LabStatus; compact?: boolean}) {
  const lang = useAppStore((s) => s.prefs.language);
  const c = I18N[lang].common;

  const config: Record<LabStatus, {label: string; icon: typeof CheckCircle2; classes: string}> = {
    Normal: {
      label: c.normal,
      icon: CheckCircle2,
      classes:
        'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
    },
    Low: {
      label: c.low,
      icon: ArrowDown,
      classes:
        'border-blue-300 bg-blue-50 text-blue-800 dark:border-blue-800 dark:bg-blue-950/60 dark:text-blue-200',
    },
    High: {
      label: c.high,
      icon: ArrowUp,
      classes:
        'border-orange-300 bg-orange-50 text-orange-800 dark:border-orange-800 dark:bg-orange-950/60 dark:text-orange-200',
    },
    Critical: {
      label: c.critical,
      icon: AlertOctagon,
      classes:
        'border-red-400 bg-red-100 text-red-900 dark:border-red-700 dark:bg-red-950/80 dark:text-red-100 font-bold',
    },
  };

  const item = config[status];
  const Icon = item.icon;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-lg border whitespace-nowrap ${
        compact ? 'px-1.5 py-0.5 text-[10px]' : 'px-2.5 py-1 text-xs'
      } font-semibold ${item.classes}`}
    >
      <Icon className={compact ? 'h-3 w-3 shrink-0' : 'h-3.5 w-3.5 shrink-0'} aria-hidden="true" />
      <span>{item.label}</span>
    </span>
  );
}
