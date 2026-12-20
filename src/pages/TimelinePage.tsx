import {useMemo, useState, type FormEvent} from 'react';
import {ArrowDownUp, Clock, Plus, Share2, Trash2} from 'lucide-react';
import {EmptyState} from '../components/EmptyState';
import {
  computePeriodAdherence,
  getLocalOffsetDateKey,
  toLocalDateKey,
} from '../lib/doses';
import {I18N} from '../lib/i18n';
import {buildTimelineItems, type TimelineItemKind} from '../lib/timeline';
import {useActiveProfileData, useAppStore} from '../store/useAppStore';

type FilterMode = 'all' | 'doses' | 'labs' | 'notes';
type RangeMode = '7' | '30' | 'all';

export function TimelinePage() {
  const prefs = useAppStore((s) => s.prefs);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const setActiveLabReportId = useAppStore((s) => s.setActiveLabReportId);
  const addManualNote = useAppStore((s) => s.addManualNote);
  const deleteManualNote = useAppStore((s) => s.deleteManualNote);
  const setShareModalOpen = useAppStore((s) => s.setShareModalOpen);
  const pd = useActiveProfileData();
  const t = I18N[prefs.language];

  const [filter, setFilter] = useState<FilterMode>('all');
  const [range, setRange] = useState<RangeMode>('30');
  const [newestFirst, setNewestFirst] = useState(true);
  const [noteText, setNoteText] = useState('');

  const today = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(today);

  const weeklyStrip = useMemo(
    () => computePeriodAdherence(pd.medicines, pd.doseLogs, 7, today, true).days,
    [pd.medicines, pd.doseLogs, today],
  );
  const labDatesSet = useMemo(() => new Set(pd.labReports.map((r) => r.date)), [pd.labReports]);

  const allItems = useMemo(
    () =>
      buildTimelineItems(
        pd.medicines,
        pd.doseLogs,
        pd.labReports,
        pd.doctorBriefs,
        pd.manualNotes,
        pd.medicineEvents,
      ),
    [
      pd.medicines,
      pd.doseLogs,
      pd.labReports,
      pd.doctorBriefs,
      pd.manualNotes,
      pd.medicineEvents,
    ],
  );

  const filteredItems = useMemo(() => {
    const minDate =
      range === 'all' ? '0000-01-01' : getLocalOffsetDateKey(-Number(range), today);

    const list = allItems.filter((item) => {
      if (item.date < minDate) return false;
      if (filter === 'doses') return item.kind === 'taken' || item.kind === 'missed';
      if (filter === 'labs') return item.kind === 'lab';
      if (filter === 'notes') return item.kind === 'note';
      return true;
    });

    list.sort((a, b) => {
      const cmp = a.date.localeCompare(b.date) || a.timestamp.localeCompare(b.timestamp);
      return newestFirst ? -cmp : cmp;
    });
    return list;
  }, [allItems, filter, range, newestFirst, today]);

  const groupedByDate = useMemo(() => {
    const groups: Array<{date: string; items: typeof filteredItems}> = [];
    for (const item of filteredItems) {
      const last = groups[groups.length - 1];
      if (last && last.date === item.date) {
        last.items.push(item);
      } else {
        groups.push({date: item.date, items: [item]});
      }
    }
    return groups;
  }, [filteredItems]);

  const handleAddNote = (e: FormEvent) => {
    e.preventDefault();
    if (!noteText.trim()) return;
    addManualNote(noteText);
    setNoteText('');
  };

  const dotColor: Record<TimelineItemKind, string> = {
    medicine: 'bg-blue-600',
    taken: 'bg-emerald-600',
    missed: 'bg-red-600',
    lab: 'bg-purple-600',
    brief: 'bg-[#0F8B8D]',
    note: 'bg-slate-500',
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--mt-fg)]">
          {t.timeline.title}
        </h1>
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="inline-flex min-h-[40px] w-fit items-center gap-2 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3.5 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
          >
            <Share2 className="h-3.5 w-3.5 text-[#0F8B8D]" aria-hidden="true" />
            <span>Share Report</span>
          </button>
          <button
            type="button"
            onClick={() => setNewestFirst((v) => !v)}
            className="inline-flex min-h-[40px] w-fit items-center gap-2 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3.5 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
          >
            <ArrowDownUp className="h-3.5 w-3.5" aria-hidden="true" />
            <span>{newestFirst ? t.timeline.newestFirst : t.timeline.oldestFirst}</span>
          </button>
        </div>
      </div>

      {/* Weekly adherence strip aligned with lab dates */}
      {weeklyStrip.some((d) => d.scheduled > 0) && (
        <section className="mt-card rounded-2xl p-4">
          <p className="mb-3 text-xs font-semibold text-[var(--mt-fg-muted)]">
            {t.timeline.weeklyAdherence}
          </p>
          <div className="grid grid-cols-7 gap-2">
            {weeklyStrip.map((day) => {
              const hasLab = labDatesSet.has(day.date);
              return (
                <div key={day.date} className="flex flex-col items-center gap-1.5">
                  <div className="relative flex h-16 w-full max-w-[40px] items-end overflow-hidden rounded-lg bg-slate-200 dark:bg-slate-800">
                    <div
                      className="w-full rounded-t-md bg-[#0F8B8D] transition-all"
                      style={{height: `${day.percent}%`}}
                    />
                  </div>
                  <span className="text-[11px] font-medium tabular-nums text-[var(--mt-fg)]">
                    {day.percent}%
                  </span>
                  <span className="text-[10px] text-[var(--mt-fg-muted)]">
                    {day.label}
                    {hasLab ? ' · Lab' : ''}
                  </span>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Filters & date range */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter timeline">
          {([
            {id: 'all', label: t.timeline.all},
            {id: 'doses', label: t.timeline.doses},
            {id: 'labs', label: t.tabs.labs},
            {id: 'notes', label: t.timeline.notes},
          ] as Array<{id: FilterMode; label: string}>).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              aria-pressed={filter === f.id}
              className={`min-h-[38px] rounded-xl border px-3.5 text-xs font-semibold transition-colors ${
                filter === f.id
                  ? 'border-[#0F8B8D] bg-[#0F8B8D] text-white'
                  : 'border-[var(--mt-border)] bg-[var(--mt-surface)] text-[var(--mt-fg)]'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-1.5" role="group" aria-label="Date range">
          {([
            {id: '7', label: '7 days'},
            {id: '30', label: '30 days'},
            {id: 'all', label: t.timeline.all},
          ] as Array<{id: RangeMode; label: string}>).map((r) => (
            <button
              key={r.id}
              type="button"
              onClick={() => setRange(r.id)}
              aria-pressed={range === r.id}
              className={`min-h-[36px] rounded-lg border px-2.5 text-xs font-medium transition-colors ${
                range === r.id
                  ? 'border-[#0F8B8D] bg-[#E5F3F3] text-[#0B6E70] dark:bg-[#102F35] dark:text-[#7CE4E5]'
                  : 'border-[var(--mt-border)] bg-[var(--mt-surface)] text-[var(--mt-fg-muted)]'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      </div>

      {/* Add personal note form */}
      <form onSubmit={handleAddNote} className="mt-card flex gap-2 rounded-2xl p-3.5">
        <input
          type="text"
          value={noteText}
          onChange={(e) => setNoteText(e.target.value)}
          placeholder={t.timeline.notePlaceholder}
          className="min-h-[44px] flex-1 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 text-sm text-[var(--mt-fg)]"
        />
        <button
          type="submit"
          disabled={!noteText.trim()}
          className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F8B8D] px-4 text-sm font-semibold text-white hover:bg-[#0B6E70] disabled:opacity-60 shrink-0"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          <span className="hidden sm:inline">{t.timeline.addNote}</span>
        </button>
      </form>

      {/* Feed */}
      {groupedByDate.length === 0 ? (
        <EmptyState
          icon={Clock}
          title={t.timeline.emptyTitle}
          description={t.timeline.emptyDesc}
        />
      ) : (
        <div className="space-y-6">
          {groupedByDate.map((group) => (
            <section key={group.date}>
              <h2 className="mb-3 text-sm font-bold tabular-nums text-[var(--mt-fg-muted)]">
                {group.date === todayKey ? `Today · ${group.date}` : group.date}
              </h2>
              <div className="relative space-y-2.5 border-l-2 border-[var(--mt-border)] pl-5">
                {group.items.map((item) => {
                  const isLab = item.kind === 'lab' && item.labReportId;
                  return (
                    <div key={item.id} className="relative">
                      <span
                        className={`absolute -left-[27px] top-4 h-3 w-3 rounded-full ring-4 ring-[var(--mt-bg)] ${dotColor[item.kind]}`}
                        aria-hidden="true"
                      />
                      <div
                        className={`mt-card flex items-start justify-between gap-3 rounded-2xl p-4 ${
                          isLab ? 'cursor-pointer hover:border-[#0F8B8D]' : ''
                        }`}
                        onClick={
                          isLab
                            ? () => {
                                setActiveLabReportId(item.labReportId!);
                                setActivePage('labs');
                              }
                            : undefined
                        }
                        role={isLab ? 'button' : undefined}
                        tabIndex={isLab ? 0 : undefined}
                        onKeyDown={
                          isLab
                            ? (e) => {
                                if (e.key === 'Enter' || e.key === ' ') {
                                  e.preventDefault();
                                  setActiveLabReportId(item.labReportId!);
                                  setActivePage('labs');
                                }
                              }
                            : undefined
                        }
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[var(--mt-fg)]">{item.title}</p>
                          <p className="mt-0.5 text-xs leading-relaxed text-[var(--mt-fg-muted)]">
                            {item.subtitle}
                          </p>
                        </div>
                        {item.kind === 'note' && (
                          <button
                            type="button"
                            aria-label="Delete note"
                            onClick={(e) => {
                              e.stopPropagation();
                              deleteManualNote(item.id.replace('note_', ''));
                            }}
                            className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-[var(--mt-fg-muted)] hover:bg-red-50 hover:text-red-700"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
