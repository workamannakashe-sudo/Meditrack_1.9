import type {DoseSlot} from './doses';
import type {Language} from '../types';
import {formatTime12h} from './doses';

export function sanitizeWhatsAppNumber(raw?: string): string {
  if (!raw) return '';
  return raw.replace(/[^\d]/g, '');
}

export function buildCaregiverMissedMessage(
  patientName: string,
  caregiverName: string,
  medName: string,
  dosage: string,
  timeLabel: string,
  lang: Language = 'en',
): string {
  const cg = caregiverName.trim() || 'Caregiver';
  if (lang === 'hi') {
    return `नमस्ते ${cg}, ${patientName} ने अभी तक अपनी ${timeLabel} की ${medName} ${dosage} दवा दर्ज नहीं की है। कृपया उनसे एक बार पूछ लें। (MediTrack Lite)`;
  }
  if (lang === 'mr') {
    return `नमस्कार ${cg}, ${patientName} यांनी अजून त्यांची ${timeLabel} ची ${medName} ${dosage} औषधाची नोंद केलेली नाही. कृपया त्यांची विचारपूस करा. (MediTrack Lite)`;
  }
  return `Hi ${cg}, ${patientName} hasn't marked their ${timeLabel} ${medName} ${dosage} yet. Please check on them. (MediTrack Lite)`;
}

export function buildCaregiverWhatsAppUrl(
  phone: string | undefined,
  message: string,
): string | null {
  const digits = sanitizeWhatsAppNumber(phone);
  if (digits.length < 8) return null;
  return `https://wa.me/${digits}?text=${encodeURIComponent(message)}`;
}

export function getEscalationSlots(
  slots: DoseSlot[],
  reminderTimes: {morning: string; afternoon: string; night: string},
  escalationMinutes: number,
  now: Date = new Date(),
): Array<{slot: DoseSlot; timeLabel: string; minutesLate: number}> {
  const nowMins = now.getHours() * 60 + now.getMinutes();
  const out: Array<{slot: DoseSlot; timeLabel: string; minutesLate: number}> = [];

  for (const slot of slots) {
    if (slot.state !== 'pending') continue;
    const tStr = reminderTimes[slot.timing];
    const [hh, mm] = tStr.split(':').map(Number);
    const slotMins = hh * 60 + mm;
    const late = nowMins - slotMins;
    if (late >= escalationMinutes) {
      out.push({
        slot,
        timeLabel: formatTime12h(tStr),
        minutesLate: late,
      });
    }
  }
  return out;
}
