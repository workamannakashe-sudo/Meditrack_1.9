import type {
  BiomarkerId,
  LabStatus,
  ParsedParameter,
  Sex,
  UnrecognisedLine,
} from '../types';
import {
  BIOMARKER_BY_ID,
  BIOMARKER_LIST,
  getStandardRange,
} from './glossary';

export interface ParseLabResult {
  parameters: ParsedParameter[];
  unrecognisedLines: UnrecognisedLine[];
  detectedDate: string | null;
  detectedLabName: string | null;
}

const SORTED_BIOMARKERS = [...BIOMARKER_LIST].sort((a, b) => a.priority - b.priority);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function normalizeNumberToken(raw: string): number | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  // Thousands separator pattern e.g. 245,000 or 1,200.5
  if (/^-?\d{1,3}(,\d{3})+(\.\d+)?$/.test(trimmed)) {
    const val = Number(trimmed.replace(/,/g, ''));
    return Number.isFinite(val) ? val : null;
  }
  // Decimal comma pattern e.g. 6,1 or 11,2
  if (/^-?\d+,\d{1,2}$/.test(trimmed)) {
    const val = Number(trimmed.replace(',', '.'));
    return Number.isFinite(val) ? val : null;
  }
  const cleaned = trimmed.replace(/,/g, '');
  const val = Number(cleaned);
  return Number.isFinite(val) ? val : null;
}

export function evaluateParameterStatus(
  id: BiomarkerId,
  value: number,
  refLow: number | null,
  refHigh: number | null,
): LabStatus {
  const entry = BIOMARKER_BY_ID[id];
  const {low: critLow, high: critHigh, highInclusive} = entry.critical;

  if (critLow !== undefined && value < critLow) {
    return 'Critical';
  }
  if (critHigh !== undefined) {
    if (highInclusive ? value >= critHigh : value > critHigh) {
      return 'Critical';
    }
  }

  if (refLow !== null && value < refLow) {
    return 'Low';
  }
  if (refHigh !== null && value > refHigh) {
    return 'High';
  }
  return 'Normal';
}

function extractReportRange(
  segment: string,
): {low: number | null; high: number | null; matchedText: string} | null {
  // Match "(12.0 - 15.5)", "[12.0 - 15.5]", "(ref: 70-99)", "Ref: 12.0 – 15.5"
  const pairPatterns: RegExp[] = [
    /[\[(]\s*(?:ref(?:erence)?\.?(?:\s*range)?\s*[:=-]?\s*)?(\d+(?:[.,]\d+)?)\s*(?:[-–—]|to)\s*(\d+(?:[.,]\d+)?)\s*[^\])]*[\])]/i,
    /(?:ref(?:erence)?\.?(?:\s*range)?|normal(?:\s*range)?)\s*[:=-]?\s*(\d+(?:[.,]\d+)?)\s*(?:[-–—]|to)\s*(\d+(?:[.,]\d+)?)/i,
  ];

  for (const rx of pairPatterns) {
    const match = segment.match(rx);
    if (match) {
      const low = normalizeNumberToken(match[1]);
      const high = normalizeNumberToken(match[2]);
      if (low !== null && high !== null && high > low) {
        return {low, high, matchedText: match[0]};
      }
    }
  }

  const ltMatch = segment.match(/[\[(]\s*(?:ref(?:erence)?\.?\s*[:=-]?\s*)?<\s*(\d+(?:[.,]\d+)?)\s*[^\])]*[\])]/i);
  if (ltMatch) {
    const high = normalizeNumberToken(ltMatch[1]);
    if (high !== null) return {low: null, high, matchedText: ltMatch[0]};
  }

  const gtMatch = segment.match(/[\[(]\s*(?:ref(?:erence)?\.?\s*[:=-]?\s*)?(?:>|>=|≥)\s*(\d+(?:[.,]\d+)?)\s*[^\])]*[\])]/i);
  if (gtMatch) {
    const low = normalizeNumberToken(gtMatch[1]);
    if (low !== null) return {low, high: null, matchedText: gtMatch[0]};
  }

  return null;
}

export function convertUnitIfNeeded(
  id: BiomarkerId,
  value: number,
  unitText: string,
): {value: number; unit: string; originalValue?: number; convertedFrom?: string} {
  const entry = BIOMARKER_BY_ID[id];
  const lower = unitText.toLowerCase().replace(/\s+/g, '');

  if (id === 'platelets') {
    if (lower.includes('lakh') || lower.includes('lac')) {
      return {
        value: value * 100,
        unit: entry.unit,
        originalValue: value,
        convertedFrom: 'lakh/µL',
      };
    }
    if (value > 1000) {
      return {
        value: value / 1000,
        unit: entry.unit,
        originalValue: value,
        convertedFrom: lower.includes('cumm') ? '/cumm' : 'cells/µL',
      };
    }
    return {value, unit: entry.unit};
  }

  if (id === 'hba1c' && (lower.includes('mmol/mol') || lower.includes('ifcc'))) {
    const converted = 0.09148 * value + 2.152;
    return {
      value: converted,
      unit: entry.unit,
      originalValue: value,
      convertedFrom: 'mmol/mol',
    };
  }

  if (lower.includes('mmol/l') || lower.includes('mmol')) {
    if (id === 'fasting_glucose') {
      return {
        value: value * 18,
        unit: entry.unit,
        originalValue: value,
        convertedFrom: 'mmol/L',
      };
    }
    if (id === 'total_cholesterol' || id === 'ldl_cholesterol' || id === 'hdl_cholesterol') {
      return {
        value: value * 38.67,
        unit: entry.unit,
        originalValue: value,
        convertedFrom: 'mmol/L',
      };
    }
    if (id === 'triglycerides') {
      return {
        value: value * 88.57,
        unit: entry.unit,
        originalValue: value,
        convertedFrom: 'mmol/L',
      };
    }
  }

  return {value, unit: entry.unit};
}

function splitIntoSegments(rawText: string): string[] {
  const lines = rawText.split(/\r?\n/);
  const segments: string[] = [];

  for (const rawLine of lines) {
    const line = rawLine.trim();
    if (!line) continue;

    // Split on semicolons first
    const semiParts = line.split(';');
    for (const semiPart of semiParts) {
      const part = semiPart.trim();
      if (!part) continue;

      // Split on commas that separate distinct tests (comma followed by whitespace and a letter),
      // while preserving thousands separators (245,000), decimal commas (6,1), and name qualifiers
      // like "Cholesterol, Total: 224" or "Glucose, Fasting: 112".
      const commaParts = part.split(/,\s+(?=(?!(?:total|fasting|serum|plasma|blood|direct|calculated|random|count|level|free|post[- ]?prandial)\b)[A-Za-z])/i);
      for (const cPart of commaParts) {
        const clean = cPart.trim();
        if (clean) segments.push(clean);
      }
    }
  }

  return segments;
}

export function matchBiomarkerAlias(
  text: string,
): {id: BiomarkerId; matchIndex: number; matchLength: number} | null {
  for (const entry of SORTED_BIOMARKERS) {
    // Check longer aliases first within same biomarker
    const aliases = [...entry.aliases].sort((a, b) => b.length - a.length);
    for (const alias of aliases) {
      const pattern = new RegExp(`(?<![A-Za-z])${escapeRegex(alias)}(?![A-Za-z0-9])`, 'i');
      const match = pattern.exec(text);
      if (match) {
        return {
          id: entry.id,
          matchIndex: match.index,
          matchLength: match[0].length,
        };
      }
    }
  }
  return null;
}

export function parseLabReportText(
  rawText: string,
  sex: Sex,
): ParseLabResult {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return {
      parameters: [],
      unrecognisedLines: [],
      detectedDate: null,
      detectedLabName: null,
    };
  }

  const segments = splitIntoSegments(trimmed);
  const parameters: ParsedParameter[] = [];
  const seenIds = new Set<BiomarkerId>();
  const unrecognisedLines: UnrecognisedLine[] = [];

  for (const segment of segments) {
    const matched = matchBiomarkerAlias(segment);
    if (!matched) {
      unrecognisedLines.push({line: segment, reason: 'Unrecognised test name'});
      continue;
    }

    const entry = BIOMARKER_BY_ID[matched.id];
    const afterAlias = segment.slice(matched.matchIndex + matched.matchLength);

    // Strip any embedded report reference range before finding the result number
    const rangeInfo = extractReportRange(afterAlias);
    const withoutRange = rangeInfo
      ? afterAlias.replace(rangeInfo.matchedText, ' ')
      : afterAlias;

    // Strip common non-numeric qualifiers right after test name, e.g. "(g/dL)", "(F)", "(Direct)", ", Total", "Count", "%"
    const searchable = withoutRange
      .replace(/^\s*\([A-Za-z0-9/%µ×^.\s-]{1,20}\)/, ' ')
      .replace(/^\s*,?\s*(?:total|count|level|result|direct|calculated|fasting|serum|blood|plasma|value|reading|test)\b/i, ' ')
      .replace(/^\s*%\s*(?=[:=\-\t ]*\d)/, ' ');

    // Take the first number after the alias, allowing separators : - = | tab spaces
    const numMatch = searchable.match(/^\s*(?:[:=\-|\t ]+|of\s+|is\s+)*(-?\d{1,3}(?:,\d{3})+(?:\.\d+)?|-?\d+,\d{1,2}|-?\d+(?:\.\d+)?)/i);
    if (!numMatch) {
      unrecognisedLines.push({line: segment, reason: 'No numeric value found'});
      continue;
    }

    const rawValue = normalizeNumberToken(numMatch[1]);
    if (rawValue === null) {
      unrecognisedLines.push({line: segment, reason: 'Invalid number format'});
      continue;
    }

    if (rawValue < 0) {
      unrecognisedLines.push({line: segment, reason: 'Negative value out of plausible range'});
      continue;
    }

    const afterNumber = searchable.slice((numMatch.index ?? 0) + numMatch[0].length);
    const unitMatch = afterNumber.match(/^\s*(lakh|lac|mmol\/mol|mmol\/l|ifcc|mg\/dl|g\/dl|ng\/ml|miu\/l|x\s*10\^?3\/u?l|×\s*10³\/µl|\/cumm|%|k\/ul)?/i);
    const detectedUnit = unitMatch?.[1]?.trim() ?? '';

    const converted = convertUnitIfNeeded(matched.id, rawValue, detectedUnit);

    if (converted.value < 0 || converted.value > entry.plausibilityMax) {
      unrecognisedLines.push({
        line: segment,
        reason: 'Value outside plausible clinical bounds',
      });
      continue;
    }

    if (seenIds.has(matched.id)) {
      unrecognisedLines.push({
        line: segment,
        reason: `Duplicate entry for ${entry.text.en.name} (first value kept)`,
      });
      continue;
    }

    const standardRange = getStandardRange(matched.id, sex);
    const refLow = rangeInfo ? rangeInfo.low : standardRange.low;
    const refHigh = rangeInfo ? rangeInfo.high : standardRange.high;
    const rangeSource: 'report' | 'standard' = rangeInfo ? 'report' : 'standard';

    const status = evaluateParameterStatus(
      matched.id,
      converted.value,
      refLow,
      refHigh,
    );

    seenIds.add(matched.id);
    parameters.push({
      id: matched.id,
      displayName: entry.text.en.name,
      rawName: segment.slice(matched.matchIndex, matched.matchIndex + matched.matchLength),
      value: converted.value,
      unit: converted.unit,
      originalValue: converted.originalValue,
      convertedFrom: converted.convertedFrom,
      refLow,
      refHigh,
      rangeSource,
      status,
      needsCheck: false,
    });
  }

  return {
    parameters,
    unrecognisedLines,
    detectedDate: null,
    detectedLabName: null,
  };
}

export function formatLabValue(value: number, id?: BiomarkerId): string {
  if (id === 'platelets' || id === 'fasting_glucose' || id === 'total_cholesterol' || id === 'ldl_cholesterol' || id === 'hdl_cholesterol' || id === 'triglycerides' || id === 'vitamin_d') {
    return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '');
  }
  return Number.isInteger(value) ? String(value) : value.toFixed(1).replace(/\.0$/, '');
}
