import {useEffect, useRef} from 'react';
import {AlarmModal} from './components/AlarmModal';
import {DemoBanner} from './components/DemoBanner';
import {Disclaimer} from './components/Disclaimer';
import {GuidedTour} from './components/GuidedTour';
import {Header} from './components/Header';
import {HelpSupportModal} from './components/HelpSupportModal';
import {OnboardingModal} from './components/OnboardingModal';
import {ShareReportModal} from './components/ShareReportModal';
import {Sidebar} from './components/Sidebar';
import {ToastContainer} from './components/Toast';
import {getSlotsForDate, toLocalDateKey} from './lib/doses';
import {showDoseNotification, unlockAlarmAudio} from './lib/notifications';
import {DoctorBriefPage} from './pages/DoctorBriefPage';
import {LabReportPage} from './pages/LabReportPage';
import {SchedulePage} from './pages/SchedulePage';
import {SettingsPage} from './pages/SettingsPage';
import {TimelinePage} from './pages/TimelinePage';
import {TodayPage} from './pages/TodayPage';
import {useActiveProfileData, useAppStore} from './store/useAppStore';

const FIRED_REMINDERS_KEY = 'mt_fired_reminders_v1';

function parseHHMMToMinutes(hhmm: string): number | null {
  const match = hhmm.match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return null;
  const h = Number(match[1]);
  const m = Number(match[2]);
  if (!Number.isFinite(h) || !Number.isFinite(m) || h < 0 || h > 23 || m < 0 || m > 59) {
    return null;
  }
  return h * 60 + m;
}

function loadFiredKeys(): Set<string> {
  try {
    const raw = window.localStorage.getItem(FIRED_REMINDERS_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.filter((x): x is string => typeof x === 'string')) : new Set();
  } catch {
    return new Set();
  }
}

function saveFiredKey(setRef: Set<string>, key: string): void {
  setRef.add(key);
  try {
    const items = [...setRef].slice(-40);
    window.localStorage.setItem(FIRED_REMINDERS_KEY, JSON.stringify(items));
  } catch {
    // ignore storage errors
  }
}

export default function App() {
  const prefs = useAppStore((s) => s.prefs);
  const activePage = useAppStore((s) => s.activePage);
  const setAiConfigured = useAppStore((s) => s.setAiConfigured);
  const openAlarm = useAppStore((s) => s.openAlarm);
  const pushToast = useAppStore((s) => s.pushToast);
  const pd = useActiveProfileData();
  const notifiedRef = useRef<Set<string>>(loadFiredKeys());
  const latestStateRef = useRef({prefs, pd});
  latestStateRef.current = {prefs, pd};

  useEffect(() => {
    const root = document.documentElement;
    root.classList.toggle('dark', prefs.theme === 'dark');
    root.classList.toggle('high-contrast', prefs.highContrast);
    root.classList.remove('text-scale-100', 'text-scale-125', 'text-scale-150');
    root.classList.add(`text-scale-${prefs.textScale}`);
    root.lang = prefs.language;
  }, [prefs.theme, prefs.highContrast, prefs.textScale, prefs.language]);

  useEffect(() => {
    let cancelled = false;
    const checkHealth = () => {
      fetch('/api/health')
        .then((res) => res.json())
        .then((data: {aiConfigured?: boolean}) => {
          if (!cancelled) setAiConfigured(Boolean(data.aiConfigured));
        })
        .catch(() => {
          if (!cancelled) setAiConfigured(false);
        });
    };
    checkHealth();
    const onFocus = () => {
      if (document.visibilityState === 'visible') checkHealth();
    };
    document.addEventListener('visibilitychange', onFocus);
    window.addEventListener('focus', onFocus);
    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', onFocus);
      window.removeEventListener('focus', onFocus);
    };
  }, [prefs.demoMode, setAiConfigured]);

  // Unlock WebAudio on first user gesture so scheduled chimes can play cleanly
  useEffect(() => {
    const unlock = () => unlockAlarmAudio();
    window.addEventListener('pointerdown', unlock, {once: true, passive: true});
    window.addEventListener('keydown', unlock, {once: true, passive: true});
    return () => {
      window.removeEventListener('pointerdown', unlock);
      window.removeEventListener('keydown', unlock);
    };
  }, []);

  // Reliable reminder checker: immediate check, 5s interval, visibility wake-up, 2h catch-up window
  useEffect(() => {
    const checkReminders = () => {
      const storeState = useAppStore.getState();
      const {prefs: curPrefs, pd: curPd} = latestStateRef.current;
      const now = new Date();

      // 1. Check snoozed alarm re-alert first (uses exact snoozedTiming!)
      if (storeState.snoozedUntilMs && now.getTime() >= storeState.snoozedUntilMs) {
        const targetTiming =
          storeState.snoozedTiming ??
          (now.getHours() < 12 ? 'morning' : now.getHours() < 17 ? 'afternoon' : 'night');
        useAppStore.setState({snoozedUntilMs: null, snoozedTiming: null});
        pushToast(`Snoozed ${targetTiming} reminder is due now.`, 'warning');
        showDoseNotification('MediTrack Lite Reminder', `Time for your ${targetTiming} medicines`);
        openAlarm(targetTiming, false);
        return;
      }

      if (!curPrefs.remindersEnabled || storeState.alarmTiming !== null) return;

      const nowMinutes = now.getHours() * 60 + now.getMinutes();
      const todayKey = toLocalDateKey(now);
      const slots = getSlotsForDate(curPd.medicines, curPd.doseLogs, todayKey, now);

      for (const timing of ['morning', 'afternoon', 'night'] as const) {
        const schedStr = curPrefs.reminderTimes[timing];
        const schedMinutes = parseHHMMToMinutes(schedStr);
        if (schedMinutes === null) continue;

        // Fire at exact minute OR catch up within 2 hours if tab was sleeping/opened late
        const minsPast = nowMinutes - schedMinutes;
        if (minsPast < 0 || minsPast > 120) continue;

        const pending = slots.filter((s) => s.timing === timing && s.state === 'pending');
        if (pending.length === 0) continue;

        const notifyKey = `${curPd.profile.id}__${todayKey}__${timing}__${schedStr}`;
        if (notifiedRef.current.has(notifyKey)) continue;

        saveFiredKey(notifiedRef.current, notifyKey);
        const names = pending.map((p) => `${p.medicine.name} ${p.medicine.dosage}`).join(', ');
        pushToast(`Reminder (${schedStr}): ${names}`, 'warning');
        showDoseNotification('MediTrack Lite Reminder', `Time for: ${names}`);
        openAlarm(timing, false);
        break;
      }
    };

    checkReminders();
    const interval = window.setInterval(checkReminders, 5000);
    const onVisibility = () => {
      if (document.visibilityState === 'visible') checkReminders();
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.clearInterval(interval);
      document.removeEventListener('visibilitychange', onVisibility);
    };
  }, [pushToast, openAlarm]);

  return (
    <div className="relative min-h-screen overflow-x-hidden bg-[var(--mt-bg)] text-[var(--mt-fg)]">
      {/* Subtle organic mint-aqua wave backdrop matching reference */}
      <svg
        viewBox="0 0 1440 420"
        preserveAspectRatio="none"
        className="no-print pointer-events-none fixed top-0 right-0 left-0 h-[360px] w-full opacity-55 dark:opacity-15"
        aria-hidden="true"
      >
        <path
          d="M680,0 C820,120 1050,60 1240,140 C1340,180 1400,200 1440,210 L1440,0 Z"
          fill="#CBECE8"
        />
        <path
          d="M420,260 C660,120 960,240 1220,90 C1320,30 1390,15 1440,10 L1440,280 C1180,320 760,360 420,260 Z"
          fill="#DCF3F0"
          opacity="0.7"
        />
      </svg>

      <div className="relative z-10 mx-auto flex max-w-[1440px] gap-6 p-3 sm:p-4 lg:p-5">
        <Sidebar />

        <div className="flex min-w-0 flex-1 flex-col">
          <DemoBanner />
          <Header />

          <main className="flex-1 pt-2">
            {activePage === 'today' && <TodayPage />}
            {activePage === 'schedule' && <SchedulePage />}
            {activePage === 'labs' && <LabReportPage />}
            {activePage === 'timeline' && <TimelinePage />}
            {activePage === 'brief' && <DoctorBriefPage />}
            {activePage === 'settings' && <SettingsPage />}
          </main>

          <Disclaimer />
        </div>
      </div>

      <AlarmModal />
      <HelpSupportModal />
      <GuidedTour />
      <ShareReportModal />
      <OnboardingModal />
      <ToastContainer />
    </div>
  );
}
