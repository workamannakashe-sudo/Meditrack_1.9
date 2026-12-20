import {useMemo, useState} from 'react';
import {
  AlertOctagon,
  BookmarkCheck,
  Copy,
  MessageCircle,
  Printer,
  Share2,
} from 'lucide-react';
import {Bar, BarChart, ResponsiveContainer, XAxis, YAxis} from 'recharts';
import {Disclaimer} from '../components/Disclaimer';
import {InsightsCard} from '../components/InsightsCard';
import {StatusChip} from '../components/StatusChip';
import {buildDoctorBriefData, formatBriefAsWhatsAppText} from '../lib/brief';
import {buildWhatsAppShareUrl} from '../lib/reportShare';
import {toLocalDateKey} from '../lib/doses';
import {formatRangeLabel} from '../lib/glossary';
import {getMealLabel, getTimingLabel, I18N} from '../lib/i18n';
import {generateConnectionInsights} from '../lib/insights';
import {formatLabValue} from '../lib/labEngine';
import {useActiveProfileData, useAppStore} from '../store/useAppStore';

export function DoctorBriefPage() {
  const prefs = useAppStore((s) => s.prefs);
  const setDraftSymptomsNotes = useAppStore((s) => s.setDraftSymptomsNotes);
  const saveDoctorBriefRecord = useAppStore((s) => s.saveDoctorBriefRecord);
  const setShareModalOpen = useAppStore((s) => s.setShareModalOpen);
  const pushToast = useAppStore((s) => s.pushToast);
  const pd = useActiveProfileData();
  const t = I18N[prefs.language];

  const [rangeDays, setRangeDays] = useState<7 | 30>(7);
  const today = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(today);

  const brief = useMemo(
    () =>
      buildDoctorBriefData(
        pd.profile,
        pd.medicines,
        pd.doseLogs,
        pd.labReports,
        rangeDays,
        todayKey,
        today,
      ),
    [pd.profile, pd.medicines, pd.doseLogs, pd.labReports, rangeDays, todayKey, today],
  );

  const insights = useMemo(
    () => generateConnectionInsights(brief.latestReport, pd.medicines, pd.doseLogs, today),
    [brief.latestReport, pd.medicines, pd.doseLogs, today],
  );

  const handleSaveSnapshot = () => {
    saveDoctorBriefRecord({
      date: todayKey,
      rangeDays,
      symptomsNotes: pd.draftSymptomsNotes,
      adherencePct: brief.adherencePercent,
      abnormalCount: brief.labRows.filter((r) => r.param.status !== 'Normal').length,
      medicineCount: brief.medicines.length,
    });
  };

  const handleCopyText = async () => {
    const text = formatBriefAsWhatsAppText(brief, pd.draftSymptomsNotes, prefs.language);
    try {
      await navigator.clipboard.writeText(text);
      pushToast('Copied WhatsApp-ready Doctor Visit Brief.', 'success');
    } catch {
      pushToast('Clipboard permission unavailable in this browser.', 'warning');
    }
  };

  const handleShare = async () => {
    const text = formatBriefAsWhatsAppText(brief, pd.draftSymptomsNotes, prefs.language);
    if (navigator.share) {
      try {
        await navigator.share({
          title: `Doctor Visit Brief — ${brief.profile.name}`,
          text,
        });
      } catch {
        // User cancelled share sheet
      }
    } else {
      await handleCopyText();
    }
  };

  const whatsAppHref = useMemo(() => {
    const text = formatBriefAsWhatsAppText(brief, pd.draftSymptomsNotes, prefs.language);
    return buildWhatsAppShareUrl(pd.profile.caregiverPhone, text);
  }, [brief, pd.draftSymptomsNotes, pd.profile.caregiverPhone, prefs.language]);

  const handlePrint = () => {
    handleSaveSnapshot();
    window.print();
  };

  return (
    <div className="space-y-6">
      {/* Controls bar (hidden on print) */}
      <div className="no-print flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--mt-fg)]">
            {t.brief.title}
          </h1>
          <p className="mt-1 text-sm text-[var(--mt-fg-muted)]">{t.brief.previewLabel}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] p-1">
            <button
              type="button"
              onClick={() => setRangeDays(7)}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${
                rangeDays === 7 ? 'bg-[#0F8B8D] text-white' : 'text-[var(--mt-fg-muted)]'
              }`}
            >
              {t.brief.range7}
            </button>
            <button
              type="button"
              onClick={() => setRangeDays(30)}
              className={`min-h-[36px] rounded-lg px-3 text-xs font-semibold ${
                rangeDays === 30 ? 'bg-[#0F8B8D] text-white' : 'text-[var(--mt-fg-muted)]'
              }`}
            >
              {t.brief.range30}
            </button>
          </div>

          <button
            type="button"
            onClick={handleSaveSnapshot}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3.5 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
          >
            <BookmarkCheck className="h-4 w-4" aria-hidden="true" />
            <span>{t.brief.saveSnapshot}</span>
          </button>

          <button
            type="button"
            onClick={() => void handleCopyText()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3.5 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            <span>{t.brief.copyWhatsApp}</span>
          </button>

          <a
            href={whatsAppHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#16A34A] px-3.5 text-xs font-bold text-white hover:bg-[#15803D]"
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>WhatsApp</span>
          </a>

          <button
            type="button"
            onClick={() => setShareModalOpen(true)}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3.5 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>Past Data Report</span>
          </button>

          <button
            type="button"
            onClick={() => void handleShare()}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3.5 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>{t.common.share}</span>
          </button>

          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#0F8B8D] px-4 text-xs font-semibold text-white hover:bg-[#0B6E70]"
          >
            <Printer className="h-4 w-4" aria-hidden="true" />
            <span>{t.brief.printPdf}</span>
          </button>
        </div>
      </div>

      {/* Edit panel + Live A4 preview */}
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        <div className="no-print xl:col-span-4 space-y-4">
          <div className="mt-card rounded-2xl p-5">
            <label
              htmlFor="brief-symptoms"
              className="block text-sm font-semibold text-[var(--mt-fg)]"
            >
              {t.brief.symptomsLabel}
            </label>
            <textarea
              id="brief-symptoms"
              rows={5}
              value={pd.draftSymptomsNotes}
              onChange={(e) => setDraftSymptomsNotes(e.target.value)}
              placeholder={t.brief.symptomsPlaceholder}
              className="mt-2 w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3 text-sm leading-relaxed text-[var(--mt-fg)]"
            />
            <p className="mt-2 text-xs text-[var(--mt-fg-muted)]">
              Updates the live printable sheet immediately and stays saved in your browser.
            </p>
          </div>
        </div>

        {/* Printable A4 Sheet */}
        <article className="print-only-brief xl:col-span-8 rounded-2xl border border-slate-300 bg-white p-6 text-slate-900 shadow-sm">
          {/* 1. Patient header */}
          <header className="flex flex-wrap items-start justify-between gap-2 border-b-2 border-[#0F8B8D] pb-3 print-avoid-break">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{brief.profile.name}</h2>
              <p className="text-xs text-slate-600 tabular-nums">
                Age {brief.profile.age} · {brief.profile.sex} · Date: {brief.generatedDate}
              </p>
            </div>
            <p className="text-xs font-semibold text-[#0F8B8D]">{t.brief.preparedWith}</p>
          </header>

          {/* 2. Current Medicines table */}
          <section className="mt-4 print-avoid-break">
            <h3 className="mb-1.5 text-xs font-bold text-slate-900">
              {t.brief.currentMedicines}
            </h3>
            {brief.medicines.length === 0 ? (
              <p className="text-xs text-slate-500">No active medicines listed.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="print-compact-table w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-300 bg-slate-50 text-slate-700">
                      <th className="py-1.5 px-2 font-semibold">Medicine</th>
                      <th className="py-1.5 px-2 font-semibold">Dose</th>
                      <th className="py-1.5 px-2 font-semibold">Timing</th>
                      <th className="py-1.5 px-2 font-semibold">Meal</th>
                      <th className="py-1.5 px-2 font-semibold text-right">Days left</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {brief.medicines.map((m) => (
                      <tr key={m.id}>
                        <td className="py-1.5 px-2 font-medium">{m.name}</td>
                        <td className="py-1.5 px-2 tabular-nums">{m.dosage}</td>
                        <td className="py-1.5 px-2">
                          {m.timings.map((tm) => getTimingLabel(tm, prefs.language)).join(', ')}
                        </td>
                        <td className="py-1.5 px-2">{getMealLabel(m.mealRelation, prefs.language)}</td>
                        <td className="py-1.5 px-2 text-right tabular-nums">{m.daysLeft}d</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>

          {/* 3. Adherence Summary */}
          <section className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 print-avoid-break">
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <h3 className="text-xs font-bold text-slate-900">
                {t.brief.adherenceSummary} ({brief.rangeDays}d)
              </h3>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[#0F8B8D]">
                {brief.adherencePercent}%
              </p>
              {brief.topMissedPattern && (
                <p className="mt-1 text-[11px] text-slate-700">
                  <strong>{t.brief.mostMissed}:</strong>{' '}
                  {getTimingLabel(brief.topMissedPattern.timing, prefs.language)} doses of{' '}
                  {brief.topMissedPattern.medicineName} were missed{' '}
                  {brief.topMissedPattern.missedCount} times.
                </p>
              )}
              {brief.topReason && (
                <p className="mt-0.5 text-[11px] text-slate-700">
                  <strong>{t.brief.mostCommonReason}:</strong> {brief.topReason.reason}
                </p>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 p-2.5">
              <div className="h-24 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={brief.dailyBars} margin={{top: 4, right: 4, left: -28, bottom: 0}}>
                    <XAxis dataKey="label" tick={{fill: '#475569', fontSize: 10}} axisLine={false} tickLine={false} />
                    <YAxis domain={[0, 100]} tick={{fill: '#475569', fontSize: 9}} axisLine={false} tickLine={false} />
                    <Bar dataKey="percent" fill="#0F8B8D" radius={[3, 3, 0, 0]} maxBarSize={22} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </section>

          {/* 4. Latest Lab Results */}
          {brief.labRows.length > 0 && (
            <section className="mt-4 print-avoid-break">
              <h3 className="mb-1.5 text-xs font-bold text-slate-900">
                {t.brief.latestLabs} ({brief.latestReport?.date})
              </h3>
              <div className="overflow-x-auto">
                <table className="print-compact-table w-full border-collapse text-left text-xs">
                  <thead>
                    <tr className="border-b border-slate-300 bg-slate-50 text-slate-700">
                      <th className="py-1.5 px-2 font-semibold">Test</th>
                      <th className="py-1.5 px-2 font-semibold">Value</th>
                      <th className="py-1.5 px-2 font-semibold">Range</th>
                      <th className="py-1.5 px-2 font-semibold">vs Prev</th>
                      <th className="py-1.5 px-2 font-semibold">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200">
                    {brief.labRows.map((row) => (
                      <tr key={row.param.id}>
                        <td className="py-1.5 px-2 font-medium">
                          {row.param.status === 'Critical' && (
                            <AlertOctagon className="mr-1 inline h-3.5 w-3.5 text-red-700" aria-hidden="true" />
                          )}
                          {row.param.displayName}
                        </td>
                        <td className="py-1.5 px-2 font-semibold tabular-nums">
                          {formatLabValue(row.param.value, row.param.id)} {row.param.unit}
                        </td>
                        <td className="py-1.5 px-2 tabular-nums text-slate-600">
                          {formatRangeLabel(row.param.refLow, row.param.refHigh, row.param.unit)}
                        </td>
                        <td className="py-1.5 px-2 tabular-nums">
                          {row.trendArrow && row.delta !== null ? (
                            <span
                              className={
                                row.trendLabel === 'worse'
                                  ? 'font-semibold text-red-700'
                                  : row.trendLabel === 'better'
                                    ? 'font-semibold text-emerald-700'
                                    : 'text-slate-600'
                              }
                            >
                              {row.trendArrow} {row.delta > 0 ? '+' : ''}
                              {row.delta.toFixed(1).replace(/\.0$/, '')}
                            </span>
                          ) : (
                            '—'
                          )}
                        </td>
                        <td className="py-1.5 px-2">
                          <StatusChip status={row.param.status} compact />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {/* Connection Insights */}
          {insights.length > 0 && (
            <div className="mt-4">
              <InsightsCard insights={insights} compact />
            </div>
          )}

          {/* 5. Questions & What changed */}
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 print-avoid-break">
            <section className="rounded-xl border border-slate-200 p-3">
              <h3 className="text-xs font-bold text-slate-900">{t.brief.questionsTitle}</h3>
              <ul className="mt-1.5 list-disc space-y-1 pl-4 text-[11px] leading-snug text-slate-800">
                {brief.questions.map((q, i) => (
                  <li key={i}>{q}</li>
                ))}
              </ul>
            </section>

            <section className="rounded-xl border border-slate-200 p-3 space-y-2.5">
              <div>
                <h3 className="text-xs font-bold text-slate-900">{t.brief.whatChanged}</h3>
                {brief.changesSinceLastVisit.length === 0 ? (
                  <p className="mt-1 text-[11px] text-slate-500">No recorded changes yet.</p>
                ) : (
                  <ul className="mt-1 list-disc space-y-0.5 pl-4 text-[11px] leading-snug text-slate-800">
                    {brief.changesSinceLastVisit.slice(0, 6).map((c, i) => (
                      <li key={i}>{c}</li>
                    ))}
                  </ul>
                )}
              </div>

              {pd.draftSymptomsNotes.trim() && (
                <div className="border-t border-slate-200 pt-2">
                  <h4 className="text-[11px] font-bold text-slate-900">{t.brief.symptomsLabel}</h4>
                  <p className="mt-0.5 text-[11px] leading-snug text-slate-700 whitespace-pre-wrap">
                    {pd.draftSymptomsNotes}
                  </p>
                </div>
              )}
            </section>
          </div>

          <Disclaimer compact />
        </article>
      </div>
    </div>
  );
}
