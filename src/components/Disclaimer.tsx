import {Globe, HeartPulse, Info, Moon, ShieldCheck, Sun} from 'lucide-react';
import {I18N} from '../lib/i18n';
import {useAppStore} from '../store/useAppStore';
import type {Language, TextScale} from '../types';

export function Disclaimer({compact = false}: {compact?: boolean}) {
  const prefs = useAppStore((s) => s.prefs);
  const setTextScale = useAppStore((s) => s.setTextScale);
  const setTheme = useAppStore((s) => s.setTheme);
  const setLanguage = useAppStore((s) => s.setLanguage);

  if (compact) {
    return (
      <footer className="mt-3 border-t border-slate-200 pt-2 text-[10px] leading-snug text-slate-600">
        <p>{I18N[prefs.language].disclaimer}</p>
      </footer>
    );
  }

  const scales: Array<{value: TextScale; label: string}> = [
    {value: 100, label: 'A-'},
    {value: 125, label: 'A'},
    {value: 150, label: 'A+'},
  ];

  return (
    <footer className="no-print mt-5 space-y-2 pb-[calc(5.25rem+env(safe-area-inset-bottom))] lg:pb-2">
      {/* Compact v5 utility bar */}
      <div className="mt-card flex flex-wrap items-center justify-between gap-2 rounded-2xl px-4 py-2 text-xs text-[var(--mt-fg-muted)]">
        <div className="flex items-center gap-2 whitespace-nowrap">
          <ShieldCheck className="h-4 w-4 text-[#0D8E86]" aria-hidden="true" />
          <span className="font-semibold text-[var(--mt-fg)]">MediTrack Lite</span>
          <span className="hidden sm:inline opacity-70">v5.0 · Secure &amp; Private</span>
        </div>

        <div className="hidden xl:flex items-center gap-1.5 font-semibold text-[#04686C] dark:text-[#7CE4E5]">
          <HeartPulse className="h-4 w-4 text-[#0D9488]" aria-hidden="true" />
          <span>A Healthier You, A Happier You</span>
        </div>

        <div className="flex items-center gap-2 ml-auto sm:ml-0">
          <div
            role="group"
            aria-label="Text size"
            className="flex items-center rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-0.5"
          >
            {scales.map((sc) => (
              <button
                key={sc.value}
                type="button"
                onClick={() => setTextScale(sc.value)}
                aria-pressed={prefs.textScale === sc.value}
                className={`min-h-[26px] rounded-full px-2 text-[11px] font-bold transition-colors ${
                  prefs.textScale === sc.value
                    ? 'bg-[#04686C] text-white'
                    : 'text-[var(--mt-fg-muted)] hover:text-[var(--mt-fg)]'
                }`}
              >
                {sc.label}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setTheme(prefs.theme === 'dark' ? 'light' : 'dark')}
            aria-label={prefs.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
            className="flex h-7 w-7 items-center justify-center rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)] hover:border-[#0D8E86]"
          >
            {prefs.theme === 'dark' ? <Sun className="h-3.5 w-3.5" /> : <Moon className="h-3.5 w-3.5" />}
          </button>

          <label className="flex items-center gap-1 rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-2 py-0.5">
            <Globe className="h-3.5 w-3.5 text-[#0D8E86]" aria-hidden="true" />
            <span className="sr-only">Language</span>
            <select
              value={prefs.language}
              onChange={(e) => setLanguage(e.target.value as Language)}
              className="bg-transparent text-[11px] font-semibold text-[var(--mt-fg)] focus:outline-none"
            >
              <option value="en">English</option>
              <option value="hi">हिन्दी</option>
              <option value="mr">मराठी</option>
            </select>
          </label>
        </div>
      </div>

      {/* Mandatory clinical disclaimer */}
      <div className="flex items-start gap-2 px-2 text-[11px] leading-snug text-[var(--mt-fg-muted)] sm:items-center sm:justify-center sm:text-center">
        <Info className="h-3.5 w-3.5 shrink-0 text-[#0D8E86] mt-0.5 sm:mt-0" aria-hidden="true" />
        <p>{I18N[prefs.language].disclaimer}</p>
      </div>
    </footer>
  );
}
