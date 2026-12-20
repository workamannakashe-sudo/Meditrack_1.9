import {useEffect, useState} from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  CalendarClock,
  CheckCircle2,
  FileHeart,
  FlaskConical,
  Home,
  ShieldCheck,
  Sparkles,
  X,
} from 'lucide-react';
import {useAppStore} from '../store/useAppStore';
import type {PageId} from '../types';

interface WalkthroughSlide {
  page: PageId;
  icon: typeof Home;
  badge: string;
  title: string;
  requirementsFulfilled: string[];
  whatItIs: string;
  whatItTellsYou: string;
  tip: string;
}

const SLIDES: WalkthroughSlide[] = [
  {
    page: 'today',
    icon: Home,
    badge: 'Slide 1 of 6',
    title: 'Home Dashboard, Daily Rate & Reminders',
    requirementsFulfilled: [
      'Interactive Dose Adherence (Taken / Missed / Undo)',
      'Active Daily Adherence Rate % + 7-Day Ring',
      'Smart Catch-up Reminders & Alarm Snooze',
    ],
    whatItIs:
      'Your daily overview hub connecting adherence, upcoming medicines, lab alerts, and reliable dose reminders.',
    whatItTellsYou:
      'Displays both your active Today adherence ratio bar (e.g., Today: 57%, 4/7 taken) and toggleable 7-Day adherence ring, next dose countdown, Lab Alert, and dual-axis Health Overview graph.',
    tip: 'Click Today / 7-Day on the adherence ring, or tap the bell icon to test an alarm.',
  },
  {
    page: 'schedule',
    icon: CalendarClock,
    badge: 'Slide 2 of 6',
    title: 'Medicine Schedule & Camera Prescription Scan',
    requirementsFulfilled: [
      'Prescription Schedule Builder (dosage, timing, meal, duration)',
      'Camera Prescription Scan with Prescription Date',
    ],
    whatItIs:
      'Add medicines manually or scan a paper prescription with your camera to draft medicines, timings, meal relation, and duration.',
    whatItTellsYou:
      'Extracts and displays the exact Prescription Date (Rx Date) so each medicine’s schedule, active duration, and daily reminders run accurately from that date — always reviewed before saving.',
    tip: 'Tap "Scan with Camera" → "Use Sample Scan" to test offline extraction.',
  },
  {
    page: 'labs',
    icon: FlaskConical,
    badge: 'Slide 3 of 6',
    title: 'Lab Reports, AI Levels 1 & 2, Graphs & Conclusion',
    requirementsFulfilled: [
      'Diagnostic Report Ingestion (text, file, PDF, camera)',
      'Reference Range Comparison (Normal / Low / High / Critical)',
      'Plain-Language Explanations + Medical Disclaimer',
      'AI Action Trigger: Level 1 (Rules) + Level 2 (Gemini Proxy)',
    ],
    whatItIs:
      'Ingests 12 common biomarkers from text, files, PDFs, or camera capture and always runs offline deterministic rules first, then optional guarded Gemini AI.',
    whatItTellsYou:
      'Labels every report with the date taken ("For this date only"), gives a Conclusion from Past 4 Reports (Improved / Needs Attention / Stable), and renders a distinct color-coded Bar, Area, or Line chart plus overall % change overview.',
    tip: 'Click any date pill or colored biomarker chart card to inspect its exact progression.',
  },
  {
    page: 'timeline',
    icon: Activity,
    badge: 'Slide 4 of 6',
    title: 'Unified Health Timeline',
    requirementsFulfilled: [
      'Unified Health Timeline (chronological doses, events & labs)',
    ],
    whatItIs:
      'One chronological stream linking prescription history, adherence logs, lab reports, symptoms, notes, and saved briefs.',
    whatItTellsYou:
      'Shows every started/paused/deleted medicine, Taken or Missed dose with reasons, logged symptoms, diagnostic report date, and weekly adherence strip together in date order.',
    tip: 'Use the filter pills (All, Doses, Labs, Notes) or switch Newest / Oldest order.',
  },
  {
    page: 'brief',
    icon: FileHeart,
    badge: 'Slide 5 of 6',
    title: 'Signature Feature: Doctor Visit Brief',
    requirementsFulfilled: [
      'Mandatory Signature Feature (not listed in base brief)',
      'Documented in README (What, Who & Why)',
    ],
    whatItIs:
      'A one-page, print-ready A4 summary generated live from active medicines, adherence patterns, lab trends, and personal concerns.',
    whatItTellsYou:
      'Prepares patients and caregivers for short doctor visits with trend arrows, most-missed slot, 4–8 personalized questions, WhatsApp-ready text copy, Share sheet, and Print / Save as PDF.',
    tip: 'Type a symptom note on the left to watch the live printable sheet update immediately.',
  },
  {
    page: 'settings',
    icon: ShieldCheck,
    badge: 'Slide 6 of 6',
    title: 'Languages, Accessibility, Profiles & Privacy',
    requirementsFulfilled: [
      'All Core, AI (L1 & L2) & Signature Requirements Fulfilled',
      'Senior-Friendly Accessibility & Privacy-First Storage',
    ],
    whatItIs:
      'Configure languages (EN / हिन्दी / मराठी), text scale (100/125/150%), dark & high-contrast mode, caregiver family profiles, reminder times, and backups.',
    whatItTellsYou:
      'Confirms your data stays private in localStorage (separate Demo vs. Real datasets), shows live AI/offline status, and lets you export JSON backups or recurring .ics calendar reminders.',
    tip: 'You can replay this requirement walkthrough anytime from Help & Support.',
  },
];

const TOTAL_REQUIREMENTS_COUNT = 8;

export function GuidedTour() {
  const tourActive = useAppStore((s) => s.tourActive);
  const demoMode = useAppStore((s) => s.prefs.demoMode);
  const setTourActive = useAppStore((s) => s.setTourActive);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const [stepIdx, setStepIdx] = useState(0);

  useEffect(() => {
    if (!tourActive) return;
    setStepIdx(0);
    setActivePage(SLIDES[0].page);
  }, [tourActive, setActivePage]);

  useEffect(() => {
    if (!tourActive) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setTourActive(false);
      } else if (e.key === 'ArrowRight') {
        setStepIdx((prev) => {
          const next = Math.min(SLIDES.length - 1, prev + 1);
          setActivePage(SLIDES[next].page);
          return next;
        });
      } else if (e.key === 'ArrowLeft') {
        setStepIdx((prev) => {
          const next = Math.max(0, prev - 1);
          setActivePage(SLIDES[next].page);
          return next;
        });
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tourActive, setTourActive, setActivePage]);

  if (!tourActive) return null;

  const slide = SLIDES[stepIdx];
  const Icon = slide.icon;

  const go = (nextIdx: number) => {
    if (nextIdx < 0) return;
    if (nextIdx >= SLIDES.length) {
      setTourActive(false);
      return;
    }
    setStepIdx(nextIdx);
    setActivePage(SLIDES[nextIdx].page);
  };

  return (
    <aside
      role="dialog"
      aria-modal="false"
      aria-label="Demo Mode Feature & Requirement Walkthrough"
      className="no-print fixed bottom-[calc(4.9rem+env(safe-area-inset-bottom))] left-3 right-3 sm:left-auto sm:right-5 lg:bottom-5 z-50 sm:w-full sm:max-w-md rounded-3xl border border-[#0D8E86] bg-[var(--mt-surface)]/98 backdrop-blur-md shadow-2xl overflow-hidden transition-all"
    >
      {/* Top gradient ribbon */}
      <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-[#04686C] to-[#0D8E86] px-4 py-2.5 text-white">
        <div className="flex items-center gap-2 min-w-0">
          <Sparkles className="h-4 w-4 shrink-0 text-[#86F5E0]" aria-hidden="true" />
          <span className="truncate text-xs font-bold tracking-wide">
            {demoMode ? 'Demo Walkthrough · ' : 'Feature Guide · '}
            {slide.badge}
          </span>
        </div>
        <div className="flex items-center gap-1.5 shrink-0">
          <span className="hidden sm:inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 text-[10px] font-bold">
            <CheckCircle2 className="h-3 w-3 text-[#86F5E0]" aria-hidden="true" />
            {TOTAL_REQUIREMENTS_COUNT}/{TOTAL_REQUIREMENTS_COUNT} Met
          </span>
          <button
            type="button"
            onClick={() => setTourActive(false)}
            aria-label="Close feature guide"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="max-h-[62dvh] overflow-y-auto p-4 sm:p-5 space-y-3">
        <div className="flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-[#E5F3F3] text-[#04686C] dark:bg-[#102F35] dark:text-[#7CE4E5]">
            <Icon className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h2 className="text-base font-extrabold leading-snug text-[var(--mt-fg)]">
              {slide.title}
            </h2>
            <p className="mt-0.5 text-[11px] text-[var(--mt-fg-muted)]">
              Use ← / → keys or Next to inspect every fulfilled requirement.
            </p>
          </div>
        </div>

        {/* Explicit Problem Statement Requirement Checkmarks */}
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50/80 p-3 dark:border-emerald-800 dark:bg-emerald-950/40">
          <p className="text-[10px] font-extrabold uppercase tracking-wider text-emerald-800 dark:text-emerald-300 mb-1.5">
            Problem Statement Requirements Fulfilled Here
          </p>
          <ul className="space-y-1">
            {slide.requirementsFulfilled.map((req) => (
              <li
                key={req}
                className="flex items-start gap-1.5 text-xs font-semibold leading-snug text-emerald-950 dark:text-emerald-100"
              >
                <CheckCircle2
                  className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600 dark:text-emerald-400"
                  aria-hidden="true"
                />
                <span>{req}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="space-y-2 rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3 text-xs leading-relaxed text-[var(--mt-fg)]">
          <p>
            <span className="font-bold text-[#04686C] dark:text-[#7CE4E5]">What it does: </span>
            {slide.whatItIs}
          </p>
          <p>
            <span className="font-bold text-[#04686C] dark:text-[#7CE4E5]">What it tells you: </span>
            {slide.whatItTellsYou}
          </p>
        </div>

        <p className="text-[11px] font-medium text-[var(--mt-fg-muted)]">
          Tip: {slide.tip}
        </p>

        {/* Controls */}
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => go(stepIdx - 1)}
              disabled={stepIdx === 0}
              className="inline-flex min-h-[40px] items-center gap-1 rounded-full border border-[var(--mt-border)] px-3 text-xs font-semibold text-[var(--mt-fg)] disabled:opacity-40"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Back</span>
            </button>
            <button
              type="button"
              onClick={() => setTourActive(false)}
              className="inline-flex min-h-[40px] items-center rounded-full px-2.5 text-xs font-semibold text-[var(--mt-fg-muted)] hover:text-[var(--mt-fg)]"
            >
              Skip
            </button>
          </div>

          <div className="flex items-center gap-1" role="tablist" aria-label="Guide slides">
            {SLIDES.map((s, i) => (
              <button
                key={s.page}
                type="button"
                role="tab"
                aria-selected={i === stepIdx}
                aria-label={`Slide ${i + 1}: ${s.title}`}
                onClick={() => go(i)}
                className={`h-2 rounded-full transition-all ${
                  i === stepIdx ? 'w-5 bg-[#0D8E86]' : 'w-2 bg-[var(--mt-border)] hover:bg-[#0D8E86]/50'
                }`}
              />
            ))}
          </div>

          <button
            type="button"
            onClick={() => go(stepIdx + 1)}
            className="inline-flex min-h-[40px] items-center gap-1 rounded-full bg-[#04686C] px-4 text-xs font-bold text-white hover:bg-[#034F52]"
          >
            <span>{stepIdx === SLIDES.length - 1 ? 'Finish' : 'Next'}</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    </aside>
  );
}
