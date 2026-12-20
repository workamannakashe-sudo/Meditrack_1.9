import type {
  OtherLabValue,
  ParsedParameter,
  Sex,
} from '../types';
import {
  BIOMARKER_BY_ID,
  getStandardRange,
  OUT_OF_SCOPE_REPLY,
  SAFE_DOSAGE_REPLACEMENT,
} from './glossary';
import {
  convertUnitIfNeeded,
  evaluateParameterStatus,
  matchBiomarkerAlias,
  parseLabReportText,
} from './labEngine';

export interface LlmExtractedParam {
  name: string;
  value: number;
  unit: string;
  referenceLow: number | null;
  referenceHigh: number | null;
}

export interface GuardedExtractionResult {
  parameters: ParsedParameter[];
  otherValues: OtherLabValue[];
  verified: boolean;
}

const DOSAGE_ADVICE_PATTERNS: RegExp[] = [
  /\bincrease\s+(?:your|the)\s+dose\b/i,
  /\bdecrease\s+(?:your|the)\s+dose\b/i,
  /\breduce\s+(?:your|the)\s+dose\b/i,
  /\blower\s+(?:your|the)\s+dose\b/i,
  /\bdouble\s+(?:your|the)\s+(?:next\s+)?dose\b/i,
  /\badjust\s+(?:your|the)\s+dose\b/i,
  /\bchange\s+(?:your|the)\s+(?:dose|medicine|medication)\b/i,
  /\bstop\s+taking\b/i,
  /\bstart\s+taking\b/i,
  /\bskip\s+your\s+(?:dose|medicine|medication)\b/i,
  /\bswitch\s+to\b/i,
  /\btake\s+\d+(?:\.\d+)?\s*(?:mg|mcg|ml|iu|tablets?|pills?|capsules?)\b/i,
  /\bnothing\s+to\s+worry\s+about\b/i,
];

const OUT_OF_SCOPE_QUESTION_PATTERNS: RegExp[] = [
  /\bshould\s+i\s+stop\b/i,
  /\bshould\s+i\s+take\b/i,
  /\bshould\s+i\s+increase\b/i,
  /\bshould\s+i\s+decrease\b/i,
  /\bcan\s+i\s+skip\b/i,
  /\bdo\s+i\s+have\s+(?:diabetes|cancer|anemia|anaemia|heart\s+disease|kidney\s+disease|thyroid)\b/i,
  /\bdiagnos(?:e|is)\b/i,
  /\bwhat\s+dose\b/i,
  /\bhow\s+much\s+(?:should|can)\s+i\s+take\b/i,
  /\bprescribe\b/i,
];

export function isOutOfScopeQuestion(question: string): boolean {
  return OUT_OF_SCOPE_QUESTION_PATTERNS.some((rx) => rx.test(question));
}

export function getOutOfScopeReply(): string {
  return OUT_OF_SCOPE_REPLY;
}

export function containsDosageAdvice(text: string): boolean {
  return DOSAGE_ADVICE_PATTERNS.some((rx) => rx.test(text));
}

export function blockDosageAdvice(text: string): {text: string; blocked: boolean} {
  if (containsDosageAdvice(text)) {
    return {text: SAFE_DOSAGE_REPLACEMENT, blocked: true};
  }
  return {text, blocked: false};
}

function valuesAgreeWithinTolerance(a: number, b: number, toleranceRatio = 0.01): boolean {
  const denom = Math.max(Math.abs(a), Math.abs(b), 1e-6);
  return Math.abs(a - b) / denom <= toleranceRatio;
}

function numberAllowed(num: number, allowedNumbers: number[]): boolean {
  for (const allowed of allowedNumbers) {
    if (Math.abs(num - allowed) < 0.05) return true;
    if (valuesAgreeWithinTolerance(num, allowed, 0.01)) return true;
  }
  return false;
}

/**
 * Strips any sentence containing a numeric value that does not match
 * any parsed lab value (or reference bound) within 1% tolerance, and
 * blocks unsafe dosage-advice patterns.
 */
export function sanitizeAiExplanation(
  rawText: string,
  allowedNumbers: number[],
): {text: string; droppedCount: number; blockedDosage: boolean} {
  const dosageCheck = blockDosageAdvice(rawText);
  if (dosageCheck.blocked) {
    return {
      text: dosageCheck.text,
      droppedCount: 0,
      blockedDosage: true,
    };
  }

  const sentences = rawText
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const kept: string[] = [];
  let droppedCount = 0;

  for (const sentence of sentences) {
    // Extract standalone numbers (ignoring units attached to words like HbA1c or B12)
    const numberMatches = sentence.match(/(?<![A-Za-z])(\d+(?:\.\d+)?)(?![A-Za-z])/g) ?? [];
    const hasUnmatchedNumber = numberMatches.some((tok) => {
      const n = Number(tok);
      if (!Number.isFinite(n)) return false;
      return !numberAllowed(n, allowedNumbers);
    });

    if (hasUnmatchedNumber) {
      droppedCount += 1;
      continue;
    }

    kept.push(sentence);
  }

  return {
    text: kept.join(' ').trim(),
    droppedCount,
    blockedDosage: false,
  };
}

/**
 * Compares Level 2 extracted parameters against Level 1 rule-based parse
 * of the same source text (1% tolerance).
 * Rules ALWAYS decide status and win on disagreements.
 */
export function guardExtractionAgainstRules(
  llmParams: LlmExtractedParam[],
  sourceText: string | null,
  sex: Sex,
  isVisualSource: boolean,
): GuardedExtractionResult {
  const otherValues: OtherLabValue[] = [];
  const rulesResult = sourceText ? parseLabReportText(sourceText, sex) : null;
  const rulesById = new Map<string, ParsedParameter>();
  if (rulesResult) {
    for (const rp of rulesResult.parameters) {
      rulesById.set(rp.id, rp);
    }
  }

  const parameters: ParsedParameter[] = [];
  const handledIds = new Set<string>();
  let allVerified = !isVisualSource;

  for (const lp of llmParams) {
    if (!Number.isFinite(lp.value) || lp.value < 0) continue;

    const match = matchBiomarkerAlias(lp.name);
    if (!match) {
      otherValues.push({
        name: lp.name,
        value: lp.value,
        unit: lp.unit,
        referenceLow: lp.referenceLow,
        referenceHigh: lp.referenceHigh,
      });
      continue;
    }

    if (handledIds.has(match.id)) continue;
    handledIds.add(match.id);

    const entry = BIOMARKER_BY_ID[match.id];
    const standard = getStandardRange(match.id, sex);
    const converted = convertUnitIfNeeded(match.id, lp.value, lp.unit || entry.unit);
    const ruleParam = rulesById.get(match.id);

    if (ruleParam) {
      const agrees = valuesAgreeWithinTolerance(converted.value, ruleParam.value, 0.01);
      if (!agrees) {
        allVerified = false;
      }
      parameters.push({
        ...ruleParam,
        // Always keep rules value & rules status
        needsCheck: !agrees || isVisualSource,
        checkReason: !agrees
          ? `AI extracted ${converted.value.toFixed(1)}, rules read ${ruleParam.value.toFixed(1)} — kept rules value`
          : undefined,
      });
    } else if (sourceText && !isVisualSource) {
      // LLM returned a value not found in source text by rules engine
      allVerified = false;
      const refLow = lp.referenceLow ?? standard.low;
      const refHigh = lp.referenceHigh ?? standard.high;
      parameters.push({
        id: match.id,
        displayName: entry.text.en.name,
        rawName: lp.name,
        value: converted.value,
        unit: converted.unit,
        originalValue: converted.originalValue,
        convertedFrom: converted.convertedFrom,
        refLow,
        refHigh,
        rangeSource: lp.referenceLow !== null || lp.referenceHigh !== null ? 'report' : 'standard',
        status: evaluateParameterStatus(match.id, converted.value, refLow, refHigh),
        needsCheck: true,
        checkReason: 'Not matched in source text — please verify against original report',
      });
    } else {
      // Visual input (image/PDF) with no source text to cross-check
      const refLow = lp.referenceLow ?? standard.low;
      const refHigh = lp.referenceHigh ?? standard.high;
      parameters.push({
        id: match.id,
        displayName: entry.text.en.name,
        rawName: lp.name,
        value: converted.value,
        unit: converted.unit,
        originalValue: converted.originalValue,
        convertedFrom: converted.convertedFrom,
        refLow,
        refHigh,
        rangeSource: lp.referenceLow !== null || lp.referenceHigh !== null ? 'report' : 'standard',
        status: evaluateParameterStatus(match.id, converted.value, refLow, refHigh),
        needsCheck: true,
        checkReason: 'Extracted from image/PDF — please confirm against original report',
      });
    }
  }

  // Ensure any rule-based parameters missed by LLM are preserved
  if (rulesResult) {
    for (const rp of rulesResult.parameters) {
      if (!handledIds.has(rp.id)) {
        allVerified = false;
        parameters.push({
          ...rp,
          needsCheck: true,
          checkReason: 'Added by offline rules check',
        });
      }
    }
  }

  return {
    parameters,
    otherValues,
    verified: allVerified,
  };
}
