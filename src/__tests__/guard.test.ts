import {describe, expect, it} from 'vitest';
import {
  blockDosageAdvice,
  guardExtractionAgainstRules,
  sanitizeAiExplanation,
} from '../lib/guard';
import {SAFE_DOSAGE_REPLACEMENT} from '../lib/glossary';

describe('guard hallucination & safety layer', () => {
  it('flags mismatched LLM value and keeps rules value/status (case 12)', () => {
    const res = guardExtractionAgainstRules(
      [
        {
          name: 'Hemoglobin',
          value: 15.0, // Wrong simulated LLM value
          unit: 'g/dL',
          referenceLow: 13,
          referenceHigh: 17.5,
        },
      ],
      'Hemoglobin: 11.2 g/dL',
      'male',
      false,
    );
    expect(res.verified).toBe(false);
    expect(res.parameters[0]?.value).toBeCloseTo(11.2, 1);
    expect(res.parameters[0]?.status).toBe('Low');
    expect(res.parameters[0]?.needsCheck).toBe(true);
  });

  it('blocks dosage advice phrasing and replaces with safe sentence (case 13)', () => {
    const check = blockDosageAdvice('You should increase your dose tomorrow.');
    expect(check.blocked).toBe(true);
    expect(check.text).toBe(SAFE_DOSAGE_REPLACEMENT);

    const stopCheck = blockDosageAdvice('Stop taking Metformin immediately.');
    expect(stopCheck.blocked).toBe(true);
    expect(stopCheck.text).toBe(SAFE_DOSAGE_REPLACEMENT);
  });

  it('drops explanation sentences containing unmatched numbers', () => {
    const out = sanitizeAiExplanation(
      'Your HbA1c is 6.1 percent. Studies show a score of 999 points.',
      [6.1],
    );
    expect(out.text).toContain('6.1');
    expect(out.text).not.toContain('999');
    expect(out.droppedCount).toBe(1);
  });
});
