import type {Medicine, ReminderTimes} from '../types';

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function escapeIcsText(text: string): string {
  return text.replace(/\\/g, '\\\\').replace(/,/g, '\\,').replace(/;/g, '\\;').replace(/\n/g, '\\n');
}

function formatIcsDateTimeLocal(dateKey: string, hhmm: string): string {
  const [y, m, d] = dateKey.split('-');
  const [hh, mm] = hhmm.split(':');
  return `${y}${m}${d}T${pad2(Number(hh))}${pad2(Number(mm))}00`;
}

export function buildScheduleIcs(
  medicines: Medicine[],
  reminderTimes: ReminderTimes,
  profileName: string,
): string {
  const lines: string[] = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//MediTrack Lite//Medication Schedule//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    `X-WR-CALNAME:${escapeIcsText(`${profileName} - MediTrack Lite`)}`,
  ];

  const stamp = new Date().toISOString().replace(/[-:]/g, '').replace(/\.\d+Z$/, 'Z');
  const activeMeds = medicines.filter((m) => m.status === 'active');

  for (const med of activeMeds) {
    for (const timing of med.timings) {
      const hhmm = reminderTimes[timing];
      const dtStart = formatIcsDateTimeLocal(med.startDate, hhmm);
      const count = Math.max(1, Math.min(3650, med.durationDays));
      const summary = `${med.name} ${med.dosage} (${timing})`;
      const desc = `Take ${med.mealRelation} food.${med.notes ? ` ${med.notes}` : ''} — MediTrack Lite`;

      lines.push('BEGIN:VEVENT');
      lines.push(`UID:${med.id}-${timing}@meditrack-lite.local`);
      lines.push(`DTSTAMP:${stamp}`);
      lines.push(`DTSTART:${dtStart}`);
      lines.push(`RRULE:FREQ=DAILY;COUNT=${count}`);
      lines.push(`SUMMARY:${escapeIcsText(summary)}`);
      lines.push(`DESCRIPTION:${escapeIcsText(desc)}`);
      lines.push('BEGIN:VALARM');
      lines.push('ACTION:DISPLAY');
      lines.push(`DESCRIPTION:${escapeIcsText(`Time for ${summary}`)}`);
      lines.push('TRIGGER:-PT0M');
      lines.push('END:VALARM');
      lines.push('END:VEVENT');
    }
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function downloadIcsFile(filename: string, content: string): void {
  const blob = new Blob([content], {type: 'text/calendar;charset=utf-8'});
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
}
