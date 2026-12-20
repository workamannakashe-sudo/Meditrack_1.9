import {useMemo, useState} from 'react';
import {
  Bell,
  ChevronDown,
  FlaskConical,
  HeartPulse,
  HelpCircle,
  Package,
  Pill,
  Search,
  Share2,
  Volume2,
  X,
} from 'lucide-react';
import {getSlotsForDate, isLowStock, getRefillDaysLeft, toLocalDateKey} from '../lib/doses';
import {BIOMARKER_BY_ID, OFFLINE_FAQ_CHIPS} from '../lib/glossary';
import {I18N} from '../lib/i18n';
import {useActiveProfileData, useAppStore} from '../store/useAppStore';
import {ProfileAvatarIcon} from './DashboardIllustrations';

export function Header() {
  const prefs = useAppStore((s) => s.prefs);
  const dataset = useAppStore((s) => s.dataset);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const setActiveLabReportId = useAppStore((s) => s.setActiveLabReportId);
  const setDemoMode = useAppStore((s) => s.setDemoMode);
  const setActiveProfile = useAppStore((s) => s.setActiveProfile);
  const openAlarm = useAppStore((s) => s.openAlarm);
  const setHelpModalOpen = useAppStore((s) => s.setHelpModalOpen);
  const setShareModalOpen = useAppStore((s) => s.setShareModalOpen);
  const pd = useActiveProfileData();
  const t = I18N[prefs.language];

  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [bellOpen, setBellOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);

  const today = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(today);

  const overdueSlots = useMemo(
    () => getSlotsForDate(pd.medicines, pd.doseLogs, todayKey, today).filter((s) => s.isOverdue),
    [pd.medicines, pd.doseLogs, todayKey, today],
  );
  const lowStockMeds = useMemo(
    () => pd.medicines.filter((m) => m.status === 'active' && isLowStock(m)),
    [pd.medicines],
  );
  const alertCount = overdueSlots.length + lowStockMeds.length;

  const searchResults = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const results: Array<{
      id: string;
      kind: 'med' | 'lab' | 'faq';
      title: string;
      subtitle: string;
      onSelect: () => void;
    }> = [];

    for (const m of pd.medicines.filter((x) => x.status !== 'deleted')) {
      if (m.name.toLowerCase().includes(q) || m.dosage.toLowerCase().includes(q)) {
        results.push({
          id: `m_${m.id}`,
          kind: 'med',
          title: `${m.name} ${m.dosage}`,
          subtitle: `Schedule · ${m.timings.join(', ')} (${m.mealRelation} food)`,
          onSelect: () => setActivePage('schedule'),
        });
      }
    }

    for (const r of pd.labReports) {
      for (const p of r.parameters) {
        const label = BIOMARKER_BY_ID[p.id].text[prefs.language].name;
        if (label.toLowerCase().includes(q) || p.displayName.toLowerCase().includes(q)) {
          results.push({
            id: `l_${r.id}_${p.id}`,
            kind: 'lab',
            title: `${label}: ${p.value} ${p.unit} (${p.status})`,
            subtitle: `Lab Report · ${r.date}`,
            onSelect: () => {
              setActiveLabReportId(r.id);
              setActivePage('labs');
            },
          });
        }
      }
    }

    for (const faq of OFFLINE_FAQ_CHIPS) {
      const fq = faq.question[prefs.language] || faq.question.en;
      if (fq.toLowerCase().includes(q)) {
        results.push({
          id: `f_${faq.id}`,
          kind: 'faq',
          title: fq,
          subtitle: 'Lab Report FAQ',
          onSelect: () => setActivePage('labs'),
        });
      }
    }

    return results.slice(0, 6);
  }, [query, pd.medicines, pd.labReports, prefs.language, setActivePage, setActiveLabReportId]);

  return (
    <header className="no-print relative z-30 pb-2.5">
      <div className="flex flex-wrap items-center gap-2.5 sm:gap-3">
        {/* Mobile & tablet brand */}
        <button
          type="button"
          onClick={() => setActivePage('today')}
          className="flex items-center gap-2 lg:hidden shrink-0"
        >
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#04686C] text-white">
            <HeartPulse className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-bold text-[var(--mt-fg)]">{t.appName}</span>
        </button>

        {/* Search input: full-width second row on mobile (<sm), inline flexible on tablet/desktop */}
        <div className="relative order-last w-full sm:order-none sm:w-auto sm:flex-1 sm:min-w-[180px] max-w-xl">
          <div className="flex items-center rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3.5 shadow-sm focus-within:border-[#0D8E86]">
            <Search className="h-4 w-4 shrink-0 text-[var(--mt-fg-muted)]" aria-hidden="true" />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => window.setTimeout(() => setSearchFocused(false), 180)}
              placeholder="Search medicines, reports or questions..."
              aria-label="Search medicines, reports or questions"
              className="h-10 w-full bg-transparent px-2.5 text-sm text-[var(--mt-fg)] placeholder:text-[var(--mt-fg-muted)] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                aria-label="Clear search"
                className="text-[var(--mt-fg-muted)] hover:text-[var(--mt-fg)]"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          {searchFocused && query.trim().length > 0 && (
            <div className="absolute left-0 right-0 mt-1.5 rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface)] p-1.5 shadow-xl z-50">
              {searchResults.length === 0 ? (
                <p className="px-3 py-2 text-xs text-[var(--mt-fg-muted)]">
                  No matches found for &ldquo;{query}&rdquo;.
                </p>
              ) : (
                <ul className="divide-y divide-[var(--mt-border)]">
                  {searchResults.map((r) => (
                    <li key={r.id}>
                      <button
                        type="button"
                        onMouseDown={() => {
                          r.onSelect();
                          setQuery('');
                          setSearchFocused(false);
                        }}
                        className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs hover:bg-[var(--mt-surface-muted)]"
                      >
                        {r.kind === 'med' ? (
                          <Pill className="h-4 w-4 text-[#0D8E86] shrink-0" />
                        ) : r.kind === 'lab' ? (
                          <FlaskConical className="h-4 w-4 text-purple-500 shrink-0" />
                        ) : (
                          <HelpCircle className="h-4 w-4 text-blue-500 shrink-0" />
                        )}
                        <span className="min-w-0">
                          <span className="block truncate font-semibold text-[var(--mt-fg)]">{r.title}</span>
                          <span className="block truncate text-[11px] text-[var(--mt-fg-muted)]">{r.subtitle}</span>
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Right controls: Demo switch, Bell alerts, Profile switcher */}
        <div className="ml-auto flex items-center gap-2 shrink-0">
          <button
            type="button"
            role="switch"
            aria-checked={prefs.demoMode}
            onClick={() => setDemoMode(!prefs.demoMode)}
            className="flex min-h-[38px] items-center gap-2 rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3 text-xs font-semibold text-[var(--mt-fg)] shadow-sm transition-colors hover:border-[#0D8E86] whitespace-nowrap"
          >
            <span className="hidden sm:inline">{t.demoMode}</span>
            <span className="sm:hidden">Demo</span>
            <span
              className={`inline-flex h-4.5 w-8 items-center rounded-full p-0.5 transition-colors ${
                prefs.demoMode ? 'bg-[#00A884] justify-end' : 'bg-slate-300 dark:bg-slate-600 justify-start'
              }`}
              aria-hidden="true"
            >
              <span className="h-3.5 w-3.5 rounded-full bg-white shadow-sm" />
            </span>
          </button>

          {/* Mobile & tablet Help & Support trigger */}
          <button
            type="button"
            onClick={() => setHelpModalOpen(true)}
            aria-label="Help and Support"
            className="flex lg:hidden h-10 w-10 items-center justify-center rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface)] text-[var(--mt-fg)] shadow-sm transition-colors hover:border-[#0D8E86]"
          >
            <HelpCircle className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          {/* Quick Share Past Report trigger */}
          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            aria-label="Share past health report"
            title="Share past health report"
            className="flex h-10 w-10 items-center justify-center rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface)] text-[var(--mt-fg)] shadow-sm transition-colors hover:border-[#0D8E86]"
          >
            <Share2 className="h-[18px] w-[18px]" aria-hidden="true" />
          </button>

          {/* Notification Bell Popover */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setBellOpen((v) => !v);
                setProfileOpen(false);
              }}
              aria-label={`Alerts (${alertCount})`}
              aria-expanded={bellOpen}
              className="relative flex h-10 w-10 items-center justify-center rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface)] text-[var(--mt-fg)] shadow-sm transition-colors hover:border-[#0D8E86]"
            >
              <Bell className="h-[18px] w-[18px]" aria-hidden="true" />
              {alertCount > 0 && (
                <span className="absolute -right-0.5 -top-0.5 flex h-4.5 min-w-[18px] items-center justify-center rounded-full bg-[#EF4444] px-1 text-[10px] font-bold text-white shadow-sm tabular-nums">
                  {alertCount}
                </span>
              )}
            </button>

            {bellOpen && (
              <div className="absolute right-0 mt-2 w-[min(18rem,calc(100vw-1.5rem))] rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface)] p-3 shadow-xl z-50">
                <div className="mb-2 flex items-center justify-between">
                  <p className="text-xs font-bold text-[var(--mt-fg)]">Reminders &amp; Alerts</p>
                  <button
                    type="button"
                    onClick={() => {
                      setBellOpen(false);
                      openAlarm('night', true);
                    }}
                    className="inline-flex items-center gap-1 rounded-full bg-[#E3F5F3] px-2.5 py-1 text-[11px] font-semibold text-[#04686C] hover:bg-[#CDECE8] dark:bg-[#103238] dark:text-[#7CE4E5]"
                  >
                    <Volume2 className="h-3 w-3" />
                    Test alarm
                  </button>
                </div>

                {alertCount === 0 ? (
                  <p className="text-xs text-[var(--mt-fg-muted)] py-2">
                    No overdue doses or low-stock warnings right now.
                  </p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {overdueSlots.map((s) => (
                      <li
                        key={s.key}
                        className="flex items-start gap-2 rounded-xl bg-red-50/80 px-2.5 py-2 text-red-900 dark:bg-red-950/50 dark:text-red-200"
                      >
                        <Pill className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                        <span>
                          <strong>Overdue:</strong> {s.medicine.name} {s.medicine.dosage} ({s.timing})
                        </span>
                      </li>
                    ))}
                    {lowStockMeds.map((m) => (
                      <li
                        key={m.id}
                        className="flex items-start gap-2 rounded-xl bg-amber-50/80 px-2.5 py-2 text-amber-950 dark:bg-amber-950/50 dark:text-amber-200"
                      >
                        <Package className="h-3.5 w-3.5 mt-0.5 shrink-0" />
                        <span>
                          <strong>Low stock:</strong> {m.name} ({getRefillDaysLeft(m) ?? 0} days left)
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Profile Dropdown Pill */}
          <div className="relative">
            <button
              type="button"
              onClick={() => {
                setProfileOpen((v) => !v);
                setBellOpen(false);
              }}
              aria-label={`Profile: ${pd.profile.name}`}
              aria-expanded={profileOpen}
              className="flex h-10 items-center gap-2 rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface)] pl-1 pr-2.5 shadow-sm transition-colors hover:border-[#0D8E86]"
            >
              <ProfileAvatarIcon />
              <span className="hidden md:inline max-w-[120px] truncate text-xs font-semibold text-[var(--mt-fg)]">
                {pd.profile.name}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[var(--mt-fg-muted)]" aria-hidden="true" />
            </button>

            {profileOpen && (
              <div
                className="absolute right-0 mt-2 w-56 rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface)] p-2 shadow-xl z-50"
                onMouseLeave={() => setProfileOpen(false)}
              >
                <div className="px-3 py-1.5">
                  <p className="text-xs font-bold text-[var(--mt-fg)]">{pd.profile.name}</p>
                  <p className="text-[11px] text-[var(--mt-fg-muted)]">
                    {pd.profile.age} yrs · {pd.profile.sex}
                  </p>
                </div>
                {dataset.profiles.length > 1 && (
                  <div className="my-1 border-t border-[var(--mt-border)] pt-1 space-y-0.5">
                    {dataset.profiles.map((p) => (
                      <button
                        key={p.profile.id}
                        type="button"
                        onClick={() => {
                          setActiveProfile(p.profile.id);
                          setProfileOpen(false);
                        }}
                        className={`w-full rounded-xl px-3 py-2 text-left text-xs font-medium ${
                          p.profile.id === prefs.activeProfileId
                            ? 'bg-[var(--mt-accent-soft)] text-[#04686C] dark:text-[#7CE4E5]'
                            : 'hover:bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
                        }`}
                      >
                        {p.profile.name} ({p.profile.relation})
                      </button>
                    ))}
                  </div>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setActivePage('settings');
                    setProfileOpen(false);
                  }}
                  className="mt-1 w-full rounded-xl border-t border-[var(--mt-border)] px-3 py-2 text-left text-xs font-semibold text-[var(--mt-fg)] hover:bg-[var(--mt-surface-muted)]"
                >
                  {t.tabs.settings}
                </button>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
