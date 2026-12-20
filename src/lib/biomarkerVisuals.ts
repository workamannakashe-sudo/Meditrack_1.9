import type {BiomarkerId, TrendDirection} from '../types';

export type ChartStructure = 'area' | 'bar' | 'line';

export interface BiomarkerVisual {
  color: string;
  softBg: string;
  border: string;
  chartType: ChartStructure;
  shortLabel: string;
}

export const BIOMARKER_VISUALS: Record<BiomarkerId, BiomarkerVisual> = {
  fasting_glucose: {
    color: '#EA580C', // Orange
    softBg: 'rgba(234, 88, 12, 0.10)',
    border: 'rgba(234, 88, 12, 0.32)',
    chartType: 'area',
    shortLabel: 'Glucose',
  },
  hba1c: {
    color: '#E11D48', // Rose
    softBg: 'rgba(225, 29, 72, 0.10)',
    border: 'rgba(225, 29, 72, 0.32)',
    chartType: 'line',
    shortLabel: 'HbA1c',
  },
  total_cholesterol: {
    color: '#7C3AED', // Violet
    softBg: 'rgba(124, 58, 237, 0.10)',
    border: 'rgba(124, 58, 237, 0.32)',
    chartType: 'bar',
    shortLabel: 'Total Chol.',
  },
  ldl_cholesterol: {
    color: '#C026D3', // Fuchsia
    softBg: 'rgba(192, 38, 211, 0.10)',
    border: 'rgba(192, 38, 211, 0.32)',
    chartType: 'bar',
    shortLabel: 'LDL',
  },
  hdl_cholesterol: {
    color: '#059669', // Emerald
    softBg: 'rgba(5, 150, 105, 0.10)',
    border: 'rgba(5, 150, 105, 0.32)',
    chartType: 'area',
    shortLabel: 'HDL',
  },
  triglycerides: {
    color: '#0891B2', // Cyan
    softBg: 'rgba(8, 145, 178, 0.10)',
    border: 'rgba(8, 145, 178, 0.32)',
    chartType: 'bar',
    shortLabel: 'Triglyc.',
  },
  hemoglobin: {
    color: '#DC2626', // Crimson
    softBg: 'rgba(220, 38, 38, 0.10)',
    border: 'rgba(220, 38, 38, 0.32)',
    chartType: 'area',
    shortLabel: 'Hemoglobin',
  },
  platelets: {
    color: '#4F46E5', // Indigo
    softBg: 'rgba(79, 70, 229, 0.10)',
    border: 'rgba(79, 70, 229, 0.32)',
    chartType: 'line',
    shortLabel: 'Platelets',
  },
  wbc: {
    color: '#2563EB', // Blue
    softBg: 'rgba(37, 99, 235, 0.10)',
    border: 'rgba(37, 99, 235, 0.32)',
    chartType: 'bar',
    shortLabel: 'WBC',
  },
  creatinine: {
    color: '#0D9488', // Teal
    softBg: 'rgba(13, 148, 136, 0.10)',
    border: 'rgba(13, 148, 136, 0.32)',
    chartType: 'line',
    shortLabel: 'Creatinine',
  },
  tsh: {
    color: '#D97706', // Amber
    softBg: 'rgba(217, 119, 6, 0.10)',
    border: 'rgba(217, 119, 6, 0.32)',
    chartType: 'area',
    shortLabel: 'TSH',
  },
  vitamin_d: {
    color: '#65A30D', // Lime
    softBg: 'rgba(101, 163, 13, 0.10)',
    border: 'rgba(101, 163, 13, 0.32)',
    chartType: 'bar',
    shortLabel: 'Vitamin D',
  },
};

export function getHealthVerdict(
  direction: TrendDirection,
  latestStatus: 'Normal' | 'Low' | 'High' | 'Critical',
): {
  label: string;
  color: string;
  badgeClass: string;
} {
  if (latestStatus === 'Critical') {
    return {
      label: 'Critical — Contact Doctor',
      color: '#B91C1C',
      badgeClass:
        'border-red-400 bg-red-100 text-red-900 dark:border-red-700 dark:bg-red-950/70 dark:text-red-200',
    };
  }
  if (direction === 'better') {
    return {
      label: latestStatus === 'Normal' ? 'Healthy & Improved' : 'Improving Toward Range',
      color: '#15803D',
      badgeClass:
        'border-emerald-300 bg-emerald-50 text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200',
    };
  }
  if (direction === 'worse') {
    return {
      label: 'Needs Doctor Attention',
      color: '#DC2626',
      badgeClass:
        'border-red-300 bg-red-50 text-red-800 dark:border-red-800 dark:bg-red-950/60 dark:text-red-200',
    };
  }
  if (latestStatus === 'Normal') {
    return {
      label: 'Healthy & Stable',
      color: '#04686C',
      badgeClass:
        'border-teal-300 bg-teal-50 text-teal-800 dark:border-teal-800 dark:bg-teal-950/60 dark:text-teal-200',
    };
  }
  return {
    label: 'Out of Range — Stable',
    color: '#D97706',
    badgeClass:
      'border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-800 dark:bg-amber-950/60 dark:text-amber-200',
  };
}
