import {useEffect, useMemo, useRef} from 'react';
import {AlarmClock, Check, CheckCheck, Utensils, Volume2, VolumeX, X} from 'lucide-react';
import {getSlotsForDate, toLocalDateKey} from '../lib/doses';
import {getTimingLabel} from '../lib/i18n';
import {playAlarmChime, triggerAlarmVibration} from '../lib/notifications';
import {useActiveProfileData, useAppStore} from '../store/useAppStore';
import {CapsuleIcon, getCapsuleTone} from './CapsuleIcon';

export function AlarmModal() {
  const alarmTiming = useAppStore((s) => s.alarmTiming);
  const alarmIsTest = useAppStore((s) => s.alarmIsTest);
  const closeAlarm = useAppStore((s) => s.closeAlarm);
  const snoozeAlarm = useAppStore((s) => s.snoozeAlarm);
  const setDoseState = useAppStore((s) => s.setDoseState);
  const pushToast = useAppStore((s) => s.pushToast);
  const prefs = useAppStore((s) => s.prefs);
  const setAlarmSoundEnabled = useAppStore((s) => s.setAlarmSoundEnabled);
  const pd = useActiveProfileData();

  const soundEnabled = prefs.alarmSoundEnabled ?? true;
  const stopChimeRef = useRef<(() => void) | null>(null);

  const todayKey = toLocalDateKey();
  const dueSlots = useMemo(() => {
    if (!alarmTiming) return [];
    const all = getSlotsForDate(pd.medicines, pd.doseLogs, todayKey);
    const matched = all.filter((s) => s.timing === alarmTiming);
    if (matched.length > 0) return matched;
    return all.slice(0, 2);
  }, [alarmTiming, pd.medicines, pd.doseLogs, todayKey]);

  useEffect(() => {
    if (!alarmTiming) {
      stopChimeRef.current?.();
      stopChimeRef.current = null;
      return;
    }

    triggerAlarmVibration();
    if (soundEnabled) {
      stopChimeRef.current = playAlarmChime();
    }

    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') closeAlarm();
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
      stopChimeRef.current?.();
      stopChimeRef.current = null;
    };
  }, [alarmTiming, soundEnabled, closeAlarm]);

  if (!alarmTiming) return null;

  const handleTakenAll = () => {
    for (const s of dueSlots) {
      if (s.state !== 'taken') {
        setDoseState(s.medicine, s.timing, todayKey, 'taken');
      }
    }
    pushToast('All due doses marked as taken.', 'success');
    closeAlarm();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="alarm-sheet-title"
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#02292E]/75 p-0 sm:p-4 backdrop-blur-sm"
    >
      <div className="w-full max-w-lg max-h-[92dvh] overflow-y-auto rounded-t-3xl sm:rounded-[28px] border border-[var(--mt-border)] bg-[var(--mt-surface)] p-5 sm:p-6 pb-[calc(1.25rem+env(safe-area-inset-bottom))] sm:pb-6 shadow-2xl">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-[#E3F5F3] text-[#04686C] dark:bg-[#103238] dark:text-[#7CE4E5]">
              <AlarmClock className="h-6 w-6" aria-hidden="true" />
            </span>
            <div>
              <h2 id="alarm-sheet-title" className="text-xl font-extrabold text-[var(--mt-fg)]">
                Time for your {getTimingLabel(alarmTiming, prefs.language)} medicines
              </h2>
              <p className="text-xs text-[var(--mt-fg-muted)]">
                {alarmIsTest ? 'Demo test alarm preview · ' : ''}
                {pd.profile.name}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setAlarmSoundEnabled(!soundEnabled)}
              aria-label={soundEnabled ? 'Mute alarm sound' : 'Enable alarm sound'}
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--mt-border)] text-[var(--mt-fg)] hover:border-[#0D8E86]"
            >
              {soundEnabled ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={closeAlarm}
              aria-label="Close alarm"
              className="flex h-9 w-9 items-center justify-center rounded-full border border-[var(--mt-border)] text-[var(--mt-fg)] hover:border-[#0D8E86]"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <ul className="mt-5 space-y-2.5">
          {dueSlots.length === 0 ? (
            <li className="rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-4 text-center text-sm text-[var(--mt-fg-muted)]">
              No active medicines scheduled for this slot.
            </li>
          ) : (
            dueSlots.map((slot, idx) => (
              <li
                key={slot.key}
                className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3"
              >
                <div className="flex min-w-0 items-center gap-2.5">
                  <CapsuleIcon tone={getCapsuleTone(idx)} />
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-[var(--mt-fg)]">
                      {slot.medicine.name} {slot.medicine.dosage}
                    </p>
                    <p className="flex items-center gap-1 text-xs text-[var(--mt-fg-muted)]">
                      <Utensils className="h-3 w-3" aria-hidden="true" />
                      {slot.medicine.mealRelation === 'before'
                        ? 'Take 30 min before food'
                        : slot.medicine.mealRelation === 'after'
                          ? 'Take after your meal'
                          : 'Take with food'}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0 sm:justify-end">
                  <button
                    type="button"
                    onClick={() => {
                      setDoseState(slot.medicine, slot.timing, todayKey, 'taken');
                      pushToast(`${slot.medicine.name} marked taken.`, 'success');
                    }}
                    className={`inline-flex flex-1 sm:flex-none justify-center min-h-[44px] sm:min-h-[38px] items-center gap-1 rounded-xl px-3.5 text-xs font-bold ${
                      slot.state === 'taken'
                        ? 'bg-emerald-600 text-white'
                        : 'border border-[#0D8E86] bg-white text-[#04686C] hover:bg-[#E3F5F3] dark:bg-transparent dark:text-[#7CE4E5]'
                    }`}
                  >
                    <Check className="h-3.5 w-3.5" />
                    <span>{slot.state === 'taken' ? 'Taken' : 'Take'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setDoseState(slot.medicine, slot.timing, todayKey, 'missed', 'Forgot');
                      pushToast(`${slot.medicine.name} skipped. Don't double your next dose.`, 'warning');
                    }}
                    className="inline-flex min-h-[44px] sm:min-h-[38px] items-center justify-center rounded-xl border border-[var(--mt-border)] px-3.5 text-xs font-semibold text-[var(--mt-fg-muted)] hover:border-red-400 hover:text-red-600"
                  >
                    Skip
                  </button>
                </div>
              </li>
            ))
          )}
        </ul>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span className="text-[11px] font-semibold text-[var(--mt-fg-muted)] mr-1">Snooze:</span>
            {[5, 10, 30].map((min) => (
              <button
                key={min}
                type="button"
                onClick={() => snoozeAlarm(min, alarmTiming)}
                className="min-h-[36px] rounded-full border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0D8E86]"
              >
                {min}m
              </button>
            ))}
          </div>

          {dueSlots.length > 0 && (
            <button
              type="button"
              onClick={handleTakenAll}
              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-full bg-[#12B76A] px-5 text-xs font-bold text-white shadow-sm hover:bg-[#0E9F5B]"
            >
              <CheckCheck className="h-4 w-4" aria-hidden="true" />
              <span>Taken all</span>
            </button>
          )}
        </div>

        <p className="mt-4 text-[11px] leading-snug text-[var(--mt-fg-muted)]">
          Reminders play while MediTrack Lite is open. Export your schedule as a calendar (.ics) file in Settings for phone backup alerts.
        </p>
      </div>
    </div>
  );
}
