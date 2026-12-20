export type Language = 'en' | 'hi' | 'mr';

export type Sex = 'male' | 'female' | 'other';

export type Timing = 'morning' | 'afternoon' | 'night';

export type MealRelation = 'before' | 'after' | 'with';

export type DoseState = 'pending' | 'taken' | 'missed';

export type MissedReason =
  | 'Forgot'
  | 'Felt unwell'
  | 'Ran out'
  | 'Side effects'
  | 'Other';

export type LabStatus = 'Normal' | 'Low' | 'High' | 'Critical';

export type TrendDirection = 'better' | 'worse' | 'stable';

export type PageId =
  | 'today'
  | 'schedule'
  | 'labs'
  | 'timeline'
  | 'brief'
  | 'settings';

export type ThemeMode = 'light' | 'dark';

export type TextScale = 100 | 125 | 150;

export type SymptomTag = 'Fine' | 'Dizzy' | 'Nausea' | 'Headache' | 'Other';

export interface Profile {
  id: string;
  name: string;
  age: number;
  sex: Sex;
  language: Language;
  relation: string;
  phone?: string;
  caregiverName?: string;
  caregiverPhone?: string;
}

export interface Medicine {
  id: string;
  name: string;
  dosage: string;
  timings: Timing[];
  mealRelation: MealRelation;
  durationDays: number;
  startDate: string; // local YYYY-MM-DD
  notes?: string;
  pillsInStock?: number;
  status: 'active' | 'paused' | 'deleted';
  createdAt: string;
  pausedAt?: string;
  deletedAt?: string;
}

export interface DoseLog {
  key: string; // `${medicineId}__${timing}__${date}`
  medicineId: string;
  medicineName: string;
  dosage: string;
  timing: Timing;
  date: string; // local YYYY-MM-DD
  state: DoseState;
  markedAt?: string; // ISO string
  reason?: MissedReason;
  symptom?: SymptomTag;
}

export interface BiomarkerIdMap {
  fasting_glucose: string;
  hba1c: string;
  total_cholesterol: string;
  ldl_cholesterol: string;
  hdl_cholesterol: string;
  triglycerides: string;
  hemoglobin: string;
  platelets: string;
  wbc: string;
  creatinine: string;
  tsh: string;
  vitamin_d: string;
}

export type BiomarkerId = keyof BiomarkerIdMap;

export interface ParsedParameter {
  id: BiomarkerId;
  displayName: string;
  rawName?: string;
  value: number;
  unit: string;
  originalValue?: number;
  convertedFrom?: string;
  refLow: number | null;
  refHigh: number | null;
  rangeSource: 'report' | 'standard';
  status: LabStatus;
  needsCheck: boolean;
  checkReason?: string;
}

export interface OtherLabValue {
  name: string;
  value: number;
  unit: string;
  referenceLow: number | null;
  referenceHigh: number | null;
}

export interface UnrecognisedLine {
  line: string;
  reason: string;
}

export interface QaEntry {
  id: string;
  question: string;
  answer: string;
  source: 'ai' | 'faq' | 'demo' | 'guard';
  timestamp: string;
}

export interface LabReport {
  id: string;
  date: string; // local YYYY-MM-DD
  labName: string;
  sourceType: 'text' | 'csv' | 'image' | 'pdf';
  rawText: string;
  parameters: ParsedParameter[];
  otherValues: OtherLabValue[];
  unrecognisedLines: UnrecognisedLine[];
  engine: 'rule' | 'ai';
  engineLabel: 'Rule-based' | 'Rule-based (offline)' | 'AI-enhanced (Gemini)';
  verified: boolean;
  confirmedByUser: boolean;
  aiSummary?: string;
  aiItems?: Record<string, string>;
  aiDoctorQuestions?: string[];
  aiFollowUpNote?: string;
  qaHistory: QaEntry[];
  createdAt: string;
}

export interface DoctorBriefRecord {
  id: string;
  date: string; // local YYYY-MM-DD
  createdAt: string;
  rangeDays: 7 | 30;
  symptomsNotes: string;
  adherencePct: number;
  abnormalCount: number;
  medicineCount: number;
}

export interface ManualNote {
  id: string;
  date: string; // local YYYY-MM-DD
  text: string;
  createdAt: string;
}

export interface MedicineEvent {
  id: string;
  date: string; // local YYYY-MM-DD
  timestamp: string;
  medicineId: string;
  medicineName: string;
  type: 'started' | 'paused' | 'resumed' | 'completed' | 'deleted';
}

export interface ReminderTimes {
  morning: string; // HH:mm
  afternoon: string; // HH:mm
  night: string; // HH:mm
}

export interface AppPreferences {
  demoMode: boolean;
  onboardingComplete?: boolean;
  userName?: string;
  userAge?: number;
  userPhone?: string;
  tourCompleted?: boolean;
  theme: ThemeMode;
  textScale: TextScale;
  highContrast: boolean;
  language: Language;
  remindersEnabled: boolean;
  reminderTimes: ReminderTimes;
  alarmSoundEnabled?: boolean;
  escalationMinutes?: number;
  activeProfileId: string;
}

export interface ProfileData {
  profile: Profile;
  medicines: Medicine[];
  doseLogs: Record<string, DoseLog>;
  labReports: LabReport[];
  doctorBriefs: DoctorBriefRecord[];
  manualNotes: ManualNote[];
  medicineEvents: MedicineEvent[];
  draftSymptomsNotes: string;
  draftReportText: string;
}

export interface ModeDataset {
  profiles: ProfileData[];
}

export interface PrescriptionDraftItem {
  id: string;
  name: string;
  dosage: string;
  timings: Timing[];
  mealRelation: MealRelation;
  durationDays: number;
  selected: boolean;
}
