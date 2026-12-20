import {describe, expect, it} from 'vitest';
import {
  computeDayAdherence,
  computeStreak,
  getDoseKey,
  getRefillDaysLeft,
  isMedicineActiveOnDate,
} from '../lib/doses';
import type {DoseLog, Medicine} from '../types';

const sampleMed: Medicine = {
  id: 'm1',
  name: 'Metformin',
  dosage: '500mg',
  timings: ['morning', 'night'],
  mealRelation: 'after',
  durationDays: 10,
  startDate: '2026-12-10',
  pillsInStock: 6,
  status: 'active',
  createdAt: '2026-12-10T00:00:00.000Z',
};

describe('doses math', () => {
  it('excludes future, paused, deleted, and completed medicines', () => {
    expect(isMedicineActiveOnDate(sampleMed, '2026-12-09')).toBe(false);
    expect(isMedicineActiveOnDate(sampleMed, '2026-12-10')).toBe(true);
    expect(isMedicineActiveOnDate(sampleMed, '2026-12-20')).toBe(false);
    expect(isMedicineActiveOnDate({...sampleMed, status: 'paused'}, '2026-12-12')).toBe(false);
    expect(isMedicineActiveOnDate({...sampleMed, status: 'deleted'}, '2026-12-12')).toBe(false);
  });

  it('computes daily adherence and treats unmarked past slots as missed', () => {
    const logs: Record<string, DoseLog> = {
      [getDoseKey('m1', 'morning', '2026-12-12')]: {
        key: getDoseKey('m1', 'morning', '2026-12-12'),
        medicineId: 'm1',
        medicineName: 'Metformin',
        dosage: '500mg',
        timing: 'morning',
        date: '2026-12-12',
        state: 'taken',
      },
    };
    const past = computeDayAdherence([sampleMed], logs, '2026-12-12', '2026-12-15');
    expect(past.scheduled).toBe(2);
    expect(past.taken).toBe(1);
    expect(past.missed).toBe(1);
    expect(past.percent).toBe(50);

    const today = computeDayAdherence([sampleMed], logs, '2026-12-12', '2026-12-12');
    expect(today.pending).toBe(1);
    expect(today.missed).toBe(0);
  });

  it('calculates consecutive 100% adherence streak and refill days', () => {
    const today = new Date('2026-12-13T10:00:00');
    const logs: Record<string, DoseLog> = {};
    for (const date of ['2026-12-11', '2026-12-12']) {
      for (const timing of ['morning', 'night'] as const) {
        const key = getDoseKey('m1', timing, date);
        logs[key] = {
          key,
          medicineId: 'm1',
          medicineName: 'Metformin',
          dosage: '500mg',
          timing,
          date,
          state: 'taken',
        };
      }
    }
    expect(computeStreak([sampleMed], logs, today)).toBe(2);
    expect(getRefillDaysLeft(sampleMed)).toBe(3);
  });
});
