import type {
  DoseLog,
  LabReport,
  Medicine,
  MedicineEvent,
  ModeDataset,
  ProfileData,
} from '../types';
import {getDoseKey, getLocalOffsetDateKey, toLocalDateKey} from './doses';
import {parseLabReportText} from './labEngine';

export const DEMO_REPORT_2_TEXT = `Fasting Glucose: 112 mg/dL
HbA1c: 6.1 %
Total Cholesterol: 224 mg/dL
LDL Cholesterol: 142 mg/dL
HDL Cholesterol: 38 mg/dL
Triglycerides: 180 mg/dL
Hemoglobin: 11.2 g/dL
Platelets: 245 x10^3/uL`;

export const DEMO_REPORT_1_TEXT = `Fasting Glucose: 128 mg/dL
HbA1c: 6.6 %
Total Cholesterol: 236 mg/dL
LDL Cholesterol: 152 mg/dL
HDL Cholesterol: 37 mg/dL
Triglycerides: 190 mg/dL
Hemoglobin: 13.2 g/dL
Platelets: 238 x10^3/uL`;

export const DEMO_REPORT_MINUS60_TEXT = `Fasting Glucose: 136 mg/dL
HbA1c: 6.8 %
Total Cholesterol: 246 mg/dL
LDL Cholesterol: 160 mg/dL
HDL Cholesterol: 36 mg/dL
Triglycerides: 198 mg/dL
Hemoglobin: 13.5 g/dL
Platelets: 236 x10^3/uL`;

export const DEMO_REPORT_MINUS90_TEXT = `Fasting Glucose: 144 mg/dL
HbA1c: 7.1 %
Total Cholesterol: 254 mg/dL
LDL Cholesterol: 168 mg/dL
HDL Cholesterol: 35 mg/dL
Triglycerides: 210 mg/dL
Hemoglobin: 13.8 g/dL
Platelets: 240 x10^3/uL`;

export function createDemoDataset(today: Date = new Date()): ModeDataset {
  const todayKey = toLocalDateKey(today);
  const startDateKey = getLocalOffsetDateKey(-6, today);
  const report1DateKey = getLocalOffsetDateKey(-30, today);
  const reportMinus60DateKey = getLocalOffsetDateKey(-60, today);
  const reportMinus90DateKey = getLocalOffsetDateKey(-90, today);

  const medicines: Medicine[] = [
    {
      id: 'med_metformin',
      name: 'Metformin',
      dosage: '500mg',
      timings: ['morning', 'night'],
      mealRelation: 'after',
      durationDays: 60,
      startDate: startDateKey,
      notes: 'Take with a glass of water after meals.',
      pillsInStock: 6, // 3 days left → triggers low-stock refill alert
      status: 'active',
      createdAt: `${startDateKey}T08:00:00.000Z`,
    },
    {
      id: 'med_atorvastatin',
      name: 'Atorvastatin',
      dosage: '10mg',
      timings: ['night'],
      mealRelation: 'after',
      durationDays: 60,
      startDate: startDateKey,
      pillsInStock: 24,
      status: 'active',
      createdAt: `${startDateKey}T08:05:00.000Z`,
    },
    {
      id: 'med_pantoprazole',
      name: 'Pantoprazole',
      dosage: '40mg',
      timings: ['morning'],
      mealRelation: 'before',
      durationDays: 14,
      startDate: startDateKey,
      pillsInStock: 8,
      status: 'active',
      createdAt: `${startDateKey}T08:10:00.000Z`,
    },
    {
      id: 'med_vitd3',
      name: 'Vitamin D3',
      dosage: '1000 IU',
      timings: ['morning'],
      mealRelation: 'after',
      durationDays: 30,
      startDate: startDateKey,
      pillsInStock: 24,
      status: 'active',
      createdAt: `${startDateKey}T08:15:00.000Z`,
    },
  ];

  // Seed days -6 to -1 (~77% taken: 23 of 30 taken, 7 missed clustered on Metformin Night)
  const doseLogs: Record<string, DoseLog> = {};
  const missedSpecs = new Set([
    'med_metformin__night__-5',
    'med_metformin__night__-3',
    'med_metformin__night__-2',
    'med_metformin__night__-1',
    'med_atorvastatin__night__-4',
    'med_atorvastatin__night__-1',
    'med_vitd3__morning__-3',
  ]);

  for (let offset = -6; offset <= -1; offset += 1) {
    const dateKey = getLocalOffsetDateKey(offset, today);
    for (const med of medicines) {
      for (const timing of med.timings) {
        const key = getDoseKey(med.id, timing, dateKey);
        const specKey = `${med.id}__${timing}__${offset}`;
        const isMissed = missedSpecs.has(specKey);
        const hour = timing === 'morning' ? '08:15' : timing === 'afternoon' ? '14:10' : '21:15';
        doseLogs[key] = {
          key,
          medicineId: med.id,
          medicineName: med.name,
          dosage: med.dosage,
          timing,
          date: dateKey,
          state: isMissed ? 'missed' : 'taken',
          markedAt: `${dateKey}T${hour}:00.000`,
          reason: isMissed
            ? specKey === 'med_vitd3__morning__-3'
              ? 'Felt unwell'
              : 'Forgot'
            : undefined,
        };
      }
    }
  }

  // Today: Morning doses Taken, rest Pending
  for (const med of medicines) {
    for (const timing of med.timings) {
      if (timing === 'morning') {
        const key = getDoseKey(med.id, timing, todayKey);
        doseLogs[key] = {
          key,
          medicineId: med.id,
          medicineName: med.name,
          dosage: med.dosage,
          timing,
          date: todayKey,
          state: 'taken',
          markedAt: `${todayKey}T08:10:00.000`,
        };
      }
    }
  }

  const parsed1 = parseLabReportText(DEMO_REPORT_1_TEXT, 'male');
  const report1: LabReport = {
    id: 'demo_report_1',
    date: report1DateKey,
    labName: 'City Diagnostics Lab',
    sourceType: 'text',
    rawText: DEMO_REPORT_1_TEXT,
    parameters: parsed1.parameters,
    otherValues: [],
    unrecognisedLines: parsed1.unrecognisedLines,
    engine: 'rule',
    engineLabel: 'Rule-based',
    verified: true,
    confirmedByUser: true,
    qaHistory: [],
    createdAt: `${report1DateKey}T10:30:00.000Z`,
  };

  const parsed2 = parseLabReportText(DEMO_REPORT_2_TEXT, 'male');
  const report2: LabReport = {
    id: 'demo_report_2',
    date: todayKey,
    labName: 'City Diagnostics Lab',
    sourceType: 'text',
    rawText: DEMO_REPORT_2_TEXT,
    parameters: parsed2.parameters,
    otherValues: [],
    unrecognisedLines: parsed2.unrecognisedLines,
    engine: 'rule',
    engineLabel: 'Rule-based',
    verified: true,
    confirmedByUser: true,
    qaHistory: [],
    createdAt: `${todayKey}T09:00:00.000Z`,
  };

  const parsedMinus90 = parseLabReportText(DEMO_REPORT_MINUS90_TEXT, 'male');
  const reportMinus90: LabReport = {
    id: 'demo_report_minus90',
    date: reportMinus90DateKey,
    labName: 'City Diagnostics Lab',
    sourceType: 'text',
    rawText: DEMO_REPORT_MINUS90_TEXT,
    parameters: parsedMinus90.parameters,
    otherValues: [],
    unrecognisedLines: parsedMinus90.unrecognisedLines,
    engine: 'rule',
    engineLabel: 'Rule-based',
    verified: true,
    confirmedByUser: true,
    qaHistory: [],
    createdAt: `${reportMinus90DateKey}T10:15:00.000Z`,
  };

  const parsedMinus60 = parseLabReportText(DEMO_REPORT_MINUS60_TEXT, 'male');
  const reportMinus60: LabReport = {
    id: 'demo_report_minus60',
    date: reportMinus60DateKey,
    labName: 'City Diagnostics Lab',
    sourceType: 'text',
    rawText: DEMO_REPORT_MINUS60_TEXT,
    parameters: parsedMinus60.parameters,
    otherValues: [],
    unrecognisedLines: parsedMinus60.unrecognisedLines,
    engine: 'rule',
    engineLabel: 'Rule-based',
    verified: true,
    confirmedByUser: true,
    qaHistory: [],
    createdAt: `${reportMinus60DateKey}T10:20:00.000Z`,
  };

  const medicineEvents: MedicineEvent[] = medicines.map((m, i) => ({
    id: `demo_ev_${i}`,
    date: startDateKey,
    timestamp: `${startDateKey}T08:0${i}:00.000Z`,
    medicineId: m.id,
    medicineName: `${m.name} ${m.dosage}`,
    type: 'started',
  }));

  const ravi: ProfileData = {
    profile: {
      id: 'ravi_demo',
      name: 'Ravi Deshmukh',
      age: 58,
      sex: 'male',
      language: 'en',
      relation: 'Self',
      caregiverName: 'Sneha (daughter)',
      caregiverPhone: '+91 90000 00000',
    },
    medicines,
    doseLogs,
    labReports: [report2, report1, reportMinus60, reportMinus90],
    doctorBriefs: [],
    manualNotes: [],
    medicineEvents,
    draftSymptomsNotes: 'Mild afternoon fatigue this past week.',
    draftReportText: DEMO_REPORT_2_TEXT,
  };

  return {profiles: [ravi]};
}

export function createEmptyRealDataset(): ModeDataset {
  return {
    profiles: [
      {
        profile: {
          id: 'real_primary',
          name: 'My Profile',
          age: 40,
          sex: 'male',
          language: 'en',
          relation: 'Self',
        },
        medicines: [],
        doseLogs: {},
        labReports: [],
        doctorBriefs: [],
        manualNotes: [],
        medicineEvents: [],
        draftSymptomsNotes: '',
        draftReportText: '',
      },
    ],
  };
}
