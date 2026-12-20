import {describe, expect, it} from 'vitest';
import {parseLabReportText} from '../lib/labEngine';

describe('labEngine', () => {
  it('parses multi-value comma-separated line accurately (case 4)', () => {
    const res = parseLabReportText(
      'Fasting Glucose 112 mg/dL, HbA1c 6.1%, Hb 11.2, Platelets 245000, LDL-C 142',
      'male',
    );
    expect(res.parameters).toHaveLength(5);

    const byId = new Map(res.parameters.map((p) => [p.id, p]));
    expect(byId.get('fasting_glucose')?.value).toBeCloseTo(112, 1);
    expect(byId.get('fasting_glucose')?.status).toBe('High');

    expect(byId.get('hba1c')?.value).toBeCloseTo(6.1, 1);
    expect(byId.get('hba1c')?.status).toBe('High');

    expect(byId.get('hemoglobin')?.value).toBeCloseTo(11.2, 1);
    expect(byId.get('hemoglobin')?.status).toBe('Low');

    expect(byId.get('platelets')?.value).toBeCloseTo(245, 1);
    expect(byId.get('platelets')?.status).toBe('Normal');

    expect(byId.get('ldl_cholesterol')?.value).toBeCloseTo(142, 1);
    expect(byId.get('ldl_cholesterol')?.status).toBe('High');

    // Also low for female range
    const fem = parseLabReportText('Hb 11.2', 'female');
    expect(fem.parameters[0]?.status).toBe('Low');
  });

  it('prioritizes HbA1c before Hemoglobin (case 5)', () => {
    const res = parseLabReportText('Hemoglobin A1c: 9.2', 'male');
    expect(res.parameters).toHaveLength(1);
    expect(res.parameters[0]?.id).toBe('hba1c');
    expect(res.parameters[0]?.status).toBe('High');
  });

  it('flags critical thresholds properly (case 6)', () => {
    const g = parseLabReportText('Glucose 40', 'male');
    expect(g.parameters[0]?.status).toBe('Critical');

    const p = parseLabReportText('Platelets 30', 'male');
    expect(p.parameters[0]?.status).toBe('Critical');
  });

  it('uses report-supplied reference range when present (case 7)', () => {
    const res = parseLabReportText('Hb 11.2 g/dL (12.0–15.5)', 'male');
    expect(res.parameters[0]?.rangeSource).toBe('report');
    expect(res.parameters[0]?.refLow).toBe(12.0);
    expect(res.parameters[0]?.refHigh).toBe(15.5);
    expect(res.parameters[0]?.status).toBe('Low');
  });

  it('converts lakh, mmol/L, and IFCC mmol/mol units (case 8)', () => {
    const plt = parseLabReportText('Platelets 2.45 lakh', 'male');
    expect(plt.parameters[0]?.value).toBeCloseTo(245, 1);
    expect(plt.parameters[0]?.status).toBe('Normal');

    const glu = parseLabReportText('Glucose 5.2 mmol/L', 'male');
    expect(glu.parameters[0]?.value).toBeCloseTo(93.6, 1);
    expect(glu.parameters[0]?.status).toBe('Normal');
    expect(glu.parameters[0]?.convertedFrom).toBe('mmol/L');

    const a1c = parseLabReportText('HbA1c 48 mmol/mol', 'male');
    expect(a1c.parameters[0]?.value).toBeCloseTo(6.54, 1);
    expect(a1c.parameters[0]?.convertedFrom).toBe('mmol/mol');
  });

  it('handles garbage text cleanly (case 9)', () => {
    const res = parseLabReportText('hello world nothing medical here 123', 'male');
    expect(res.parameters).toHaveLength(0);
    expect(res.unrecognisedLines.length).toBeGreaterThan(0);
  });

  it('supports decimal comma values and duplicate tracking', () => {
    const res = parseLabReportText('HbA1c: 6,1%\nHbA1c: 7.0%', 'male');
    expect(res.parameters).toHaveLength(1);
    expect(res.parameters[0]?.value).toBeCloseTo(6.1, 1);
    expect(res.unrecognisedLines.some((u) => u.reason.toLowerCase().includes('duplicate'))).toBe(true);
  });

  it('parses parenthetical units, bracketed ranges, and comma modifiers', () => {
    const res = parseLabReportText(
      [
        'Hemoglobin (g/dL): 11.2',
        'Fasting Plasma Glucose [70-99]: 112',
        'Cholesterol, Total: 224 mg/dL',
        'HbA1c % 6.1',
        'Serum TSH (3rd Gen): 3.2 mIU/L',
      ].join('\n'),
      'male',
    );
    const byId = new Map(res.parameters.map((p) => [p.id, p]));
    expect(byId.get('hemoglobin')?.value).toBeCloseTo(11.2, 1);
    expect(byId.get('fasting_glucose')?.value).toBeCloseTo(112, 1);
    expect(byId.get('fasting_glucose')?.refLow).toBe(70);
    expect(byId.get('fasting_glucose')?.refHigh).toBe(99);
    expect(byId.get('total_cholesterol')?.value).toBeCloseTo(224, 1);
    expect(byId.get('hba1c')?.value).toBeCloseTo(6.1, 1);
    expect(byId.get('tsh')?.value).toBeCloseTo(3.2, 1);
  });
});
