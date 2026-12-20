import {describe, expect, it} from 'vitest';
import {generateDoctorQuestions} from '../lib/brief';
import {createDemoDataset, DEMO_REPORT_2_TEXT} from '../lib/demoData';
import {
  computeLabTrends,
  computeMultiReportConclusion,
  evaluateTrendDirection,
  generateConnectionInsights,
} from '../lib/insights';
import {parseLabReportText} from '../lib/labEngine';
import type {LabReport} from '../types';

describe('brief & insights', () => {
  it('generates Metformin insight and detects Better/Worse demo trends', () => {
    const demo = createDemoDataset();
    const ravi = demo.profiles[0];
    const parsed2 = parseLabReportText(DEMO_REPORT_2_TEXT, 'male');
    const report2: LabReport = {
      id: 'r2',
      date: '2026-12-20',
      labName: 'Today Lab',
      sourceType: 'text',
      rawText: DEMO_REPORT_2_TEXT,
      parameters: parsed2.parameters,
      otherValues: [],
      unrecognisedLines: [],
      engine: 'rule',
      engineLabel: 'Rule-based',
      verified: true,
      confirmedByUser: true,
      qaHistory: [],
      createdAt: new Date().toISOString(),
    };

    const insights = generateConnectionInsights(report2, ravi.medicines, ravi.doseLogs);
    expect(insights.some((i) => i.relatedMedicine === 'Metformin')).toBe(true);
    expect(insights.some((i) => i.biomarkerId === 'hemoglobin')).toBe(true);

    const baseline = ravi.labReports.find((r) => r.id === 'demo_report_1') ?? ravi.labReports[0];
    const trends = computeLabTrends([baseline, report2]);
    const hbTrend = trends.find((t) => t.id === 'hemoglobin');
    const a1cTrend = trends.find((t) => t.id === 'hba1c');
    expect(hbTrend?.direction).toBe('worse');
    expect(a1cTrend?.direction).toBe('better');
  });

  it('builds a 4-report demo conclusion showing improved, worsened, and stable markers', () => {
    const demo = createDemoDataset();
    const ravi = demo.profiles[0];
    expect(ravi.labReports.length).toBe(4);

    const conclusion = computeMultiReportConclusion(ravi.labReports, 4);
    expect(conclusion).not.toBeNull();
    expect(conclusion?.reportCount).toBe(4);
    expect(conclusion?.improved.some((m) => m.id === 'fasting_glucose')).toBe(true);
    expect(conclusion?.improved.some((m) => m.id === 'hba1c')).toBe(true);
    expect(conclusion?.worsened.some((m) => m.id === 'hemoglobin')).toBe(true);
    expect(conclusion?.stable.some((m) => m.id === 'platelets')).toBe(true);
    expect(conclusion?.headline).toContain('last 4 reports');
  });

  it('builds personalized Doctor Brief questions for low adherence and missed slot', () => {
    const questions = generateDoctorQuestions(
      null,
      72,
      {medicineName: 'Metformin', timing: 'night', missedCount: 3},
      true,
    );
    expect(questions.some((q) => q.includes('72%'))).toBe(true);
    expect(questions.some((q) => q.includes('Metformin'))).toBe(true);
    expect(questions.length).toBeGreaterThanOrEqual(4);
    expect(questions.length).toBeLessThanOrEqual(8);
  });

  it('evaluates trend direction relative to normal band', () => {
    expect(evaluateTrendDirection(128, 112, 70, 99)).toBe('better');
    expect(evaluateTrendDirection(13.2, 11.2, 13.0, 17.5)).toBe('worse');
    expect(evaluateTrendDirection(240, 241, 150, 450)).toBe('stable');
  });
});
