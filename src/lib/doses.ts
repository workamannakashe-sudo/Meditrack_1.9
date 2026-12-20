import {addDays, differenceInCalendarDays, format, parseISO} from 'date-fns';
import type {
  DoseLog,
  DoseState,
  Medicine,
  MissedReason,
  ReminderTimes,
  Timing,
} from '../types';

export const TIMING_ORDER: Timing[] = ['morning', 'afternoon', 'night'];

export const TIMING_WINDOWS: Record<Timing, {startHour: number; endHour: number; endMinute: number; label: string}> = {
  morning: {startHour: 6, endHour: 11, endMinute: 59, label: '06:00–11:59'},
  afternoon: {startHour: 12, endHour: 16, endMinute: 59, label: '12:00–16:59'},
  night: {startHour: 17, endHour: 23, endMinute: 59, label: '17:00–23:59'},
};

export function toLocalDateKey(date: Date = new Date()): string {
  return format(date, 'yyyy-MM-dd');
}

export function getLocalOffsetDateKey(offsetDays: number, baseDate: Date = new Date()): string {
  return format(addDays(baseDate, offsetDays), 'yyyy-MM-dd');
}

export function getDoseKey(medicineId: string, timing: Timing, dateKey: string): string {
  return `${medicineId}__${timing}__${dateKey}`;
}

export function getMedicineEndDate(med: Medicine): string {
  const start = parseISO(med.startDate);
  const end = addDays(start, Math.max(0, med.durationDays - 1));
  return format(end, 'yyyy-MM-dd');
}

export function getMedicineDaysLeft(med: Medicine, todayKey: string = toLocalDateKey()): number {
  const end = parseISO(getMedicineEndDate(med));
  const today = parseISO(todayKey);
  if (med.startDate > todayKey) {
    return med.durationDays;
  }
  const diff = differenceInCalendarDays(end, today) + 1;
  return Math.max(0, diff);
}

export function isMedicineCompleted(med: Medicine, todayKey: string = toLocalDateKey()): boolean {
  return todayKey > getMedicineEndDate(med);
}

export function isMedicineActiveOnDate(med: Medicine, dateKey: string): boolean {
  if (med.status !== 'active') return false;
  if (dateKey < med.startDate) return false;
  if (dateKey > getMedicineEndDate(med)) return false;
  return true;
}

export function getRefillDaysLeft(med: Medicine): number | null {
  if (med.pillsInStock === undefined || med.pillsInStock === null || med.timings.length === 0) {
    return null;
  }
  return Math.floor(med.pillsInStock / med.timings.length);
}

export function isLowStock(med: Medicine): boolean {
  const days = getRefillDaysLeft(med);
  return days !== null && days <= 5;
}

export interface DoseSlot {
  key: string;
  medicine: Medicine;
  timing: Timing;
  date: string;
  state: DoseState;
  markedAt?: string;
  reason?: MissedReason;
  isOverdue: boolean;
}

export function isSlotWindowPassed(timing: Timing, dateKey: string, now: Date = new Date()): boolean {
  const todayKey = toLocalDateKey(now);
  if (dateKey < todayKey) return true;
  if (dateKey > todayKey) return false;
  const win = TIMING_WINDOWS[timing];
  const currentMins = now.getHours() * 60 + now.getMinutes();
  const endMins = win.endHour * 60 + win.endMinute;
  return currentMins > endMins;
}

export function getSlotsForDate(
  medicines: Medicine[],
  doseLogs: Record<string, DoseLog>,
  dateKey: string,
  now: Date = new Date(),
): DoseSlot[] {
  const slots: DoseSlot[] = [];
  for (const timing of TIMING_ORDER) {
    for (const med of medicines) {
      if (!isMedicineActiveOnDate(med, dateKey)) continue;
      if (!med.timings.includes(timing)) continue;
      const key = getDoseKey(med.id, timing, dateKey);
      const log = doseLogs[key];
      const state: DoseState = log?.state ?? 'pending';
      const isOverdue = state === 'pending' && isSlotWindowPassed(timing, dateKey, now);
      slots.push({
        key,
        medicine: med,
        timing,
        date: dateKey,
        state,
        markedAt: log?.markedAt,
        reason: log?.reason,
        isOverdue,
      });
    }
  }
  return slots;
}

export interface DayAdherence {
  date: string;
  label: string;
  scheduled: number;
  taken: number;
  missed: number;
  pending: number;
  percent: number;
}

export function computeDayAdherence(
  medicines: Medicine[],
  doseLogs: Record<string, DoseLog>,
  dateKey: string,
  todayKey: string = toLocalDateKey(),
): DayAdherence {
  const slots = getSlotsForDate(medicines, doseLogs, dateKey);
  const scheduled = slots.length;
  const isPastDay = dateKey < todayKey;
  let taken = 0;
  let missed = 0;
  let pending = 0;

  for (const slot of slots) {
    if (slot.state === 'taken') {
      taken += 1;
    } else if (slot.state === 'missed') {
      missed += 1;
    } else if (isPastDay) {
      // Unmarked past slots count as Missed
      missed += 1;
    } else {
      pending += 1;
    }
  }

  const percent = scheduled > 0 ? Math.round((taken / scheduled) * 100) : 0;
  return {
    date: dateKey,
    label: format(parseISO(dateKey), 'EEE'),
    scheduled,
    taken,
    missed,
    pending,
    percent,
  };
}

export function computePeriodAdherence(
  medicines: Medicine[],
  doseLogs: Record<string, DoseLog>,
  days: number,
  today: Date = new Date(),
  includeToday = false,
): {
  days: DayAdherence[];
  totalScheduled: number;
  totalTaken: number;
  totalMissed: number;
  overallPercent: number;
  averagePercent: number;
} {
  const todayKey = toLocalDateKey(today);
  const dayList: DayAdherence[] = [];
  const startOffset = includeToday ? -(days - 1) : -days;
  const endOffset = includeToday ? 0 : -1;

  for (let offset = startOffset; offset <= endOffset; offset += 1) {
    const dk = getLocalOffsetDateKey(offset, today);
    dayList.push(computeDayAdherence(medicines, doseLogs, dk, todayKey));
  }

  const totalScheduled = dayList.reduce((acc, d) => acc + d.scheduled, 0);
  const totalTaken = dayList.reduce((acc, d) => acc + d.taken, 0);
  const totalMissed = dayList.reduce((acc, d) => acc + d.missed, 0);
  const overallPercent = totalScheduled > 0 ? Math.round((totalTaken / totalScheduled) * 100) : 0;
  const activeDays = dayList.filter((d) => d.scheduled > 0);
  const averagePercent =
    activeDays.length > 0
      ? Math.round(activeDays.reduce((acc, d) => acc + d.percent, 0) / activeDays.length)
      : 0;

  return {
    days: dayList,
    totalScheduled,
    totalTaken,
    totalMissed,
    overallPercent,
    averagePercent,
  };
}

export interface MedicineAdherenceStat {
  medicineId: string;
  medicineName: string;
  dosage: string;
  scheduled: number;
  taken: number;
  missed: number;
  percent: number;
}

export function computePerMedicineAdherence(
  medicines: Medicine[],
  doseLogs: Record<string, DoseLog>,
  days: number = 7,
  today: Date = new Date(),
): MedicineAdherenceStat[] {
  const todayKey = toLocalDateKey(today);
  const activeMeds = medicines.filter((m) => m.status !== 'deleted');
  const stats: MedicineAdherenceStat[] = [];

  for (const med of activeMeds) {
    let scheduled = 0;
    let taken = 0;
    let missed = 0;

    for (let offset = -days; offset <= -1; offset += 1) {
      const dk = getLocalOffsetDateKey(offset, today);
      if (!isMedicineActiveOnDate(med, dk)) continue;
      for (const timing of med.timings) {
        scheduled += 1;
        const key = getDoseKey(med.id, timing, dk);
        const log = doseLogs[key];
        if (log?.state === 'taken') taken += 1;
        else if (log?.state === 'missed' || dk < todayKey) missed += 1;
      }
    }

    // Also include today's already-marked taken/missed doses for responsive feedback
    for (const timing of med.timings) {
      if (!isMedicineActiveOnDate(med, todayKey)) continue;
      const key = getDoseKey(med.id, timing, todayKey);
      const log = doseLogs[key];
      if (log?.state === 'taken') {
        scheduled += 1;
        taken += 1;
      } else if (log?.state === 'missed') {
        scheduled += 1;
        missed += 1;
      }
    }

    stats.push({
      medicineId: med.id,
      medicineName: med.name,
      dosage: med.dosage,
      scheduled,
      taken,
      missed,
      percent: scheduled > 0 ? Math.round((taken / scheduled) * 100) : 0,
    });
  }

  return stats;
}

export function computeStreak(
  medicines: Medicine[],
  doseLogs: Record<string, DoseLog>,
  today: Date = new Date(),
  maxLookback: number = 60,
): number {
  const todayKey = toLocalDateKey(today);
  let streak = 0;

  // Check if today is already 100% done; if so include it, otherwise count backwards from yesterday
  const todayStats = computeDayAdherence(medicines, doseLogs, todayKey, todayKey);
  const startOffset =
    todayStats.scheduled > 0 && todayStats.taken === todayStats.scheduled ? 0 : -1;

  for (let offset = startOffset; offset >= -maxLookback; offset -= 1) {
    const dk = getLocalOffsetDateKey(offset, today);
    const stats = computeDayAdherence(medicines, doseLogs, dk, todayKey);
    if (stats.scheduled === 0) break;
    if (stats.taken === stats.scheduled) {
      streak += 1;
    } else {
      break;
    }
  }

  return streak;
}

export interface MissedPattern {
  medicineId: string;
  medicineName: string;
  timing: Timing;
  missedCount: number;
}

export function computeMissedPatterns(
  medicines: Medicine[],
  doseLogs: Record<string, DoseLog>,
  days: number = 7,
  today: Date = new Date(),
): {
  topPattern: MissedPattern | null;
  topReason: {reason: MissedReason; count: number} | null;
} {
  const todayKey = toLocalDateKey(today);
  const patternMap = new Map<string, MissedPattern>();
  const reasonMap = new Map<MissedReason, number>();

  for (let offset = -days; offset <= 0; offset += 1) {
    const dk = getLocalOffsetDateKey(offset, today);
    const isPastDay = dk < todayKey;

    for (const med of medicines) {
      if (med.status === 'deleted') continue;
      if (!isMedicineActiveOnDate(med, dk)) continue;

      for (const timing of med.timings) {
        const key = getDoseKey(med.id, timing, dk);
        const log = doseLogs[key];
        const isMissed = log?.state === 'missed' || (isPastDay && (!log || log.state === 'pending'));
        if (!isMissed) continue;

        const pKey = `${med.id}__${timing}`;
        const existing = patternMap.get(pKey);
        if (existing) {
          existing.missedCount += 1;
        } else {
          patternMap.set(pKey, {
            medicineId: med.id,
            medicineName: med.name,
            timing,
            missedCount: 1,
          });
        }

        if (log?.reason) {
          reasonMap.set(log.reason, (reasonMap.get(log.reason) ?? 0) + 1);
        }
      }
    }
  }

  let topPattern: MissedPattern | null = null;
  for (const pat of patternMap.values()) {
    if (!topPattern || pat.missedCount > topPattern.missedCount) {
      topPattern = pat;
    }
  }

  let topReason: {reason: MissedReason; count: number} | null = null;
  for (const [reason, count] of reasonMap.entries()) {
    if (!topReason || count > topReason.count) {
      topReason = {reason, count};
    }
  }

  return {topPattern, topReason};
}

export interface NextDoseInfo {
  slot: DoseSlot;
  timeLabel: string;
  minutesAway: number;
  countdownText: string;
}

export function getNextPendingDose(
  medicines: Medicine[],
  doseLogs: Record<string, DoseLog>,
  reminderTimes: ReminderTimes,
  now: Date = new Date(),
): NextDoseInfo | null {
  const todayKey = toLocalDateKey(now);
  const todaySlots = getSlotsForDate(medicines, doseLogs, todayKey, now);
  const pending = todaySlots.filter((s) => s.state === 'pending');
  if (pending.length === 0) return null;

  const nowMins = now.getHours() * 60 + now.getMinutes();

  for (const slot of pending) {
    const timeStr = reminderTimes[slot.timing];
    const [hh, mm] = timeStr.split(':').map((n) => Number(n));
    const slotMins = hh * 60 + mm;
    const diff = slotMins - nowMins;
    const formattedTime = formatTime12h(timeStr);

    if (diff >= 0) {
      const hrs = Math.floor(diff / 60);
      const mins = diff % 60;
      const countdownText =
        hrs > 0 ? `in ${hrs}h ${mins}m` : diff === 0 ? 'due now' : `in ${mins} min`;
      return {
        slot,
        timeLabel: formattedTime,
        minutesAway: diff,
        countdownText,
      };
    }
  }

  // If all pending slot times already passed today, surface the earliest overdue one
  const fallback = pending[0];
  return {
    slot: fallback,
    timeLabel: formatTime12h(reminderTimes[fallback.timing]),
    minutesAway: -1,
    countdownText: 'overdue',
  };
}

export function formatTime12h(hhmm: string): string {
  const [hStr, mStr] = hhmm.split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  const suffix = h >= 12 ? 'PM' : 'AM';
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${String(m).padStart(2, '0')} ${suffix}`;
}
