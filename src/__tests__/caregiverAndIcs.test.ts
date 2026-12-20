import {describe, expect, it} from 'vitest';
import {
  buildCaregiverMissedMessage,
  buildCaregiverWhatsAppUrl,
  sanitizeWhatsAppNumber,
} from '../lib/caregiver';
import {buildScheduleIcs} from '../lib/ics';
import type {Medicine} from '../types';

describe('caregiver WhatsApp & .ics export', () => {
  it('sanitizes phone numbers and builds valid wa.me links', () => {
    expect(sanitizeWhatsAppNumber('+91 90000 00000')).toBe('919000000000');
    const msg = buildCaregiverMissedMessage(
      'Ravi Deshmukh',
      'Sneha',
      'Metformin',
      '500mg',
      '9:00 PM',
      'en',
    );
    expect(msg).toContain('Sneha');
    expect(msg).toContain('Metformin 500mg');
    const url = buildCaregiverWhatsAppUrl('+91 90000 00000', msg);
    expect(url).toContain('https://wa.me/919000000000?text=');
    expect(buildCaregiverWhatsAppUrl('123', msg)).toBeNull();
  });

  it('builds valid recurring .ics calendar events with VALARM', () => {
    const meds: Medicine[] = [
      {
        id: 'm1',
        name: 'Metformin',
        dosage: '500mg',
        timings: ['morning', 'night'],
        mealRelation: 'after',
        durationDays: 30,
        startDate: '2026-12-20',
        status: 'active',
        createdAt: '2026-12-20T08:00:00.000Z',
      },
    ];
    const ics = buildScheduleIcs(
      meds,
      {morning: '08:00', afternoon: '14:00', night: '21:00'},
      'Ravi',
    );
    expect(ics).toContain('BEGIN:VCALENDAR');
    expect(ics).toContain('RRULE:FREQ=DAILY;COUNT=30');
    expect(ics).toContain('BEGIN:VALARM');
    expect(ics).toContain('SUMMARY:Metformin 500mg (morning)');
    expect(ics).toContain('SUMMARY:Metformin 500mg (night)');
  });
});
