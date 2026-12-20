import {useEffect, useMemo, useRef, useState} from 'react';
import {
  Activity,
  AlertCircle,
  AlertTriangle,
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Calendar,
  CalendarClock,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Droplet,
  FileDown,
  FileUp,
  Flame,
  FlaskConical,
  Heart,
  History,
  Lightbulb,
  MessageCircle,
  Moon,
  Package,
  Pill,
  Share2,
  ShieldCheck,
  Sparkles,
  Sun,
  Sunset,
  TrendingUp,
  Users,
  Utensils,
  X,
  Zap,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {BIOMARKER_VISUALS} from '../lib/biomarkerVisuals';
import {CapsuleIcon, getCapsuleTone} from '../components/CapsuleIcon';
import {
  DoctorGreetingIllustration,
  GrandmotherWaterIllustration,
  LargeCapsuleIllustration,
} from '../components/DashboardIllustrations';
import {EmptyState} from '../components/EmptyState';
import {Modal} from '../components/Modal';
import {ProgressRing} from '../components/ProgressRing';
import {
  buildCaregiverMissedMessage,
  buildCaregiverWhatsAppUrl,
  getEscalationSlots,
} from '../lib/caregiver';
import {
  computeDayAdherence,
  computePeriodAdherence,
  computePerMedicineAdherence,
  computeStreak,
  getNextPendingDose,
  getRefillDaysLeft,
  getSlotsForDate,
  isLowStock,
  TIMING_ORDER,
  TIMING_WINDOWS,
  toLocalDateKey,
  type DoseSlot,
} from '../lib/doses';
import {BIOMARKER_BY_ID} from '../lib/glossary';
import {getMealLabel, getTimingLabel, I18N} from '../lib/i18n';
import {formatLabValue} from '../lib/labEngine';
import {buildWhatsAppShareUrl} from '../lib/reportShare';
import {buildTimelineItems} from '../lib/timeline';
import {useActiveProfileData, useAppStore} from '../store/useAppStore';
import type {Language, MissedReason, SymptomTag, TextScale, Timing} from '../types';

const MISSED_REASONS: MissedReason[] = [
  'Forgot',
  'Felt unwell',
  'Ran out',
  'Side effects',
  'Other',
];

const SYMPTOM_TAGS: SymptomTag[] = ['Fine', 'Dizzy', 'Nausea', 'Headache', 'Other'];

const WELCOME_DISMISSED_KEY = 'mt_welcome_dismissed';

function getGreetingByTime(lang: Language, now: Date): string {
  const hour = now.getHours();
  if (lang === 'hi') {
    return hour < 12 ? 'सुप्रभात' : hour < 17 ? 'नमस्ते' : 'शुभ संध्या';
  }
  if (lang === 'mr') {
    return hour < 12 ? 'शुभ सकाळ' : hour < 17 ? 'नमस्कार' : 'शुभ संध्याकाळ';
  }
  return hour < 12 ? 'Good Morning' : hour < 17 ? 'Good Afternoon' : 'Good Evening';
}

export function TodayPage() {
  const prefs = useAppStore((s) => s.prefs);
  const dataset = useAppStore((s) => s.dataset);
  const setDoseState = useAppStore((s) => s.setDoseState);
  const setDoseSymptom = useAppStore((s) => s.setDoseSymptom);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const setActiveLabReportId = useAppStore((s) => s.setActiveLabReportId);
  const setHelpModalOpen = useAppStore((s) => s.setHelpModalOpen);
  const setShareModalOpen = useAppStore((s) => s.setShareModalOpen);
  const setTheme = useAppStore((s) => s.setTheme);
  const setTextScale = useAppStore((s) => s.setTextScale);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setTourActive = useAppStore((s) => s.setTourActive);
  const pushToast = useAppStore((s) => s.pushToast);
  const pd = useActiveProfileData();
  const t = I18N[prefs.language];

  const [now, setNow] = useState(() => new Date());
  const [missedTarget, setMissedTarget] = useState<DoseSlot | null>(null);
  const [selectedReason, setSelectedReason] = useState<MissedReason>('Forgot');
  const [overviewRange, setOverviewRange] = useState<'7d' | '30d' | '90d'>('90d');
  const [adherenceView, setAdherenceView] = useState<'7d' | 'today'>('7d');
  const [welcomeDismissed, setWelcomeDismissed] = useState(() => {
    try {
      return window.sessionStorage.getItem(WELCOME_DISMISSED_KEY) === '1';
    } catch {
      return false;
    }
  });
  const [recentTakenKey, setRecentTakenKey] = useState<string | null>(null);
  const checklistRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), 30000);
    return () => window.clearInterval(id);
  }, []);

  const todayKey = toLocalDateKey(now);

  const todaySlots = useMemo(
    () => getSlotsForDate(pd.medicines, pd.doseLogs, todayKey, now),
    [pd.medicines, pd.doseLogs, todayKey, now],
  );
  const todayAdherence = useMemo(
    () => computeDayAdherence(pd.medicines, pd.doseLogs, todayKey, todayKey),
    [pd.medicines, pd.doseLogs, todayKey],
  );
  const weekAdherence = useMemo(
    () => computePeriodAdherence(pd.medicines, pd.doseLogs, 7, now, false),
    [pd.medicines, pd.doseLogs, now],
  );
  const chartWeekAdherence = useMemo(
    () => computePeriodAdherence(pd.medicines, pd.doseLogs, 7, now, true),
    [pd.medicines, pd.doseLogs, now],
  );
  const medStats = useMemo(
    () => computePerMedicineAdherence(pd.medicines, pd.doseLogs, 7, now),
    [pd.medicines, pd.doseLogs, now],
  );
  const streak = useMemo(
    () => computeStreak(pd.medicines, pd.doseLogs, now),
    [pd.medicines, pd.doseLogs, now],
  );
  const nextDose = useMemo(
    () => getNextPendingDose(pd.medicines, pd.doseLogs, prefs.reminderTimes, now),
    [pd.medicines, pd.doseLogs, prefs.reminderTimes, now],
  );

  const escalationSlots = useMemo(
    () => getEscalationSlots(todaySlots, prefs.reminderTimes, prefs.escalationMinutes ?? 60, now),
    [todaySlots, prefs.reminderTimes, prefs.escalationMinutes, now],
  );

  const lowStockMeds = useMemo(
    () => pd.medicines.filter((m) => m.status === 'active' && isLowStock(m)),
    [pd.medicines],
  );

  const sortedReports = useMemo(
    () => [...pd.labReports].sort((a, b) => a.date.localeCompare(b.date)),
    [pd.labReports],
  );
  const latestReport = sortedReports[sortedReports.length - 1] ?? null;

  const flaggedParams = useMemo(
    () => (latestReport ? latestReport.parameters.filter((p) => p.status !== 'Normal') : []),
    [latestReport],
  );

  const primaryAlertParam = useMemo(() => {
    if (flaggedParams.length === 0) return null;
    const critical = flaggedParams.find((p) => p.status === 'Critical');
    if (critical) return critical;
    const lowHb = flaggedParams.find((p) => p.id === 'hemoglobin' && p.status === 'Low');
    if (lowHb) return lowHb;
    return flaggedParams[0];
  }, [flaggedParams]);

  // Top 3 lab values + Adherence 4th pastel tile for Health Overview (matching v2.0.0)
  const overviewParams = useMemo(() => {
    if (!latestReport) return [];
    const preferred = ['fasting_glucose', 'hba1c', 'hemoglobin'];
    const found = preferred
      .map((id) => latestReport.parameters.find((p) => p.id === id))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    return found.length > 0 ? found.slice(0, 3) : latestReport.parameters.slice(0, 3);
  }, [latestReport]);

  // Multi-series real trend chart data from actual saved reports
  const trendChartData = useMemo(() => {
    const windowDays = overviewRange === '7d' ? 7 : overviewRange === '30d' ? 30 : 90;
    const cutoff = new Date(now.getTime() - windowDays * 24 * 60 * 60 * 1000);
    const cutoffKey = toLocalDateKey(cutoff);
    const filtered = sortedReports.filter((r) => r.date >= cutoffKey);
    const useReports = filtered.length >= 2 ? filtered : sortedReports.slice(-6);

    return useReports.map((r) => {
      const d = new Date(`${r.date}T12:00:00`);
      const label = d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
      const byId = new Map(r.parameters.map((p) => [p.id, p.value]));
      return {
        label,
        glucose: byId.get('fasting_glucose') ?? null,
        hba1c: byId.get('hba1c') ?? null,
        hemoglobin: byId.get('hemoglobin') ?? null,
      };
    });
  }, [sortedReports, overviewRange, now]);

  // Top 3–4 featured medicine cards for Today's Medicines
  const featuredSlots = useMemo(() => {
    const copy = [...todaySlots];
    copy.sort((a, b) => TIMING_ORDER.indexOf(a.timing) - TIMING_ORDER.indexOf(b.timing));
    return copy.slice(0, 3);
  }, [todaySlots]);

  const recentTimeline = useMemo(() => {
    const items = buildTimelineItems(
      pd.medicines,
      pd.doseLogs,
      pd.labReports,
      pd.doctorBriefs,
      pd.manualNotes,
      pd.medicineEvents,
    );
    items.sort((a, b) => (b.date + b.timestamp).localeCompare(a.date + a.timestamp));
    return items.slice(0, 4);
  }, [
    pd.medicines,
    pd.doseLogs,
    pd.labReports,
    pd.doctorBriefs,
    pd.manualNotes,
    pd.medicineEvents,
  ]);

  const groupedSlots = useMemo(() => {
    const groups: Record<Timing, DoseSlot[]> = {morning: [], afternoon: [], night: []};
    for (const s of todaySlots) {
      groups[s.timing].push(s);
    }
    return groups;
  }, [todaySlots]);

  const handleMarkTaken = (slot: DoseSlot) => {
    const nextState = slot.state === 'taken' ? 'pending' : 'taken';
    setDoseState(slot.medicine, slot.timing, todayKey, nextState);
    if (nextState === 'taken') {
      setRecentTakenKey(slot.key);
    } else if (recentTakenKey === slot.key) {
      setRecentTakenKey(null);
    }
  };

  const handleCopyRefill = async (medName: string, dosage: string, daysLeft: number) => {
    const msg = `Hi, I need to refill ${medName} ${dosage} (about ${daysLeft} days of stock remaining). Please confirm availability.`;
    try {
      await navigator.clipboard.writeText(msg);
      pushToast(t.common.copied, 'success');
    } catch {
      pushToast(msg, 'info');
    }
  };

  const handleConfirmMissed = () => {
    if (!missedTarget) return;
    setDoseState(missedTarget.medicine, missedTarget.timing, todayKey, 'missed', selectedReason);
    setMissedTarget(null);
    pushToast(
      selectedReason === 'Side effects'
        ? t.today.sideEffectWarning
        : `${missedTarget.medicine.name} marked missed (${selectedReason}).`,
      selectedReason === 'Side effects' ? 'warning' : 'info',
    );
  };

  const dismissWelcome = () => {
    setWelcomeDismissed(true);
    try {
      window.sessionStorage.setItem(WELCOME_DISMISSED_KEY, '1');
    } catch {
      // ignore
    }
  };

  const timingIcon = (timing: Timing) => {
    if (timing === 'morning') return <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />;
    if (timing === 'afternoon') return <Utensils className="h-4 w-4 text-orange-500" aria-hidden="true" />;
    return <Moon className="h-4 w-4 text-indigo-500" aria-hidden="true" />;
  };

  const formatShortDate = (dateKey: string) => {
    if (dateKey === todayKey) return 'Today';
    const d = new Date(`${dateKey}T12:00:00`);
    return d.toLocaleDateString('en-US', {month: 'short', day: 'numeric'});
  };

  const firstName = pd.profile.name.split(' ')[0] || 'Friend';
  const formattedToday = now.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const formattedTime = now.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });

  const adherencePct =
    weekAdherence.totalScheduled > 0 ? weekAdherence.overallPercent : todayAdherence.percent;
  const adherenceTaken =
    weekAdherence.totalScheduled > 0 ? weekAdherence.totalTaken : todayAdherence.taken;
  const adherenceTotal =
    weekAdherence.totalScheduled > 0 ? weekAdherence.totalScheduled : todayAdherence.scheduled;

  return (
    <div className="space-y-4">
      {/* v5 First-Impression Demo Story Card */}
      {prefs.demoMode && !welcomeDismissed && (
        <section className="no-print flex flex-col gap-3 rounded-2xl border border-[#0D8E86]/35 bg-[#E6F7F5]/95 px-4 py-3 text-sm shadow-sm sm:flex-row sm:items-center sm:justify-between dark:border-[#22B5AB]/40 dark:bg-[#0F2F34]">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#0D8E86]" aria-hidden="true" />
            <p className="text-xs sm:text-[13px] leading-snug text-[#073A40] dark:text-[#D5F5F2]">
              <strong>Meet Ravi, 58.</strong> He takes 4 medicines, missed his night Metformin 3 times this week, and just got a lab report full of jargon. MediTrack Lite connects all of it.
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setTourActive(true)}
              className="inline-flex min-h-[34px] items-center gap-1.5 rounded-full bg-[#04686C] px-3.5 text-xs font-semibold text-white hover:bg-[#035054] whitespace-nowrap"
            >
              <span>Start the 2-minute tour</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={dismissWelcome}
              aria-label="Dismiss welcome story"
              className="flex h-8 w-8 items-center justify-center rounded-full text-[#073A40] hover:bg-black/5 dark:text-[#D5F5F2]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </section>
      )}

      {/* Sky-Aqua Greeting Banner matching v5 reference */}
      <section className="mt-greeting-banner relative overflow-hidden rounded-[26px] px-4 py-3 sm:px-6 sm:py-3.5">
        <div className="relative z-10 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="flex items-center gap-3 sm:gap-4 min-w-0">
            <div className="hidden sm:flex h-[96px] shrink-0 items-end -mb-3.5">
              <DoctorGreetingIllustration />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-2xl sm:text-[30px] font-extrabold tracking-tight text-[#0B2239] dark:text-white leading-tight">
                {getGreetingByTime(prefs.language, now)}, {firstName}!
              </h1>
              <p className="mt-0.5 text-sm font-medium text-[#1D4E5F] dark:text-[#BCECE8]">
                {dataset.profiles.length > 1
                  ? `${t.managing}: ${pd.profile.name} · Stay healthy, live better!`
                  : 'Stay healthy, live better!'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-4 shrink-0">
            <div className="rounded-2xl border border-white/70 bg-white/75 px-3.5 py-2 backdrop-blur-sm dark:border-white/15 dark:bg-slate-900/50">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#0D2B45] dark:text-white whitespace-nowrap">
                <Calendar className="h-3.5 w-3.5 text-[#0D8E86]" aria-hidden="true" />
                <span>{formattedToday}</span>
              </div>
              <div className="mt-1 flex items-center gap-2 text-xs font-bold tabular-nums text-[#0D2B45] dark:text-white whitespace-nowrap">
                <Sun className="h-3.5 w-3.5 text-amber-500" aria-hidden="true" />
                <span>{formattedTime}</span>
              </div>
            </div>

            <div className="hidden xl:flex items-center gap-2 text-right">
              <p className="text-[15px] font-bold italic leading-tight text-[#064E54] dark:text-[#A4F0E8]">
                Health Today…
                <br />
                Happier Tomorrow
              </p>
              <Heart className="h-6 w-6 text-[#EF4444] fill-[#EF4444]/15 shrink-0" aria-hidden="true" />
            </div>
          </div>
        </div>
      </section>

      {/* Row 1: 3-card Hero Row (Medication Adherence | Lab Alert | Next Dose) */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        {/* Card 1: Medication Adherence */}
        <section className="mt-card md:col-span-2 xl:col-span-4 rounded-[26px] p-4 sm:p-5 flex flex-col justify-between">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-[#0D8E86]" aria-hidden="true" />
              <h2 className="text-[16px] font-bold text-[var(--mt-fg)]">Medication Adherence</h2>
            </div>

            <div
              role="tablist"
              aria-label="Adherence view"
              className="flex items-center rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-0.5"
            >
              <button
                type="button"
                role="tab"
                aria-selected={adherenceView === 'today'}
                onClick={() => setAdherenceView('today')}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  adherenceView === 'today'
                    ? 'bg-[#04686C] text-white'
                    : 'text-[var(--mt-fg-muted)] hover:text-[var(--mt-fg)]'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                role="tab"
                aria-selected={adherenceView === '7d'}
                onClick={() => setAdherenceView('7d')}
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                  adherenceView === '7d'
                    ? 'bg-[#04686C] text-white'
                    : 'text-[var(--mt-fg-muted)] hover:text-[var(--mt-fg)]'
                }`}
              >
                7-Day
              </button>
            </div>
          </div>

          {(() => {
            const ringPct = adherenceView === 'today' ? todayAdherence.percent : adherencePct;
            const ringTaken = adherenceView === 'today' ? todayAdherence.taken : adherenceTaken;
            const ringTotal = adherenceView === 'today' ? todayAdherence.scheduled : adherenceTotal;
            const ringSub =
              adherenceView === 'today'
                ? todayAdherence.scheduled === 0
                  ? 'No Doses'
                  : ringPct >= 80
                    ? 'Great Today'
                    : 'Keep Going'
                : ringPct >= 75
                  ? 'On Track'
                  : 'Needs Focus';
            return (
              <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-center sm:justify-between">
                <ProgressRing
                  value={ringPct}
                  size={124}
                  strokeWidth={10}
                  showCheck
                  checkPosition="bottom"
                  label={`${ringPct}%`}
                  sublabel={ringSub}
                />

                <div className="w-full text-center border-t border-[var(--mt-border)] pt-3 sm:w-auto sm:flex-1 sm:text-left sm:border-t-0 sm:pt-0 sm:border-l sm:pl-4 space-y-2">
                  <div>
                    <p className="text-2xl font-extrabold tabular-nums text-[var(--mt-fg)] leading-tight">
                      {ringTaken} / {ringTotal}
                    </p>
                    <p className="text-xs font-medium text-[var(--mt-fg-muted)] leading-snug">
                      {adherenceView === 'today' ? 'Doses Taken Today' : 'Doses Taken (Last 7 Days)'}
                    </p>
                  </div>

                  {/* Always-visible Daily Adherence Ratio bar */}
                  <div className="rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-2 text-left">
                    <div className="flex items-center justify-between gap-2 text-[11px] font-bold tabular-nums">
                      <span className="text-[var(--mt-fg)]">
                        Today: {todayAdherence.percent}%
                      </span>
                      <span className="text-[var(--mt-fg-muted)]">
                        {todayAdherence.taken}/{todayAdherence.scheduled} taken
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-700">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-[#0D8E86] to-[#12B76A] transition-all duration-300"
                        style={{width: `${todayAdherence.percent}%`}}
                      />
                    </div>
                    <div className="mt-1 flex items-center justify-between text-[10px] font-medium tabular-nums text-[var(--mt-fg-muted)]">
                      <span>Pending: {todayAdherence.pending}</span>
                      <span>Missed: {todayAdherence.missed}</span>
                      {streak > 0 && (
                        <span className="inline-flex items-center gap-0.5 font-bold text-orange-600 dark:text-orange-300">
                          <Flame className="h-2.5 w-2.5" aria-hidden="true" />
                          {streak}d
                        </span>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            );
          })()}
        </section>

        {/* Card 2: Lab Alert */}
        <section
          className={`md:col-span-1 xl:col-span-4 relative overflow-hidden flex flex-col justify-between rounded-[26px] p-4 sm:p-5 min-h-[184px] sm:min-h-[192px] ${
            primaryAlertParam ? 'mt-lab-alert' : 'mt-lab-ok'
          }`}
        >
          {primaryAlertParam && (
            <svg
              viewBox="0 0 140 150"
              className="pointer-events-none absolute -right-2 bottom-1 h-28 w-24 sm:h-36 sm:w-32 opacity-95"
              aria-hidden="true"
            >
              <circle cx="72" cy="86" r="56" fill="#F9B5BF" opacity="0.30" />
              <path
                d="M72 20C72 20 30 66 30 96c0 23 18.8 42 42 42s42-19 42-42C114 66 72 20 72 20z"
                fill="#EF4444"
              />
              <path
                d="M52 94c0-10 4-22 10-32-2 10-1 26 4 36-5 2-14 0-14-4z"
                fill="#FCA5A5"
                opacity="0.55"
              />
              <path
                d="M96 86l24 44H72l24-44z"
                fill="#FACC15"
                stroke="#F59E0B"
                strokeWidth="2.5"
                strokeLinejoin="round"
              />
              <rect x="93.5" y="101" width="5" height="14" rx="2.5" fill="#1F2937" />
              <circle cx="96" cy="122" r="2.8" fill="#1F2937" />
            </svg>
          )}

          <div className="relative z-10">
            <div className="flex items-center gap-2">
              {primaryAlertParam ? (
                <AlertTriangle className="h-5 w-5 fill-[#DC2626] text-white" aria-hidden="true" />
              ) : (
                <CheckCircle2 className="h-5 w-5 text-emerald-600" aria-hidden="true" />
              )}
              <h2
                className={`text-lg font-bold ${
                  primaryAlertParam
                    ? 'text-[#B91C1C] dark:text-red-300'
                    : 'text-emerald-800 dark:text-emerald-200'
                }`}
              >
                {primaryAlertParam ? 'Lab Alert' : 'Labs In Range'}
              </h2>
            </div>

            {primaryAlertParam ? (
              <div className="mt-3 pr-20">
                <p className="text-[21px] font-extrabold leading-tight text-[#131D2E] dark:text-white">
                  {BIOMARKER_BY_ID[primaryAlertParam.id].text[prefs.language].name}{' '}
                  {primaryAlertParam.status}
                </p>
                <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#131D2E] dark:text-white">
                  {formatLabValue(primaryAlertParam.value, primaryAlertParam.id)}{' '}
                  {primaryAlertParam.unit}
                </p>
              </div>
            ) : (
              <p className="mt-3 text-sm font-medium text-emerald-900 dark:text-emerald-100">
                {latestReport
                  ? t.labs.allNormalBanner
                  : 'Upload or analyze a lab report to see highlights here.'}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => {
              if (latestReport) setActiveLabReportId(latestReport.id);
              setActivePage('labs');
            }}
            className="relative z-10 mt-3 inline-flex min-h-[38px] w-fit items-center gap-1.5 rounded-full bg-[#DC2626] px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#B91C1C]"
          >
            <span>View Details</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </section>

        {/* Card 3: Next Dose */}
        <section className="mt-next-dose-card md:col-span-1 xl:col-span-4 relative overflow-hidden flex flex-col justify-between rounded-[26px] p-4 sm:p-5 min-h-[184px] sm:min-h-[192px]">
          <div className="relative z-10 pr-16 sm:pr-24">
            <div className="flex items-center gap-2 text-[#0B3B68] dark:text-[#93C5FD]">
              <Clock className="h-5 w-5" aria-hidden="true" />
              <h2 className="text-lg font-bold">Next Dose</h2>
            </div>

            {nextDose ? (
              <div className="mt-3">
                <p className="text-[21px] font-extrabold leading-tight text-[#0B2239] dark:text-white">
                  {nextDose.slot.medicine.name}{' '}
                  <span className="tabular-nums">{nextDose.slot.medicine.dosage}</span>
                </p>
                <p className="mt-1 text-xs font-medium text-[#2A4C6E] dark:text-slate-300">
                  {getTimingLabel(nextDose.slot.timing, prefs.language)} •{' '}
                  {getMealLabel(nextDose.slot.medicine.mealRelation, prefs.language)}
                </p>
                <p className="mt-1 text-xs font-bold tabular-nums text-[#04686C] dark:text-[#7CE4E5]">
                  {nextDose.timeLabel} ({nextDose.countdownText})
                </p>
              </div>
            ) : (
              <div className="mt-3">
                <p className="text-lg font-bold text-[#0B2239] dark:text-white">
                  {todaySlots.length > 0 ? t.today.allDone : t.today.emptyTitle}
                </p>
                <p className="mt-1 text-xs text-[#2A4C6E] dark:text-slate-300">
                  {todayAdherence.taken}/{todayAdherence.scheduled} doses logged today.
                </p>
              </div>
            )}
          </div>

          <div className="relative z-10 mt-3">
            <button
              type="button"
              onClick={() => setActivePage('schedule')}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#064E54] px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#043A3F]"
            >
              <span>View Schedule</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="pointer-events-none absolute -right-2 bottom-0 scale-75 origin-bottom-right sm:scale-100 sm:-right-1 sm:bottom-1">
            <LargeCapsuleIllustration />
          </div>
        </section>
      </div>

      {/* Row 2: Today's Medicines (left) | Health Overview + real LineChart (right) */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        {/* Today's Medicines */}
        <section className="mt-card lg:col-span-6 rounded-[26px] p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Pill className="h-5 w-5 text-[#0D8E86]" aria-hidden="true" />
                <h2 className="text-[17px] font-bold text-[var(--mt-fg)]">Today&apos;s Medicines</h2>
              </div>
              <button
                type="button"
                onClick={() => {
                  if (todaySlots.length === 0) {
                    setActivePage('schedule');
                  } else {
                    checklistRef.current?.scrollIntoView({behavior: 'smooth', block: 'start'});
                  }
                }}
                className="inline-flex items-center gap-1 text-xs font-bold text-[#065F63] hover:underline dark:text-[#7CE4E5]"
              >
                <span>View All</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {todaySlots.length === 0 ? (
              <EmptyState
                icon={CalendarPlus}
                title={t.today.emptyTitle}
                description={t.today.emptyDesc}
                actionLabel={t.today.emptyAction}
                onAction={() => setActivePage('schedule')}
              />
            ) : (
              <div className="grid grid-cols-1 gap-3 min-[430px]:grid-cols-2 sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
                {featuredSlots.map((slot, idx) => {
                  const isTaken = slot.state === 'taken';
                  return (
                    <div
                      key={slot.key}
                      className="flex flex-col items-center justify-between rounded-[20px] border border-[var(--mt-border)] bg-[#F9FCFE] p-3 text-center transition-colors hover:border-[#0D8E86]/60 dark:bg-[var(--mt-surface-muted)]"
                    >
                      <CapsuleIcon tone={getCapsuleTone(idx)} />

                      <div className="mt-1.5 min-w-0 w-full">
                        <p className="truncate text-sm font-bold text-[var(--mt-fg)]">
                          {slot.medicine.name}
                        </p>
                        <p className="text-[11px] font-medium tabular-nums text-[var(--mt-fg-muted)]">
                          {slot.medicine.dosage}
                        </p>
                      </div>

                      <div className="mt-2 flex items-center justify-center gap-1 text-[11px] font-medium text-[var(--mt-fg-muted)]">
                        {timingIcon(slot.timing)}
                        <span className="leading-tight text-left">
                          <span className="block font-semibold text-[var(--mt-fg)]">
                            {getTimingLabel(slot.timing, prefs.language)}
                          </span>
                          <span className="block text-[10px]">
                            ({getMealLabel(slot.medicine.mealRelation, prefs.language)})
                          </span>
                        </span>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleMarkTaken(slot)}
                        className={`mt-2.5 flex min-h-[36px] w-full items-center justify-center gap-1.5 rounded-full px-2.5 text-xs font-bold transition-all active:scale-[0.98] ${
                          isTaken
                            ? 'bg-[#12B76A] text-white shadow-sm hover:bg-[#0E9F5B]'
                            : 'border border-[#0D8E86] bg-white text-[#065F63] hover:bg-[#E6F5F3] dark:bg-transparent dark:text-[#7CE4E5]'
                        }`}
                      >
                        {isTaken && <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
                        <span className="truncate">{isTaken ? 'Taken' : 'Mark as Taken'}</span>
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Optional one-tap Symptom Check-in after marking Taken (v5 §4.2) */}
          {recentTakenKey && pd.doseLogs[recentTakenKey]?.state === 'taken' && (
            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 rounded-2xl border border-emerald-200 bg-emerald-50/80 px-3 py-2 text-xs dark:border-emerald-800 dark:bg-emerald-950/40">
              <span className="font-semibold text-emerald-900 dark:text-emerald-100">
                How are you feeling after {pd.doseLogs[recentTakenKey].medicineName}?
              </span>
              <div className="flex flex-wrap items-center gap-1.5">
                {SYMPTOM_TAGS.map((tag) => {
                  const selected = pd.doseLogs[recentTakenKey]?.symptom === tag;
                  return (
                    <button
                      key={tag}
                      type="button"
                      onClick={() => {
                        setDoseSymptom(recentTakenKey, tag);
                        pushToast(`Symptom noted: ${tag}`, 'success');
                        setRecentTakenKey(null);
                      }}
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold transition-colors ${
                        selected
                          ? 'bg-emerald-600 text-white'
                          : 'bg-white text-emerald-900 border border-emerald-200 hover:bg-emerald-100 dark:bg-slate-800 dark:text-emerald-100 dark:border-emerald-700'
                      }`}
                    >
                      {tag}
                    </button>
                  );
                })}
                <button
                  type="button"
                  onClick={() => setRecentTakenKey(null)}
                  aria-label="Skip symptom check-in"
                  className="text-emerald-700 hover:text-emerald-900 px-1"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}
        </section>

        {/* Health Overview: 4 real biomarker KPI tiles + multi-series Recharts LineChart */}
        <section className="mt-card lg:col-span-6 rounded-[26px] p-4 sm:p-5 flex flex-col justify-between">
          <div>
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-[#0D8E86]" aria-hidden="true" />
                <h2 className="text-[17px] font-bold text-[var(--mt-fg)]">Health Overview</h2>
              </div>

              <div
                role="tablist"
                aria-label="Health overview range"
                className="flex items-center rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-0.5"
              >
                {(
                  [
                    {id: '7d', label: '7 Days'},
                    {id: '30d', label: '30 Days'},
                    {id: '90d', label: '3 Months'},
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    role="tab"
                    aria-selected={overviewRange === opt.id}
                    onClick={() => setOverviewRange(opt.id)}
                    className={`rounded-full px-2.5 py-1 text-[11px] font-semibold transition-colors whitespace-nowrap ${
                      overviewRange === opt.id
                        ? 'bg-[#04686C] text-white'
                        : 'text-[var(--mt-fg-muted)] hover:text-[var(--mt-fg)]'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            {overviewParams.length === 0 ? (
              <p className="text-sm text-[var(--mt-fg-muted)] py-6">
                Analyze a lab report to compare key biomarkers and trends here.
              </p>
            ) : (
              <>
                <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                  {overviewParams.map((p) => {
                    const isNormal = p.status === 'Normal';
                    const isLow = p.status === 'Low';
                    const visual = BIOMARKER_VISUALS[p.id];
                    const statusText = isNormal
                      ? 'text-emerald-700 dark:text-emerald-300'
                      : isLow
                        ? 'text-blue-700 dark:text-blue-300'
                        : 'text-red-700 dark:text-red-300';

                    return (
                      <button
                        key={p.id}
                        type="button"
                        onClick={() => {
                          if (latestReport) setActiveLabReportId(latestReport.id);
                          setActivePage('labs');
                        }}
                        style={{
                          backgroundColor: visual.softBg,
                          borderColor: visual.border,
                        }}
                        className="flex flex-col items-center rounded-2xl border p-2.5 text-center transition-transform hover:-translate-y-0.5"
                      >
                        <Droplet
                          className="h-4 w-4 mb-1"
                          style={{color: visual.color, fill: visual.color}}
                          aria-hidden="true"
                        />
                        <span className="truncate w-full text-[11px] font-semibold text-[var(--mt-fg)]">
                          {visual.shortLabel}
                        </span>
                        <span className="mt-0.5 text-xs sm:text-[13px] font-extrabold tabular-nums text-[var(--mt-fg)]">
                          {formatLabValue(p.value, p.id)} {p.unit}
                        </span>
                        <span className={`mt-0.5 inline-flex items-center gap-0.5 text-[10px] font-bold ${statusText}`}>
                          {!isNormal &&
                            (isLow ? (
                              <ArrowDown className="h-3 w-3" aria-hidden="true" />
                            ) : (
                              <ArrowUp className="h-3 w-3" aria-hidden="true" />
                            ))}
                          <span>{p.status}</span>
                        </span>
                      </button>
                    );
                  })}

                  <button
                    type="button"
                    onClick={() => setActivePage('schedule')}
                    className="flex flex-col items-center rounded-2xl border border-[#A7F3D0] bg-[#ECFDF5] p-2.5 text-center transition-transform hover:-translate-y-0.5 dark:border-emerald-800 dark:bg-emerald-950/40"
                  >
                    <ShieldCheck className="h-4 w-4 mb-1 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
                    <span className="truncate w-full text-[11px] font-semibold text-[var(--mt-fg)]">
                      Adherence
                    </span>
                    <span className="mt-0.5 text-xs sm:text-[13px] font-extrabold tabular-nums text-[var(--mt-fg)]">
                      {adherencePct}%
                    </span>
                    <span
                      className={`mt-0.5 text-[10px] font-bold ${
                        adherencePct >= 80
                          ? 'text-emerald-700 dark:text-emerald-300'
                          : adherencePct >= 60
                            ? 'text-amber-700 dark:text-amber-300'
                            : 'text-red-700 dark:text-red-300'
                      }`}
                    >
                      {adherencePct >= 80 ? 'On Track' : adherencePct >= 60 ? 'Moderate' : 'Needs Focus'}
                    </span>
                  </button>
                </div>

                {/* Color-coded multi-report ComposedChart (dual visible Y-axes so Glucose, HbA1c & Hemoglobin are all clearly scaled) */}
                {trendChartData.length >= 2 && (
                  <div className="mt-3 space-y-2">
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[10px] font-semibold text-[var(--mt-fg-muted)]">
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2.5 w-2.5 rounded-sm" style={{backgroundColor: BIOMARKER_VISUALS.fasting_glucose.color}} />
                        Glucose (mg/dL, Bar)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full" style={{backgroundColor: BIOMARKER_VISUALS.hba1c.color}} />
                        HbA1c (%, Line)
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <span className="h-2 w-2 rounded-full" style={{backgroundColor: BIOMARKER_VISUALS.hemoglobin.color}} />
                        Hemoglobin (g/dL, Line)
                      </span>
                    </div>

                    <div className="h-36 w-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <ComposedChart data={trendChartData} margin={{top: 8, right: 4, left: -16, bottom: 0}}>
                          <CartesianGrid strokeDasharray="3 3" stroke="var(--mt-border)" vertical={false} />
                          <XAxis
                            dataKey="label"
                            tick={{fill: 'var(--mt-fg-muted)', fontSize: 10}}
                            axisLine={false}
                            tickLine={false}
                          />
                          <YAxis
                            yAxisId="left"
                            tick={{fill: BIOMARKER_VISUALS.fasting_glucose.color, fontSize: 10}}
                            axisLine={false}
                            tickLine={false}
                            domain={['auto', 'auto']}
                          />
                          <YAxis
                            yAxisId="right"
                            orientation="right"
                            tick={{fill: BIOMARKER_VISUALS.hemoglobin.color, fontSize: 10}}
                            axisLine={false}
                            tickLine={false}
                            domain={[4, 16]}
                            width={28}
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: 'var(--mt-surface)',
                              borderColor: 'var(--mt-border)',
                              borderRadius: '12px',
                              fontSize: '11px',
                              color: 'var(--mt-fg)',
                            }}
                          />
                          <Bar
                            yAxisId="left"
                            dataKey="glucose"
                            name="Glucose (mg/dL)"
                            fill={BIOMARKER_VISUALS.fasting_glucose.color}
                            fillOpacity={0.78}
                            radius={[6, 6, 0, 0]}
                            maxBarSize={24}
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="hba1c"
                            name="HbA1c (%)"
                            stroke={BIOMARKER_VISUALS.hba1c.color}
                            strokeWidth={2.5}
                            dot={{r: 4, fill: BIOMARKER_VISUALS.hba1c.color}}
                            connectNulls
                          />
                          <Line
                            yAxisId="right"
                            type="monotone"
                            dataKey="hemoglobin"
                            name="Hemoglobin (g/dL)"
                            stroke={BIOMARKER_VISUALS.hemoglobin.color}
                            strokeWidth={2.5}
                            strokeDasharray="4 2"
                            dot={{r: 4, fill: BIOMARKER_VISUALS.hemoglobin.color}}
                            connectNulls
                          />
                        </ComposedChart>
                      </ResponsiveContainer>
                    </div>
                  </div>
                )}
              </>
            )}
          </div>
        </section>
      </div>

      {/* Row 3: Health Timeline | Quick Actions (4 tiles) | Helpful Tips */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-12">
        {/* Card 1: Health Timeline preview */}
        <section className="mt-card md:col-span-1 xl:col-span-4 rounded-[26px] p-4 sm:p-5">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <History className="h-5 w-5 text-[#0D8E86]" aria-hidden="true" />
              <h2 className="text-[17px] font-bold text-[var(--mt-fg)]">Health Timeline</h2>
            </div>
            <button
              type="button"
              onClick={() => setActivePage('timeline')}
              className="inline-flex items-center gap-1 text-xs font-bold text-[#065F63] hover:underline dark:text-[#7CE4E5]"
            >
              <span>View All</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          {recentTimeline.length === 0 ? (
            <p className="text-sm text-[var(--mt-fg-muted)]">
              Logged doses and reports will appear here automatically.
            </p>
          ) : (
            <ul className="space-y-2.5">
              {recentTimeline.map((item) => {
                const badgeClass =
                  item.kind === 'taken'
                    ? 'bg-[#12B76A] text-white'
                    : item.kind === 'missed'
                      ? 'bg-[#EF4444] text-white'
                      : item.kind === 'lab'
                        ? 'bg-[#8B5CF6] text-white'
                        : 'bg-[#2563EB] text-white';

                return (
                  <li key={item.id}>
                    <button
                      type="button"
                      onClick={() => {
                        if (item.kind === 'lab' && item.labReportId) {
                          setActiveLabReportId(item.labReportId);
                          setActivePage('labs');
                        } else if (item.kind === 'brief') {
                          setActivePage('brief');
                        } else {
                          setActivePage('timeline');
                        }
                      }}
                      className="flex w-full items-center gap-2.5 rounded-xl px-1.5 py-1 text-left transition-colors hover:bg-[var(--mt-surface-muted)]"
                    >
                      <span className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${badgeClass}`}>
                        {item.kind === 'taken' ? (
                          <Check className="h-3.5 w-3.5 stroke-[3]" aria-hidden="true" />
                        ) : item.kind === 'missed' ? (
                          <AlertCircle className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : item.kind === 'lab' ? (
                          <FlaskConical className="h-3.5 w-3.5" aria-hidden="true" />
                        ) : (
                          <Pill className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                      </span>
                      <span className="min-w-0 flex-1 text-xs leading-snug text-[var(--mt-fg)]">
                        <span className="font-semibold text-[var(--mt-fg-muted)]">
                          {formatShortDate(item.date)}
                        </span>{' '}
                        –{' '}
                        <span className="font-semibold">
                          {item.kind === 'lab'
                            ? 'Lab Report Uploaded'
                            : item.kind === 'missed'
                              ? `${item.title} Missed`
                              : item.kind === 'taken'
                                ? `${item.title} (Taken)`
                                : item.title}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        {/* Card 2: Quick Actions (4 tiles) */}
        <section className="mt-quick-actions md:col-span-1 xl:col-span-4 rounded-[26px] p-4 sm:p-5 flex flex-col justify-between">
          <div className="mb-3 flex items-center gap-2">
            <Zap className="h-5 w-5 fill-[#045E63] text-[#045E63] dark:fill-[#5CE1D3] dark:text-[#5CE1D3]" aria-hidden="true" />
            <h2 className="text-[17px] font-bold text-[var(--mt-fg)]">Quick Actions</h2>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            <button
              type="button"
              onClick={() => setActivePage('schedule')}
              className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/95 p-2 text-center shadow-sm transition-transform hover:-translate-y-0.5 dark:border-[var(--mt-border)] dark:bg-[var(--mt-surface)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#E3F5F3] text-[#04686C] dark:bg-[#103238] dark:text-[#7CE4E5]">
                <CalendarClock className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="text-[11px] font-bold leading-tight text-[var(--mt-fg)]">
                Update
                <br />
                Schedule
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActivePage('labs')}
              className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/95 p-2 text-center shadow-sm transition-transform hover:-translate-y-0.5 dark:border-[var(--mt-border)] dark:bg-[var(--mt-surface)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-950/60 dark:text-sky-300">
                <FileUp className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="text-[11px] font-bold leading-tight text-[var(--mt-fg)]">
                Upload
                <br />
                Lab Report
              </span>
            </button>

            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/95 p-2 text-center shadow-sm transition-transform hover:-translate-y-0.5 dark:border-[var(--mt-border)] dark:bg-[var(--mt-surface)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60 dark:text-emerald-300">
                <Share2 className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="text-[11px] font-bold leading-tight text-[var(--mt-fg)]">
                Share
                <br />
                Report
              </span>
            </button>

            <button
              type="button"
              onClick={() => setActivePage('brief')}
              className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-2xl border border-white/80 bg-white/95 p-2 text-center shadow-sm transition-transform hover:-translate-y-0.5 dark:border-[var(--mt-border)] dark:bg-[var(--mt-surface)]"
            >
              <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600 dark:bg-indigo-950/60 dark:text-indigo-300">
                <FileDown className="h-4.5 w-4.5" aria-hidden="true" />
              </span>
              <span className="text-[11px] font-bold leading-tight text-[var(--mt-fg)]">
                Download
                <br />
                Doctor Brief
              </span>
            </button>
          </div>
        </section>

        {/* Card 3: Helpful Tips warm card */}
        <section className="mt-tips-card md:col-span-2 xl:col-span-4 relative overflow-hidden rounded-[26px] p-4 sm:p-5 flex flex-col justify-between min-h-[168px] sm:min-h-[178px]">
          <div className="relative z-10 pr-20 sm:pr-28">
            <div className="flex items-center gap-2">
              <Lightbulb className="h-5 w-5 text-amber-600 fill-amber-300" aria-hidden="true" />
              <h2 className="text-[17px] font-bold text-[#3D2E05] dark:text-amber-100">
                Helpful Tips
              </h2>
            </div>

            <p className="mt-2.5 text-xs sm:text-[13px] font-medium leading-relaxed text-[#4E3D0B] dark:text-amber-100/90">
              {primaryAlertParam
                ? `Bring your ${BIOMARKER_BY_ID[primaryAlertParam.id].text[prefs.language].name} result to your next visit using the Doctor Brief.`
                : 'Take your medicines at the right time with water for better daily consistency!'}
            </p>
          </div>

          <div className="relative z-10 mt-3">
            <button
              type="button"
              onClick={() => setHelpModalOpen(true)}
              className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#064E54] px-4 text-xs font-bold text-white shadow-sm transition-colors hover:bg-[#043A3F]"
            >
              <span>Learn More</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>

          <div className="pointer-events-none absolute -right-3 -bottom-2 h-[116px] sm:h-[140px]">
            <GrandmotherWaterIllustration />
          </div>
        </section>
      </div>

      {/* Caregiver Missed-Dose Escalation Banner (v5 §3.5 — opens wa.me link, never auto-sends) */}
      {escalationSlots.length > 0 && pd.profile.caregiverPhone && (
        <section className="no-print flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50/90 px-4 py-3 text-xs sm:text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100">
          <div className="flex items-start gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" aria-hidden="true" />
            <span>
              <strong>Still not marked:</strong>{' '}
              {escalationSlots[0].slot.medicine.name} {escalationSlots[0].slot.medicine.dosage} (
              {escalationSlots[0].timeLabel})
            </span>
          </div>
          {(() => {
            const first = escalationSlots[0];
            const msg = buildCaregiverMissedMessage(
              pd.profile.name,
              pd.profile.caregiverName ?? 'Caregiver',
              first.slot.medicine.name,
              first.slot.medicine.dosage,
              first.timeLabel,
              prefs.language,
            );
            const url = buildCaregiverWhatsAppUrl(pd.profile.caregiverPhone, msg);
            return url ? (
              <a
                href={url}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[36px] items-center gap-1.5 rounded-full bg-[#16A34A] px-3.5 text-xs font-bold text-white hover:bg-[#15803D]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Message caregiver on WhatsApp</span>
              </a>
            ) : null;
          })()}
        </section>
      )}

      {/* Refill Alert Strip */}
      {lowStockMeds.length > 0 && (
        <section className="mt-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-5 py-3">
          <div className="flex flex-wrap items-center gap-2 text-xs sm:text-sm text-[var(--mt-fg)]">
            <Package className="h-4 w-4 text-amber-600 shrink-0" aria-hidden="true" />
            {lowStockMeds.map((med) => {
              const days = getRefillDaysLeft(med) ?? 0;
              return (
                <span key={med.id} className="inline-flex items-center gap-2">
                  <span>
                    <strong>{med.name}</strong>: {days} {t.common.daysLeft},{' '}
                    <span className="font-semibold text-amber-700 dark:text-amber-300">
                      {t.today.refillSoon}
                    </span>
                  </span>
                  <button
                    type="button"
                    onClick={() => handleCopyRefill(med.name, med.dosage, days)}
                    className="inline-flex items-center gap-1 rounded-lg border border-[var(--mt-border)] px-2 py-1 text-xs font-semibold hover:border-[#0D8E86]"
                  >
                    <Copy className="h-3 w-3" aria-hidden="true" />
                    <span>{t.common.copy}</span>
                  </button>
                  <a
                    href={buildWhatsAppShareUrl(
                      pd.profile.caregiverPhone,
                      `Hi, I need to refill ${med.name} ${med.dosage} (about ${days} days of stock remaining). Please confirm availability.`,
                    )}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-lg bg-[#16A34A] px-2 py-1 text-xs font-bold text-white hover:bg-[#15803D]"
                  >
                    <MessageCircle className="h-3 w-3" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                </span>
              );
            })}
          </div>
        </section>
      )}

      {/* Full Interactive Daily Dose Checklist */}
      {todaySlots.length > 0 && (
        <div ref={checklistRef} className="scroll-mt-4 space-y-3 pt-1">
          <div className="flex items-center gap-2">
            <Activity className="h-4 w-4 text-[#0D8E86]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[var(--mt-fg)]">Daily Dose Checklist</h2>
            <span className="text-xs font-medium tabular-nums text-[var(--mt-fg-muted)]">
              · {todayAdherence.taken}/{todayAdherence.scheduled} {t.today.takenOf} ·{' '}
              {todayAdherence.pending} {t.today.pending} · {todayAdherence.missed} {t.today.missed}
            </span>
          </div>

          {TIMING_ORDER.map((timing) => {
            const slots = groupedSlots[timing];
            if (slots.length === 0) return null;
            return (
              <section key={timing} className="mt-card overflow-hidden rounded-[22px]">
                <div className="flex items-center justify-between border-b border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-5 py-2.5">
                  <div className="flex items-center gap-2">
                    {timing === 'morning' ? (
                      <Sun className="h-4 w-4 text-amber-500" aria-hidden="true" />
                    ) : timing === 'afternoon' ? (
                      <Sunset className="h-4 w-4 text-orange-500" aria-hidden="true" />
                    ) : (
                      <Moon className="h-4 w-4 text-indigo-500" aria-hidden="true" />
                    )}
                    <h3 className="text-sm font-semibold text-[var(--mt-fg)]">
                      {getTimingLabel(timing, prefs.language)}
                    </h3>
                  </div>
                  <span className="text-xs font-medium tabular-nums text-[var(--mt-fg-muted)]">
                    {TIMING_WINDOWS[timing].label}
                  </span>
                </div>

                <ul className="divide-y divide-[var(--mt-border)]">
                  {slots.map((slot) => {
                    const log = pd.doseLogs[slot.key];
                    return (
                      <li
                        key={slot.key}
                        className="flex flex-col gap-2.5 px-5 py-3 sm:flex-row sm:items-center sm:justify-between"
                      >
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-sm font-bold text-[var(--mt-fg)]">
                              {slot.medicine.name}
                            </span>
                            <span className="text-xs font-medium text-[var(--mt-fg-muted)] tabular-nums">
                              {slot.medicine.dosage}
                            </span>
                            {slot.isOverdue && (
                              <span className="rounded-md border border-red-300 bg-red-50 px-2 py-0.5 text-[10px] font-semibold text-red-700 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200">
                                {t.today.overdue}
                              </span>
                            )}
                          </div>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--mt-fg-muted)]">
                            <span className="inline-flex items-center gap-1">
                              <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
                              {slot.medicine.mealRelation === 'before'
                                ? 'Take 30 min before food'
                                : slot.medicine.mealRelation === 'after'
                                  ? 'Take after your meal'
                                  : 'Take with food'}
                            </span>
                            {slot.state === 'taken' && slot.markedAt && (
                              <span className="tabular-nums text-emerald-700 dark:text-emerald-300">
                                · Taken{' '}
                                {new Date(slot.markedAt).toLocaleTimeString([], {
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })}
                                {log?.symptom ? ` · ${log.symptom}` : ''}
                              </span>
                            )}
                            {slot.state === 'missed' && (
                              <span className="text-red-700 dark:text-red-300">
                                · Missed{slot.reason ? ` (${slot.reason})` : ''}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleMarkTaken(slot)}
                            aria-pressed={slot.state === 'taken'}
                            className={`inline-flex min-h-[38px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                              slot.state === 'taken'
                                ? 'border-emerald-600 bg-emerald-600 text-white'
                                : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)] hover:border-emerald-500'
                            }`}
                          >
                            <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.today.markTaken}</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              if (slot.state === 'missed') {
                                setDoseState(slot.medicine, slot.timing, todayKey, 'pending');
                              } else {
                                setSelectedReason('Forgot');
                                setMissedTarget(slot);
                              }
                            }}
                            aria-pressed={slot.state === 'missed'}
                            className={`inline-flex min-h-[38px] flex-1 sm:flex-none items-center justify-center gap-1.5 rounded-xl border px-3.5 text-xs font-semibold transition-colors whitespace-nowrap ${
                              slot.state === 'missed'
                                ? 'border-red-600 bg-red-600 text-white'
                                : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)] hover:border-red-500'
                            }`}
                          >
                            <X className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                            <span>{t.today.markMissed}</span>
                          </button>
                        </div>
                      </li>
                    );
                  })}
                </ul>
              </section>
            );
          })}
        </div>
      )}

      {/* Weekly Adherence BarChart & Per-Medicine Bars */}
      {pd.medicines.filter((m) => m.status !== 'deleted').length > 0 && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="mt-card rounded-[24px] p-5">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-bold text-[var(--mt-fg)]">{t.today.weeklyChart}</h2>
              <span className="text-xs font-medium tabular-nums text-[var(--mt-fg-muted)]">
                Avg {chartWeekAdherence.averagePercent}%
              </span>
            </div>
            <div className="h-44 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartWeekAdherence.days} margin={{top: 8, right: 8, left: -20, bottom: 0}}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--mt-border)" vertical={false} />
                  <XAxis
                    dataKey="label"
                    tick={{fill: 'var(--mt-fg-muted)', fontSize: 12}}
                    axisLine={false}
                    tickLine={false}
                  />
                  <YAxis
                    domain={[0, 100]}
                    tick={{fill: 'var(--mt-fg-muted)', fontSize: 11}}
                    axisLine={false}
                    tickLine={false}
                    unit="%"
                  />
                  <Tooltip
                    formatter={(val: unknown) => [`${val}%`, 'Adherence']}
                    contentStyle={{
                      backgroundColor: 'var(--mt-surface)',
                      borderColor: 'var(--mt-border)',
                      borderRadius: '12px',
                      color: 'var(--mt-fg)',
                    }}
                  />
                  <ReferenceLine
                    y={chartWeekAdherence.averagePercent}
                    stroke="#0D8E86"
                    strokeDasharray="4 4"
                    strokeWidth={1.5}
                  />
                  <Bar dataKey="percent" fill="#0D9488" radius={[8, 8, 0, 0]} maxBarSize={36} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </section>

          <section className="mt-card rounded-[24px] p-5">
            <h2 className="mb-3 text-base font-bold text-[var(--mt-fg)]">{t.today.perMedicine}</h2>
            <ul className="space-y-3">
              {medStats.map((stat) => (
                <li key={stat.medicineId}>
                  <div className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate font-semibold text-[var(--mt-fg)]">
                      {stat.medicineName}{' '}
                      <span className="font-normal text-[var(--mt-fg-muted)]">{stat.dosage}</span>
                    </span>
                    <span className="shrink-0 font-bold tabular-nums text-[var(--mt-fg)]">
                      {stat.percent}% ({stat.taken}/{stat.scheduled})
                    </span>
                  </div>
                  <div className="mt-1.5 h-2.5 w-full overflow-hidden rounded-full bg-slate-200 dark:bg-slate-800">
                    <div
                      className={`h-full rounded-full transition-all duration-300 ${
                        stat.percent >= 80
                          ? 'bg-[#12B76A]'
                          : stat.percent >= 60
                            ? 'bg-amber-500'
                            : 'bg-red-600'
                      }`}
                      style={{width: `${stat.percent}%`}}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>
      )}

      {/* Caregiver weekly summary */}
      {dataset.profiles.length > 1 && (
        <section className="mt-card rounded-[24px] p-5">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-4 w-4 text-[#0D8E86]" aria-hidden="true" />
            <h2 className="text-base font-bold text-[var(--mt-fg)]">{t.today.caregiverSummary}</h2>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {dataset.profiles.map((p) => {
              const pStats = computePeriodAdherence(p.medicines, p.doseLogs, 7, now, false);
              return (
                <div
                  key={p.profile.id}
                  className="rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3.5"
                >
                  <p className="font-semibold text-[var(--mt-fg)]">{p.profile.name}</p>
                  <p className="text-xs text-[var(--mt-fg-muted)]">{p.profile.relation}</p>
                  <p className="mt-2 text-sm tabular-nums text-[var(--mt-fg)]">
                    <strong>{pStats.overallPercent}%</strong> · {pStats.totalTaken} taken ·{' '}
                    {pStats.totalMissed} missed
                  </p>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Missed-dose safety sheet modal */}
      <Modal
        open={Boolean(missedTarget)}
        onClose={() => setMissedTarget(null)}
        title={t.today.safetyTitle}
      >
        <div className="space-y-4">
          <div className="flex items-start gap-2.5 rounded-xl border border-amber-300 bg-amber-50 p-3.5 text-sm leading-relaxed text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100">
            <AlertTriangle className="h-5 w-5 shrink-0 mt-0.5 text-amber-600" aria-hidden="true" />
            <p>{t.today.safetyWarning}</p>
          </div>

          {missedTarget && (
            <p className="text-sm font-semibold text-[var(--mt-fg)]">
              {missedTarget.medicine.name} {missedTarget.medicine.dosage} ·{' '}
              {getTimingLabel(missedTarget.timing, prefs.language)}
            </p>
          )}

          <div>
            <p className="mb-2 text-xs font-semibold text-[var(--mt-fg-muted)]">
              {t.today.chooseReason}
            </p>
            <div className="flex flex-wrap gap-2">
              {MISSED_REASONS.map((reason) => (
                <button
                  key={reason}
                  type="button"
                  onClick={() => setSelectedReason(reason)}
                  aria-pressed={selectedReason === reason}
                  className={`min-h-[44px] rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                    selectedReason === reason
                      ? 'border-[#0D8E86] bg-[#0D8E86] text-white'
                      : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)] hover:border-[#0D8E86]'
                  }`}
                >
                  {reason}
                </button>
              ))}
            </div>
          </div>

          {selectedReason === 'Side effects' && (
            <div className="rounded-xl border border-red-300 bg-red-50 p-3 text-sm font-medium text-red-900 dark:border-red-800 dark:bg-red-950/70 dark:text-red-100">
              {t.today.sideEffectWarning}
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setMissedTarget(null)}
              className="min-h-[44px] rounded-xl border border-[var(--mt-border)] px-4 text-sm font-medium text-[var(--mt-fg)]"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleConfirmMissed}
              className="min-h-[44px] rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700"
            >
              {t.common.confirm}
            </button>
          </div>
        </div>
      </Modal>

      {/* Footer Utility Strip: Font Size, Theme & Language */}
      <section className="no-print mt-card flex flex-wrap items-center justify-between gap-3 rounded-2xl px-4 py-3 text-xs">
        <div className="flex items-center gap-1.5" role="group" aria-label="Text size">
          <span className="font-semibold text-[var(--mt-fg-muted)] mr-1">Text:</span>
          {(
            [
              {scale: 100 as TextScale, label: 'A-'},
              {scale: 125 as TextScale, label: 'A'},
              {scale: 150 as TextScale, label: 'A+'},
            ]
          ).map((item) => (
            <button
              key={item.scale}
              type="button"
              onClick={() => setTextScale(item.scale)}
              aria-pressed={prefs.textScale === item.scale}
              className={`min-h-[34px] min-w-[38px] rounded-lg border px-2 font-bold transition-colors ${
                prefs.textScale === item.scale
                  ? 'border-[#04686C] bg-[#04686C] text-white'
                  : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={() => setTheme(prefs.theme === 'dark' ? 'light' : 'dark')}
          className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 font-semibold text-[var(--mt-fg)] hover:border-[#0D8E86]"
        >
          {prefs.theme === 'dark' ? (
            <>
              <Sun className="h-3.5 w-3.5 text-amber-400" aria-hidden="true" />
              <span>Light</span>
            </>
          ) : (
            <>
              <Moon className="h-3.5 w-3.5 text-indigo-500" aria-hidden="true" />
              <span>Dark</span>
            </>
          )}
        </button>

        <div className="flex items-center gap-1" role="group" aria-label="Language">
          {(
            [
              {id: 'en' as Language, label: 'EN'},
              {id: 'hi' as Language, label: 'हिन्दी'},
              {id: 'mr' as Language, label: 'मराठी'},
            ]
          ).map((l) => (
            <button
              key={l.id}
              type="button"
              onClick={() => setLanguage(l.id)}
              aria-pressed={prefs.language === l.id}
              className={`min-h-[34px] rounded-lg border px-2.5 font-semibold transition-colors ${
                prefs.language === l.id
                  ? 'border-[#04686C] bg-[#04686C] text-white'
                  : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
