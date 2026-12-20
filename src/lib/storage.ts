import {z} from 'zod';
import type {AppPreferences, ModeDataset} from '../types';

const PREFS_KEY = 'mt_prefs_v1';
const DEMO_KEY = 'mt_demo_dataset_v1';
const REAL_KEY = 'mt_real_dataset_v1';

export const DEFAULT_PREFS: AppPreferences = {
  demoMode: true,
  onboardingComplete: false,
  theme: 'light',
  textScale: 100,
  highContrast: false,
  language: 'en',
  remindersEnabled: false,
  reminderTimes: {
    morning: '08:00',
    afternoon: '14:00',
    night: '21:00',
  },
  activeProfileId: 'ravi_demo',
};

const ExportBackupSchema = z.object({
  version: z.literal(1),
  exportedAt: z.string(),
  dataset: z.object({
    profiles: z.array(
      z.object({
        profile: z.object({
          id: z.string(),
          name: z.string(),
          age: z.number(),
          sex: z.enum(['male', 'female', 'other']),
          language: z.enum(['en', 'hi', 'mr']),
          relation: z.string(),
        }),
        medicines: z.array(z.any()),
        doseLogs: z.record(z.string(), z.any()),
        labReports: z.array(z.any()),
        doctorBriefs: z.array(z.any()),
        manualNotes: z.array(z.any()),
        medicineEvents: z.array(z.any()),
        draftSymptomsNotes: z.string().default(''),
        draftReportText: z.string().default(''),
      }),
    ),
  }),
});

export function loadPrefs(): AppPreferences {
  try {
    const raw = localStorage.getItem(PREFS_KEY);
    if (!raw) return DEFAULT_PREFS;
    const parsed = JSON.parse(raw) as Partial<AppPreferences>;
    return {
      ...DEFAULT_PREFS,
      ...parsed,
      reminderTimes: {
        ...DEFAULT_PREFS.reminderTimes,
        ...(parsed.reminderTimes ?? {}),
      },
    };
  } catch {
    return DEFAULT_PREFS;
  }
}

export function savePrefs(prefs: AppPreferences): void {
  try {
    localStorage.setItem(PREFS_KEY, JSON.stringify(prefs));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function loadDataset(demoMode: boolean): ModeDataset | null {
  try {
    const key = demoMode ? DEMO_KEY : REAL_KEY;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as ModeDataset;
  } catch {
    return null;
  }
}

export function saveDataset(demoMode: boolean, dataset: ModeDataset): void {
  try {
    const key = demoMode ? DEMO_KEY : REAL_KEY;
    localStorage.setItem(key, JSON.stringify(dataset));
  } catch {
    // Ignore quota errors gracefully
  }
}

export function clearDataset(demoMode: boolean): void {
  try {
    localStorage.removeItem(demoMode ? DEMO_KEY : REAL_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function createExportJson(dataset: ModeDataset): string {
  return JSON.stringify(
    {
      version: 1,
      exportedAt: new Date().toISOString(),
      dataset,
    },
    null,
    2,
  );
}

export function parseImportJson(rawJson: string): ModeDataset {
  const parsed: unknown = JSON.parse(rawJson);
  const result = ExportBackupSchema.safeParse(parsed);
  if (!result.success) {
    throw new Error('Invalid MediTrack backup file format.');
  }
  return result.data.dataset as ModeDataset;
}
