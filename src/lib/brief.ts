import type {
  DoseLog,
  LabReport,
  Language,
  Medicine,
  MissedReason,
  ParsedParameter,
  Profile,
  Timing,
} from '../types';
import {
  computeMissedPatterns,
  computePeriodAdherence,
  getMedicineDaysLeft,
  type DayAdherence,
} from './doses';
import {formatLabValue} from './labEngine';
import {formatRangeLabel} from './glossary';
import {evaluateTrendDirection} from './insights';

export interface BriefLabRow {
  param: ParsedParameter;
  previousValue: number | null;
  delta: number | null;
  trendArrow: '↑' | '↓' | '→' | null;
  trendLabel: 'better' | 'worse' | 'stable' | null;
}

export interface DoctorBriefData {
  profile: Profile;
  generatedDate: string;
  rangeDays: 7 | 30;
  medicines: Array<Medicine & {daysLeft: number}>;
  adherencePercent: number;
  dailyBars: DayAdherence[];
  topMissedPattern: {medicineName: string; timing: Timing; missedCount: number} | null;
  topReason: {reason: MissedReason; count: number} | null;
  latestReport: LabReport | null;
  labRows: BriefLabRow[];
  questions: string[];
  changesSinceLastVisit: string[];
}

export function generateDoctorQuestions(
  latestReport: LabReport | null,
  adherencePercent: number,
  topMissedPattern: {medicineName: string; timing: Timing; missedCount: number} | null,
  hasMedicines: boolean,
): string[] {
  const questions: string[] = [];

  if (latestReport) {
    for (const p of latestReport.parameters) {
      if (p.status !== 'Normal') {
        questions.push(
          `My ${p.displayName} was ${formatLabValue(p.value, p.id)} ${p.unit} (${p.status.toLowerCase()}). Could we repeat it or add other tests?`,
        );
      }
      if (questions.length >= 4) break;
    }
  }

  if (hasMedicines && adherencePercent < 80) {
    questions.push(
      `I took only ${adherencePercent}% of my doses recently. Can the schedule be simplified?`,
    );
  }

  if (topMissedPattern && topMissedPattern.missedCount >= 2) {
    questions.push(
      `I missed ${topMissedPattern.timing} doses of ${topMissedPattern.medicineName} ${topMissedPattern.missedCount} times. Could we adjust the timing to make it easier to remember?`,
    );
  }

  if (hasMedicines) {
    questions.push('Are any of my medicines affected by food or by each other?');
    questions.push('Which side effects should make me call you?');
  }

  questions.push('When is my next follow-up test?');

  return questions.slice(0, 8);
}

export function buildDoctorBriefData(
  profile: Profile,
  medicines: Medicine[],
  doseLogs: Record<string, DoseLog>,
  labReports: LabReport[],
  rangeDays: 7 | 30,
  todayKey: string,
  todayDate: Date = new Date(),
): DoctorBriefData {
  const activeMeds = medicines
    .filter((m) => m.status === 'active')
    .map((m) => ({...m, daysLeft: getMedicineDaysLeft(m, todayKey)}));

  const period = computePeriodAdherence(medicines, doseLogs, rangeDays, todayDate, false);
  const {topPattern, topReason} = computeMissedPatterns(medicines, doseLogs, rangeDays, todayDate);

  const sortedReports = [...labReports].sort((a, b) => b.date.localeCompare(a.date));
  const latestReport = sortedReports[0] ?? null;
  const previousReport = sortedReports[1] ?? null;

  const labRows: BriefLabRow[] = [];
  if (latestReport) {
    const prevById = new Map<string, ParsedParameter>();
    if (previousReport) {
      for (const pp of previousReport.parameters) {
        prevById.set(pp.id, pp);
      }
    }

    for (const p of latestReport.parameters) {
      const prev = prevById.get(p.id);
      if (prev) {
        const delta = p.value - prev.value;
        const absPct = Math.abs(delta) / Math.max(Math.abs(prev.value), 1);
        const trendArrow = absPct < 0.01 ? '→' : delta > 0 ? '↑' : '↓';
        const trendLabel = evaluateTrendDirection(prev.value, p.value, p.refLow, p.refHigh);
        labRows.push({param: p, previousValue: prev.value, delta, trendArrow, trendLabel});
      } else {
        labRows.push({param: p, previousValue: null, delta: null, trendArrow: null, trendLabel: null});
      }
    }
  }

  const changesSinceLastVisit: string[] = [];
  const pausedOrDeleted = medicines.filter((m) => m.status === 'paused' || m.status === 'deleted');
  for (const med of activeMeds) {
    if (med.startDate >= (previousReport?.date ?? '')) {
      changesSinceLastVisit.push(`Started ${med.name} ${med.dosage} (${med.startDate})`);
    }
  }
  for (const med of pausedOrDeleted.slice(0, 3)) {
    changesSinceLastVisit.push(
      `${med.status === 'paused' ? 'Paused' : 'Stopped'} ${med.name} ${med.dosage}`,
    );
  }
  for (const row of labRows) {
    if (row.previousValue !== null && row.delta !== null && Math.abs(row.delta) > 0.05) {
      const sign = row.delta > 0 ? '+' : '';
      changesSinceLastVisit.push(
        `${row.param.displayName}: ${formatLabValue(row.previousValue, row.param.id)} → ${formatLabValue(row.param.value, row.param.id)} ${row.param.unit} (${sign}${row.delta.toFixed(1).replace(/\.0$/, '')})`,
      );
    }
  }

  const questions = generateDoctorQuestions(
    latestReport,
    period.overallPercent,
    topPattern,
    activeMeds.length > 0,
  );

  return {
    profile,
    generatedDate: todayKey,
    rangeDays,
    medicines: activeMeds,
    adherencePercent: period.overallPercent,
    dailyBars: period.days.slice(-7),
    topMissedPattern: topPattern,
    topReason,
    latestReport,
    labRows,
    questions,
    changesSinceLastVisit,
  };
}

export function formatBriefAsWhatsAppText(
  brief: DoctorBriefData,
  symptomsNotes: string,
  _lang: Language,
): string {
  const lines: string[] = [];
  lines.push(`🩺 *Doctor Visit Brief — ${brief.profile.name}*`);
  lines.push(`${brief.profile.age} yrs · ${brief.profile.sex} · ${brief.generatedDate}`);
  lines.push('');

  lines.push('💊 *Current Medicines*');
  if (brief.medicines.length === 0) {
    lines.push('• None listed');
  } else {
    for (const m of brief.medicines) {
      lines.push(
        `• ${m.name} ${m.dosage} — ${m.timings.join(', ')} (${m.mealRelation} food, ${m.daysLeft}d left)`,
      );
    }
  }
  lines.push('');

  lines.push(`📊 *Adherence (${brief.rangeDays} days): ${brief.adherencePercent}%*`);
  if (brief.topMissedPattern) {
    lines.push(
      `• Most missed: ${brief.topMissedPattern.medicineName} (${brief.topMissedPattern.timing}) — ${brief.topMissedPattern.missedCount}×`,
    );
  }
  if (brief.topReason) {
    lines.push(`• Top reason: ${brief.topReason.reason}`);
  }
  lines.push('');

  if (brief.labRows.length > 0) {
    lines.push(`🧪 *Latest Lab Results (${brief.latestReport?.date ?? ''})*`);
    for (const r of brief.labRows) {
      const flag = r.param.status === 'Critical' ? ' 🚨' : r.param.status !== 'Normal' ? ' ⚠️' : ' ✅';
      const arrow = r.trendArrow ? ` ${r.trendArrow}` : '';
      lines.push(
        `• ${r.param.displayName}: ${formatLabValue(r.param.value, r.param.id)} ${r.param.unit} (${r.param.status})${arrow}${flag} [${formatRangeLabel(r.param.refLow, r.param.refHigh, r.param.unit)}]`,
      );
    }
    lines.push('');
  }

  lines.push('❓ *Questions to Ask*');
  for (const q of brief.questions) {
    lines.push(`• ${q}`);
  }

  if (symptomsNotes.trim()) {
    lines.push('');
    lines.push('📝 *Symptoms / Concerns*');
    lines.push(symptomsNotes.trim());
  }

  lines.push('');
  lines.push(
    '_Prepared with MediTrack Lite for education and personal organisation only. Not a diagnosis._',
  );

  return lines.join('\n');
}
