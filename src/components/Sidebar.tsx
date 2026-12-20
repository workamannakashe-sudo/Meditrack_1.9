import {
  CalendarDays,
  FlaskConical,
  HelpCircle,
  History,
  Home,
  Settings,
  Stethoscope,
} from 'lucide-react';
import {I18N} from '../lib/i18n';
import {useAppStore} from '../store/useAppStore';
import type {PageId} from '../types';
import {FamilySidebarIllustration} from './DashboardIllustrations';

export function Sidebar() {
  const activePage = useAppStore((s) => s.activePage);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const setHelpModalOpen = useAppStore((s) => s.setHelpModalOpen);
  const lang = useAppStore((s) => s.prefs.language);
  const t = I18N[lang];

  const items: Array<{id: PageId; label: string; shortLabel: string; icon: typeof Home}> = [
    {id: 'today', label: lang === 'en' ? 'Home' : t.tabs.today, shortLabel: t.tabs.today, icon: Home},
    {
      id: 'schedule',
      label: lang === 'en' ? 'Medicine Schedule' : t.tabs.schedule,
      shortLabel: t.tabs.schedule,
      icon: CalendarDays,
    },
    {
      id: 'labs',
      label: lang === 'en' ? 'Lab Reports' : t.tabs.labs,
      shortLabel: t.tabs.labs,
      icon: FlaskConical,
    },
    {
      id: 'brief',
      label: lang === 'en' ? 'Doctor Visit Brief' : t.tabs.brief,
      shortLabel: t.tabs.brief,
      icon: Stethoscope,
    },
    {
      id: 'timeline',
      label: lang === 'en' ? 'Health Timeline' : t.tabs.timeline,
      shortLabel: t.tabs.timeline,
      icon: History,
    },
    {id: 'settings', label: t.tabs.settings, shortLabel: t.tabs.settings, icon: Settings},
  ];

  return (
    <>
      {/* Desktop floating deep-teal sidebar */}
      <aside className="no-print hidden lg:flex lg:w-[238px] lg:shrink-0 lg:flex-col lg:sticky lg:top-4 lg:h-[calc(100vh-2rem)]">
        <div className="mt-sidebar flex h-full flex-col justify-between overflow-y-auto rounded-[28px] py-5 px-3.5 text-white">
          <div>
            {/* Centered Logo Lockup */}
            <button
              type="button"
              onClick={() => setActivePage('today')}
              className="mb-5 flex w-full flex-col items-center gap-1.5 text-center focus-visible:outline-white"
            >
              <svg viewBox="0 0 64 56" className="h-11 w-11" aria-hidden="true" fill="none">
                <path
                  d="M32 51C32 51 6 35.4 6 17.8C6 9.8 12.2 4 19.6 4C24.8 4 29.4 6.8 32 11.2C34.6 6.8 39.2 4 44.4 4C51.8 4 58 9.8 58 17.8C58 35.4 32 51 32 51Z"
                  fill="#FFFFFF"
                />
                <path
                  d="M11 26H22L26 17L32 34L37 21L41 26H53"
                  stroke="#04686C"
                  strokeWidth="3.6"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              <div className="leading-tight">
                <div className="text-[19px] font-bold tracking-tight">MediTrack Lite</div>
                <div className="mt-0.5 text-[11px] font-medium tracking-wide text-[#9FE6DE]">
                  Track • Understand • Heal
                </div>
              </div>
            </button>

            {/* Navigation items */}
            <nav aria-label="Primary navigation" className="space-y-1">
              {items.map((item) => {
                const Icon = item.icon;
                const active = activePage === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActivePage(item.id)}
                    aria-current={active ? 'page' : undefined}
                    className={`flex min-h-[42px] w-full items-center gap-3 rounded-2xl px-3.5 text-[14px] transition-all whitespace-nowrap ${
                      active
                        ? 'mt-nav-active font-semibold text-white'
                        : 'font-medium text-white/85 hover:bg-white/10 hover:text-white'
                    }`}
                  >
                    <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                    <span className="truncate">{item.label}</span>
                  </button>
                );
              })}

              <button
                type="button"
                onClick={() => setHelpModalOpen(true)}
                className="flex min-h-[42px] w-full items-center gap-3 rounded-2xl px-3.5 text-[14px] font-medium text-white/85 transition-all hover:bg-white/10 hover:text-white whitespace-nowrap"
              >
                <HelpCircle className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                <span className="truncate">Help &amp; Support</span>
              </button>
            </nav>
          </div>

          {/* Bottom Family Illustration + Care Emblem Card */}
          <div className="mt-4 flex flex-col items-center">
            <FamilySidebarIllustration />
            <div className="-mt-1 w-full rounded-2xl bg-[#DDF4F0]/95 px-3 py-2.5 text-center text-[#053E44] shadow-sm">
              <p className="text-[12.5px] font-bold leading-snug">
                Your Health.
                <br />
                Our Priority <span aria-hidden="true" className="text-[#EF4444]">♥</span>
              </p>
            </div>
          </div>
        </div>
      </aside>

      {/* Mobile & tablet sticky bottom tab bar */}
      <nav
        aria-label="Mobile navigation"
        className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-40 border-t border-[var(--mt-border)] bg-[var(--mt-surface)]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)] shadow-[0_-6px_20px_-8px_rgba(7,64,72,0.12)]"
      >
        <div className="mx-auto grid max-w-3xl grid-cols-6 items-center px-1 sm:px-3">
          {items.map((item) => {
            const Icon = item.icon;
            const active = activePage === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActivePage(item.id)}
                aria-current={active ? 'page' : undefined}
                className={`flex min-h-[58px] sm:min-h-[64px] flex-col items-center justify-center gap-0.5 sm:gap-1 px-1 py-1.5 text-[10px] sm:text-[11px] font-semibold transition-colors ${
                  active
                    ? 'text-[#04686C] dark:text-[#7CE4E5]'
                    : 'text-[var(--mt-fg-muted)] hover:text-[var(--mt-fg)]'
                }`}
              >
                <span
                  className={`flex h-7 w-11 sm:w-12 items-center justify-center rounded-full transition-colors ${
                    active ? 'bg-[#D7F1EE] dark:bg-[#123B41]' : ''
                  }`}
                >
                  <Icon className="h-[18px] w-[18px] sm:h-5 sm:w-5 shrink-0" aria-hidden="true" />
                </span>
                <span className="max-w-full truncate leading-tight">{item.shortLabel}</span>
              </button>
            );
          })}
        </div>
      </nav>
    </>
  );
}
