import type {
  BiomarkerId,
  DoseLog,
  LabReport,
  Medicine,
  ParsedParameter,
  TrendDirection,
} from '../types';
import {computePerMedicineAdherence} from './doses';

export interface ConnectionInsight {
  id: string;
  biomarkerId: BiomarkerId;
  title: string;
  message: string;
  relatedMedicine?: string;
  adherencePct?: number;
}

const DIABETES_MEDS = ['metformin', 'glimepiride', 'vildagliptin'];
const STATIN_MEDS = ['atorvastatin', 'rosuvastatin'];
const BLOOD_SUPPORT_MEDS = ['iron', 'vitamin b12', 'b12', 'folic acid', 'folate'];

function findMatchingMedicine(medicines: Medicine[], keywords: string[]): Medicine | undefined {
  return medicines.find(
    (m) =>
      m.status !== 'deleted' &&
      keywords.some((kw) => m.name.toLowerCase().includes(kw)),
  );
}

/**
 * Rule-based Medicine ↔ Lab Connection Insights.
 * Never diagnoses or claims causality; always serves as a doctor conversation prompt.
 */
export function generateConnectionInsights(
  latestReport: LabReport | null,
  medicines: Medicine[],
  doseLogs: Record<string, DoseLog>,
  today: Date = new Date(),
): ConnectionInsight[] {
  if (!latestReport) return [];

  const insights: ConnectionInsight[] = [];
  const adherenceStats = computePerMedicineAdherence(medicines, doseLogs, 7, today);
  const adhById = new Map(adherenceStats.map((s) => [s.medicineId, s]));

  const findParam = (id: BiomarkerId) => latestReport.parameters.find((p) => p.id === id);

  // 1. Diabetes insight (High HbA1c or High Fasting Glucose)
  const hba1c = findParam('hba1c');
  const glucose = findParam('fasting_glucose');
  const diabetesParam =
    hba1c && (hba1c.status === 'High' || hba1c.status === 'Critical')
      ? hba1c
      : glucose && (glucose.status === 'High' || glucose.status === 'Critical')
        ? glucose
        : null;

  if (diabetesParam) {
    const med = findMatchingMedicine(medicines, DIABETES_MEDS);
    if (med) {
      const stat = adhById.get(med.id);
      const pct = stat?.percent ?? 0;
      insights.push({
        id: `insight_${diabetesParam.id}`,
        biomarkerId: diabetesParam.id,
        title: `${diabetesParam.displayName} & ${med.name}`,
        message: `Your ${diabetesParam.displayName} is ${diabetesParam.status.toLowerCase()}. Your ${med.name} adherence this week was ${pct}%. Please discuss this with your doctor.`,
        relatedMedicine: med.name,
        adherencePct: pct,
      });
    } else {
      insights.push({
        id: `insight_${diabetesParam.id}_nomed`,
        biomarkerId: diabetesParam.id,
        title: diabetesParam.displayName,
        message: `Your ${diabetesParam.displayName} is ${diabetesParam.status.toLowerCase()} and you have no medicine listed for this. Ask your doctor whether anything is needed.`,
      });
    }
  }

  // 2. Lipid / Statin insight (High LDL or Total Cholesterol)
  const ldl = findParam('ldl_cholesterol');
  const totalChol = findParam('total_cholesterol');
  const lipidParam =
    ldl && (ldl.status === 'High' || ldl.status === 'Critical')
      ? ldl
      : totalChol && (totalChol.status === 'High' || totalChol.status === 'Critical')
        ? totalChol
        : null;

  if (lipidParam) {
    const med = findMatchingMedicine(medicines, STATIN_MEDS);
    if (med) {
      const stat = adhById.get(med.id);
      const pct = stat?.percent ?? 0;
      if (pct < 80) {
        insights.push({
          id: `insight_${lipidParam.id}`,
          biomarkerId: lipidParam.id,
          title: `${lipidParam.displayName} & ${med.name}`,
          message: `Your ${lipidParam.displayName} is ${lipidParam.status.toLowerCase()}. Your ${med.name} adherence this week was ${pct}%. Please discuss this with your doctor.`,
          relatedMedicine: med.name,
          adherencePct: pct,
        });
      }
    } else {
      insights.push({
        id: `insight_${lipidParam.id}_nomed`,
        biomarkerId: lipidParam.id,
        title: lipidParam.displayName,
        message: `Your ${lipidParam.displayName} is ${lipidParam.status.toLowerCase()} and you have no medicine listed for this. Ask your doctor whether anything is needed.`,
      });
    }
  }

  // 3. Low Hemoglobin without Iron / B12 / Folic acid
  const hb = findParam('hemoglobin');
  if (hb && (hb.status === 'Low' || hb.status === 'Critical')) {
    const med = findMatchingMedicine(medicines, BLOOD_SUPPORT_MEDS);
    if (!med) {
      insights.push({
        id: 'insight_hemoglobin_low',
        biomarkerId: 'hemoglobin',
        title: 'Hemoglobin',
        message:
          'Your Hemoglobin is below the usual range and no iron, B12, or folic acid supplement is listed. Ask your doctor whether any supplement is needed.',
      });
    }
  }

  // 4. Other abnormal values without related medicine note
  const coveredIds = new Set(insights.map((i) => i.biomarkerId));
  for (const param of latestReport.parameters) {
    if (param.status === 'Normal' || coveredIds.has(param.id)) continue;
    // Skip duplicate glucose/cholesterol if the paired metric already generated an insight
    if (param.id === 'fasting_glucose' && coveredIds.has('hba1c')) continue;
    if (param.id === 'total_cholesterol' && coveredIds.has('ldl_cholesterol')) continue;

    if (param.id === 'vitamin_d' && findMatchingMedicine(medicines, ['vitamin d'])) {
      continue;
    }
    if (param.id === 'tsh' && findMatchingMedicine(medicines, ['levothyroxine'])) {
      continue;
    }

    insights.push({
      id: `insight_${param.id}_generic`,
      biomarkerId: param.id,
      title: param.displayName,
      message: `Your ${param.displayName} is ${param.status.toLowerCase()} and you have no medicine listed for this. Ask your doctor whether anything is needed.`,
    });
  }

  return insights;
}

/**
 * Evaluates distance from the normal range to classify change as better / worse / stable.
 * Movement toward the normal range is "better".
 */
export function evaluateTrendDirection(
  prevValue: number,
  currValue: number,
  refLow: number | null,
  refHigh: number | null,
): TrendDirection {
  const delta = Math.abs(currValue - prevValue);
  const scale = Math.max(Math.abs(prevValue), Math.abs(currValue), 1);
  if (delta / scale < 0.015) {
    return 'stable';
  }

  const distToRange = (v: number): number => {
    if (refLow !== null && v < refLow) return refLow - v;
    if (refHigh !== null && v > refHigh) return v - refHigh;
    return 0;
  };

  const prevDist = distToRange(prevValue);
  const currDist = distToRange(currValue);

  if (prevDist === 0 && currDist === 0) {
    return 'stable';
  }
  if (currDist < prevDist) {
    return 'better';
  }
  if (currDist > prevDist) {
    return 'worse';
  }
  return 'stable';
}

export interface BiomarkerTrendSummary {
  id: BiomarkerId;
  displayName: string;
  unit: string;
  refLow: number | null;
  refHigh: number | null;
  latestValue: number;
  previousValue: number;
  delta: number;
  direction: TrendDirection;
  latestStatus: ParsedParameter['status'];
  points: {date: string; value: number}[];
}

export function computeLabTrends(reports: LabReport[]): BiomarkerTrendSummary[] {
  if (reports.length < 2) return [];

  const sorted = [...reports].sort((a, b) => a.date.localeCompare(b.date));
  const seriesMap = new Map<BiomarkerId, {param: ParsedParameter; points: {date: string; value: number}[]}>();

  for (const report of sorted) {
    for (const param of report.parameters) {
      const existing = seriesMap.get(param.id);
      if (existing) {
        existing.param = param;
        existing.points.push({date: report.date, value: param.value});
      } else {
        seriesMap.set(param.id, {
          param,
          points: [{date: report.date, value: param.value}],
        });
      }
    }
  }

  const summaries: BiomarkerTrendSummary[] = [];
  for (const [id, data] of seriesMap.entries()) {
    if (data.points.length < 2) continue;
    const prev = data.points[data.points.length - 2];
    const curr = data.points[data.points.length - 1];
    const delta = curr.value - prev.value;
    const direction = evaluateTrendDirection(
      prev.value,
      curr.value,
      data.param.refLow,
      data.param.refHigh,
    );
    summaries.push({
      id,
      displayName: data.param.displayName,
      unit: data.param.unit,
      refLow: data.param.refLow,
      refHigh: data.param.refHigh,
      latestValue: curr.value,
      previousValue: prev.value,
      delta,
      direction,
      latestStatus: data.param.status,
      points: data.points,
    });
  }

  return summaries;
}

export interface MultiReportConclusion {
  reportCount: number;
  fromDate: string;
  toDate: string;
  improved: BiomarkerTrendSummary[];
  worsened: BiomarkerTrendSummary[];
  stable: BiomarkerTrendSummary[];
  headline: string;
}

/**
 * Summarizes overall progression across the past 3–4 (up to maxReports) chronological lab reports.
 * Compares the earliest report in the window to the latest report so gradual changes are clearly visible.
 */
export function computeMultiReportConclusion(
  reports: LabReport[],
  maxReports = 4,
): MultiReportConclusion | null {
  if (reports.length < 2) return null;

  const recentWindow = [...reports]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, maxReports)
    .reverse(); // oldest -> newest

  const windowTrends = computeLabTrends(recentWindow).map((tr) => {
    const first = tr.points[0];
    const last = tr.points[tr.points.length - 1];
    const direction = evaluateTrendDirection(first.value, last.value, tr.refLow, tr.refHigh);
    return {
      ...tr,
      previousValue: first.value,
      delta: last.value - first.value,
      direction,
    };
  });

  if (windowTrends.length === 0) return null;

  const improved = windowTrends.filter((t) => t.direction === 'better');
  const worsened = windowTrends.filter((t) => t.direction === 'worse');
  const stable = windowTrends.filter((t) => t.direction === 'stable');

  const fromDate = recentWindow[0].date;
  const toDate = recentWindow[recentWindow.length - 1].date;
  const reportCount = recentWindow.length;

  let headline = '';
  if (improved.length > 0 && worsened.length > 0) {
    headline = `Across your last ${reportCount} reports (${fromDate} to ${toDate}), ${improved.length} marker${improved.length === 1 ? ' is' : 's are'} moving closer to the usual range while ${worsened.length} need${worsened.length === 1 ? 's' : ''} attention with your doctor.`;
  } else if (improved.length > 0) {
    headline = `Across your last ${reportCount} reports (${fromDate} to ${toDate}), ${improved.length} marker${improved.length === 1 ? ' is' : 's are'} trending toward the usual range with no worsening markers.`;
  } else if (worsened.length > 0) {
    headline = `Across your last ${reportCount} reports (${fromDate} to ${toDate}), ${worsened.length} marker${worsened.length === 1 ? ' has' : 's have'} drifted further from the usual range — please review these trends with your doctor.`;
  } else {
    headline = `Across your last ${reportCount} reports (${fromDate} to ${toDate}), your tracked markers have remained broadly stable.`;
  }

  return {
    reportCount,
    fromDate,
    toDate,
    improved,
    worsened,
    stable,
    headline,
  };
}

