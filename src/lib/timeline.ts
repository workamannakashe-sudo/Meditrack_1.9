import type {
  DoctorBriefRecord,
  DoseLog,
  LabReport,
  ManualNote,
  Medicine,
  MedicineEvent,
} from '../types';
import {formatLabValue} from './labEngine';

export type TimelineItemKind = 'medicine' | 'taken' | 'missed' | 'lab' | 'note' | 'brief';

export interface TimelineItem {
  id: string;
  date: string; // local YYYY-MM-DD
  timestamp: string;
  kind: TimelineItemKind;
  title: string;
  subtitle: string;
  labReportId?: string;
  isDeletedMedicine?: boolean;
}

export function buildTimelineItems(
  medicines: Medicine[],
  doseLogs: Record<string, DoseLog>,
  labReports: LabReport[],
  doctorBriefs: DoctorBriefRecord[],
  manualNotes: ManualNote[],
  medicineEvents: MedicineEvent[],
): TimelineItem[] {
  const medById = new Map(medicines.map((m) => [m.id, m]));
  const items: TimelineItem[] = [];

  for (const ev of medicineEvents) {
    const med = medById.get(ev.medicineId);
    const isDeleted = med?.status === 'deleted' || ev.type === 'deleted';
    const labelMap: Record<MedicineEvent['type'], string> = {
      started: 'Started medicine',
      paused: 'Paused medicine',
      resumed: 'Resumed medicine',
      completed: 'Completed course',
      deleted: 'Deleted medicine',
    };
    items.push({
      id: `mev_${ev.id}`,
      date: ev.date,
      timestamp: ev.timestamp,
      kind: 'medicine',
      title: `${ev.medicineName}${isDeleted && ev.type !== 'deleted' ? ' (deleted medicine)' : ''}`,
      subtitle: labelMap[ev.type],
      isDeletedMedicine: isDeleted,
    });
  }

  for (const log of Object.values(doseLogs)) {
    if (log.state === 'pending') continue;
    const med = medById.get(log.medicineId);
    const isDeleted = !med || med.status === 'deleted';
    const timePart = log.markedAt
      ? new Date(log.markedAt).toLocaleTimeString([], {hour: '2-digit', minute: '2-digit'})
      : '';
    items.push({
      id: `dose_${log.key}`,
      date: log.date,
      timestamp: log.markedAt ?? `${log.date}T12:00:00.000Z`,
      kind: log.state === 'taken' ? 'taken' : 'missed',
      title: `${log.medicineName} ${log.dosage}${isDeleted ? ' (deleted medicine)' : ''}`,
      subtitle:
        log.state === 'taken'
          ? `Taken · ${log.timing}${log.symptom ? ` · Felt: ${log.symptom}` : ''}${timePart ? ` · ${timePart}` : ''}`
          : `Missed · ${log.timing}${log.reason ? ` · ${log.reason}` : ''}${timePart ? ` · ${timePart}` : ''}`,
      isDeletedMedicine: isDeleted,
    });
  }

  for (const report of labReports) {
    const abnormals = report.parameters.filter((p) => p.status !== 'Normal');
    const summary =
      abnormals.length === 0
        ? `${report.parameters.length} tests read · All within usual range`
        : `${report.parameters.length} tests · Flagged: ${abnormals
            .map((a) => `${a.displayName} ${formatLabValue(a.value, a.id)} (${a.status})`)
            .join(', ')}`;
    items.push({
      id: `lab_${report.id}`,
      date: report.date,
      timestamp: report.createdAt,
      kind: 'lab',
      title: report.labName ? `Lab Report — ${report.labName}` : 'Lab Report',
      subtitle: summary,
      labReportId: report.id,
    });
  }

  for (const brief of doctorBriefs) {
    items.push({
      id: `brief_${brief.id}`,
      date: brief.date,
      timestamp: brief.createdAt,
      kind: 'brief',
      title: 'Doctor Visit Brief generated',
      subtitle: `${brief.rangeDays}-day adherence ${brief.adherencePct}% · ${brief.medicineCount} medicines · ${brief.abnormalCount} flagged labs`,
    });
  }

  for (const note of manualNotes) {
    items.push({
      id: `note_${note.id}`,
      date: note.date,
      timestamp: note.createdAt,
      kind: 'note',
      title: 'Personal note',
      subtitle: note.text,
    });
  }

  const seenIds = new Set<string>();
  return items.map((item) => {
    if (!seenIds.has(item.id)) {
      seenIds.add(item.id);
      return item;
    }
    let suffix = 2;
    let candidate = `${item.id}_${suffix}`;
    while (seenIds.has(candidate)) {
      suffix += 1;
      candidate = `${item.id}_${suffix}`;
    }
    seenIds.add(candidate);
    return {...item, id: candidate};
  });
}
