import {create} from 'zustand';
import type {
  AppPreferences,
  DoctorBriefRecord,
  DoseLog,
  DoseState,
  LabReport,
  Language,
  ManualNote,
  Medicine,
  MissedReason,
  ModeDataset,
  PageId,
  Profile,
  ProfileData,
  QaEntry,
  ReminderTimes,
  SymptomTag,
  TextScale,
  ThemeMode,
  Timing,
} from '../types';
import {createDemoDataset, createEmptyRealDataset} from '../lib/demoData';
import {getDoseKey, toLocalDateKey} from '../lib/doses';
import {loadDataset, loadPrefs, saveDataset, savePrefs, clearDataset} from '../lib/storage';

export interface ToastItem {
  id: string;
  message: string;
  tone: 'info' | 'success' | 'warning' | 'error';
}

interface AppStoreState {
  prefs: AppPreferences;
  dataset: ModeDataset;
  activePage: PageId;
  activeLabReportId: string | null;
  toasts: ToastItem[];
  aiConfigured: boolean;
  alarmTiming: Timing | null;
  alarmIsTest: boolean;
  snoozedUntilMs: number | null;
  snoozedTiming: Timing | null;
  helpModalOpen: boolean;
  shareModalOpen: boolean;
  tourActive: boolean;

  setActivePage: (page: PageId) => void;
  setActiveLabReportId: (id: string | null) => void;
  setAiConfigured: (ready: boolean) => void;
  openAlarm: (timing: Timing, isTest?: boolean) => void;
  closeAlarm: () => void;
  snoozeAlarm: (minutes: number, timing: Timing) => void;
  setHelpModalOpen: (open: boolean) => void;
  setShareModalOpen: (open: boolean) => void;
  setTourActive: (active: boolean) => void;
  pushToast: (message: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;

  setDemoMode: (enabled: boolean) => void;
  completeOnboarding: (name: string, age: number, phone: string, mode: 'real' | 'demo') => void;
  reopenOnboarding: () => void;
  signOutAccount: (eraseData: boolean) => void;
  resetDemoData: () => void;
  setTheme: (theme: ThemeMode) => void;
  setTextScale: (scale: TextScale) => void;
  setHighContrast: (enabled: boolean) => void;
  setLanguage: (lang: Language) => void;
  setRemindersEnabled: (enabled: boolean) => void;
  setReminderTimes: (times: ReminderTimes) => void;
  setAlarmSoundEnabled: (enabled: boolean) => void;
  setEscalationMinutes: (minutes: number) => void;

  setActiveProfile: (profileId: string) => void;
  addProfile: (profile: Omit<Profile, 'id'>) => void;
  updateProfile: (profileId: string, patch: Partial<Omit<Profile, 'id'>>) => void;

  addMedicine: (med: Omit<Medicine, 'id' | 'status' | 'createdAt'>) => void;
  updateMedicine: (id: string, patch: Partial<Omit<Medicine, 'id' | 'createdAt'>>) => void;
  togglePauseMedicine: (id: string) => void;
  deleteMedicine: (id: string) => void;

  setDoseState: (
    med: Medicine,
    timing: Timing,
    dateKey: string,
    state: DoseState,
    reason?: MissedReason,
    symptom?: SymptomTag,
  ) => void;
  setDoseSymptom: (doseKey: string, symptom: SymptomTag | undefined) => void;

  saveLabReport: (report: LabReport) => void;
  updateLabReport: (id: string, patch: Partial<LabReport>) => void;
  deleteLabReport: (id: string) => void;
  appendLabQa: (reportId: string, entry: QaEntry) => void;
  setDraftReportText: (text: string) => void;

  setDraftSymptomsNotes: (text: string) => void;
  saveDoctorBriefRecord: (record: Omit<DoctorBriefRecord, 'id' | 'createdAt'>) => void;

  addManualNote: (text: string) => void;
  deleteManualNote: (id: string) => void;

  importDataset: (dataset: ModeDataset) => void;
  deleteAllCurrentModeData: () => void;
}

let idCounter = 0;
function makeUniqueId(prefix: string): string {
  idCounter += 1;
  return `${prefix}_${Date.now()}_${idCounter}_${Math.random().toString(36).slice(2, 6)}`;
}

function dedupeById<T extends {id: string}>(items: T[], prefix: string): {items: T[]; changed: boolean} {
  const seen = new Set<string>();
  let changed = false;
  const next = items.map((item) => {
    if (!seen.has(item.id)) {
      seen.add(item.id);
      return item;
    }
    changed = true;
    const uniqueId = makeUniqueId(prefix);
    seen.add(uniqueId);
    return {...item, id: uniqueId};
  });
  return {items: next, changed};
}

function getInitialDataset(demoMode: boolean): ModeDataset {
  const existing = loadDataset(demoMode);
  if (existing && existing.profiles.length > 0) {
    let repaired = false;
    let profiles = existing.profiles.map((p) => {
      const evRes = dedupeById(p.medicineEvents, 'ev');
      const briefRes = dedupeById(p.doctorBriefs, 'brief');
      const noteRes = dedupeById(p.manualNotes, 'note');
      if (evRes.changed || briefRes.changed || noteRes.changed) {
        repaired = true;
        return {
          ...p,
          medicineEvents: evRes.items,
          doctorBriefs: briefRes.items,
          manualNotes: noteRes.items,
        };
      }
      return p;
    });

    if (demoMode) {
      const primary = profiles[0];
      const hasLegacyTwo =
        primary.labReports.some((r) => r.id === 'demo_report_1') &&
        primary.labReports.some((r) => r.id === 'demo_report_2');
      const missingHistory =
        !primary.labReports.some((r) => r.id === 'demo_report_minus60') ||
        !primary.labReports.some((r) => r.id === 'demo_report_minus90');
      if (hasLegacyTwo && missingHistory) {
        const freshDemo = createDemoDataset();
        const extraReports = freshDemo.profiles[0].labReports.filter(
          (r) => !primary.labReports.some((existingRep) => existingRep.id === r.id),
        );
        profiles = profiles.map((p, idx) =>
          idx === 0 ? {...p, labReports: [...p.labReports, ...extraReports]} : p,
        );
        repaired = true;
      }
    }
    const result: ModeDataset = {profiles};
    if (repaired) {
      saveDataset(demoMode, result);
    }
    return result;
  }
  const fresh = demoMode ? createDemoDataset() : createEmptyRealDataset();
  saveDataset(demoMode, fresh);
  return fresh;
}

function updateActiveProfile(
  dataset: ModeDataset,
  activeProfileId: string,
  updater: (p: ProfileData) => ProfileData,
): ModeDataset {
  const exists = dataset.profiles.some((p) => p.profile.id === activeProfileId);
  const targetId = exists ? activeProfileId : dataset.profiles[0]?.profile.id;
  return {
    profiles: dataset.profiles.map((p) => (p.profile.id === targetId ? updater(p) : p)),
  };
}

const initialPrefs = loadPrefs();
const initialDataset = getInitialDataset(initialPrefs.demoMode);
if (!initialDataset.profiles.some((p) => p.profile.id === initialPrefs.activeProfileId)) {
  initialPrefs.activeProfileId = initialDataset.profiles[0].profile.id;
  savePrefs(initialPrefs);
}

export const useAppStore = create<AppStoreState>((set, get) => ({
  prefs: initialPrefs,
  dataset: initialDataset,
  activePage: 'today',
  activeLabReportId: initialDataset.profiles[0]?.labReports[0]?.id ?? null,
  toasts: [],
  aiConfigured: false,
  alarmTiming: null,
  alarmIsTest: false,
  snoozedUntilMs: null,
  snoozedTiming: null,
  helpModalOpen: false,
  shareModalOpen: false,
  tourActive: false,

  setActivePage: (page) => set({activePage: page}),
  setActiveLabReportId: (id) => set({activeLabReportId: id}),
  setAiConfigured: (ready) => set({aiConfigured: ready}),
  openAlarm: (timing, isTest = false) => set({alarmTiming: timing, alarmIsTest: isTest}),
  closeAlarm: () => set({alarmTiming: null, alarmIsTest: false}),
  snoozeAlarm: (minutes, timing) => {
    set({
      alarmTiming: null,
      alarmIsTest: false,
      snoozedUntilMs: Date.now() + minutes * 60 * 1000,
      snoozedTiming: timing,
    });
    get().pushToast(`Snoozed ${timing} reminder for ${minutes} minutes.`, 'info');
  },
  setHelpModalOpen: (open) => set({helpModalOpen: open}),
  setShareModalOpen: (open) => set({shareModalOpen: open}),
  setTourActive: (active) => {
    if (!active && !get().prefs.tourCompleted) {
      const nextPrefs: AppPreferences = {...get().prefs, tourCompleted: true};
      savePrefs(nextPrefs);
      set({tourActive: false, prefs: nextPrefs});
      return;
    }
    set({tourActive: active});
  },

  pushToast: (message, tone = 'info') => {
    const id = makeUniqueId('t');
    set((s) => ({toasts: [...s.toasts.slice(-2), {id, message, tone}]}));
    setTimeout(() => {
      set((s) => ({toasts: s.toasts.filter((t) => t.id !== id)}));
    }, 3600);
  },

  dismissToast: (id) => set((s) => ({toasts: s.toasts.filter((t) => t.id !== id)})),

  setDemoMode: (enabled) => {
    const {prefs, dataset} = get();
    if (prefs.demoMode === enabled) return;
    // Persist current mode dataset before switching
    saveDataset(prefs.demoMode, dataset);
    let nextDataset = getInitialDataset(enabled);
    if (!enabled && (prefs.userName || prefs.userAge || prefs.userPhone) && nextDataset.profiles[0]?.profile.name === 'My Profile') {
      nextDataset = {
        profiles: nextDataset.profiles.map((pd, idx) =>
          idx === 0
            ? {
                ...pd,
                profile: {
                  ...pd.profile,
                  ...(prefs.userName ? {name: prefs.userName} : {}),
                  ...(prefs.userAge ? {age: prefs.userAge} : {}),
                  ...(prefs.userPhone ? {phone: prefs.userPhone} : {}),
                },
              }
            : pd,
        ),
      };
      saveDataset(false, nextDataset);
    }
    const nextProfileId = nextDataset.profiles[0].profile.id;
    const nextPrefs: AppPreferences = {
      ...prefs,
      demoMode: enabled,
      activeProfileId: nextProfileId,
    };
    savePrefs(nextPrefs);
    set({
      prefs: nextPrefs,
      dataset: nextDataset,
      activeLabReportId: nextDataset.profiles[0]?.labReports[0]?.id ?? null,
      tourActive: false,
    });
    get().pushToast(
      enabled
        ? 'Demo Mode ON — feature walkthrough opened with 4 sample lab reports.'
        : 'Switched to Real Mode (your private dataset loaded).',
      'info',
    );
  },

  completeOnboarding: (rawName, rawAge, rawPhone, mode) => {
    const cleanName = rawName.trim().slice(0, 60);
    const parsedAge = Math.round(Number(rawAge));
    const cleanAge = Number.isFinite(parsedAge) && parsedAge >= 1 && parsedAge <= 120 ? parsedAge : undefined;
    const cleanPhone = rawPhone.trim().slice(0, 24);
    const {prefs, dataset} = get();
    // Save current dataset before switching modes
    saveDataset(prefs.demoMode, dataset);

    const isDemo = mode === 'demo';
    let nextDataset = getInitialDataset(isDemo);

    if (!isDemo && (cleanName || cleanAge !== undefined || cleanPhone)) {
      // Personalize the primary live profile with the user's name, age, and mobile number
      nextDataset = {
        profiles: nextDataset.profiles.map((pd, idx) =>
          idx === 0
            ? {
                ...pd,
                profile: {
                  ...pd.profile,
                  ...(cleanName ? {name: cleanName} : {}),
                  ...(cleanAge !== undefined ? {age: cleanAge} : {}),
                  ...(cleanPhone ? {phone: cleanPhone} : {}),
                },
              }
            : pd,
        ),
      };
      saveDataset(false, nextDataset);
    }

    const shouldLaunchTour = !prefs.tourCompleted;
    const nextProfileId = nextDataset.profiles[0].profile.id;
    const nextPrefs: AppPreferences = {
      ...prefs,
      demoMode: isDemo,
      onboardingComplete: true,
      userName: cleanName || prefs.userName,
      userAge: cleanAge ?? prefs.userAge,
      userPhone: cleanPhone || prefs.userPhone,
      activeProfileId: nextProfileId,
    };
    savePrefs(nextPrefs);

    set({
      prefs: nextPrefs,
      dataset: nextDataset,
      activePage: 'today',
      activeLabReportId: nextDataset.profiles[0]?.labReports[0]?.id ?? null,
      tourActive: shouldLaunchTour,
    });

    get().pushToast(
      isDemo
        ? `Welcome${cleanName ? `, ${cleanName}` : ''}! Exploring Demo Mode with sample data — you can still add and scan items.`
        : `Welcome${cleanName ? `, ${cleanName}` : ''}! Live Mode is ready with your own private workspace.`,
      'success',
    );
  },

  reopenOnboarding: () => {
    const nextPrefs: AppPreferences = {
      ...get().prefs,
      onboardingComplete: false,
    };
    savePrefs(nextPrefs);
    set({prefs: nextPrefs});
  },

  signOutAccount: (eraseData) => {
    const {prefs} = get();
    let nextDataset = get().dataset;
    if (eraseData) {
      clearDataset(prefs.demoMode);
      nextDataset = prefs.demoMode ? createDemoDataset() : createEmptyRealDataset();
      saveDataset(prefs.demoMode, nextDataset);
    }
    const nextPrefs: AppPreferences = {
      ...prefs,
      onboardingComplete: false,
      userName: eraseData ? undefined : prefs.userName,
      userAge: eraseData ? undefined : prefs.userAge,
      userPhone: eraseData ? undefined : prefs.userPhone,
      tourCompleted: false,
      activeProfileId: nextDataset.profiles[0].profile.id,
    };
    savePrefs(nextPrefs);
    set({
      prefs: nextPrefs,
      dataset: nextDataset,
      activePage: 'today',
      activeLabReportId: nextDataset.profiles[0]?.labReports[0]?.id ?? null,
      tourActive: false,
      shareModalOpen: false,
    });
    get().pushToast(
      eraseData
        ? 'Signed out and cleared local records for this mode.'
        : 'Signed out. Your local health records are safely kept on this device.',
      'info',
    );
  },

  resetDemoData: () => {
    const fresh = createDemoDataset();
    saveDataset(true, fresh);
    const {prefs} = get();
    if (prefs.demoMode) {
      const nextPrefs = {...prefs, activeProfileId: fresh.profiles[0].profile.id};
      savePrefs(nextPrefs);
      set({
        prefs: nextPrefs,
        dataset: fresh,
        activeLabReportId: fresh.profiles[0].labReports[0]?.id ?? null,
      });
    }
    get().pushToast('Demo data has been reset to defaults.', 'success');
  },

  setTheme: (theme) => {
    const next = {...get().prefs, theme};
    savePrefs(next);
    set({prefs: next});
  },

  setTextScale: (textScale) => {
    const next = {...get().prefs, textScale};
    savePrefs(next);
    set({prefs: next});
  },

  setHighContrast: (highContrast) => {
    const next = {...get().prefs, highContrast};
    savePrefs(next);
    set({prefs: next});
  },

  setLanguage: (language) => {
    const next = {...get().prefs, language};
    savePrefs(next);
    const updatedDataset = updateActiveProfile(get().dataset, next.activeProfileId, (pd) => ({
      ...pd,
      profile: {...pd.profile, language},
    }));
    saveDataset(next.demoMode, updatedDataset);
    set({prefs: next, dataset: updatedDataset});
  },

  setRemindersEnabled: (remindersEnabled) => {
    const next = {...get().prefs, remindersEnabled};
    savePrefs(next);
    set({prefs: next});
  },

  setReminderTimes: (reminderTimes) => {
    const next = {...get().prefs, reminderTimes};
    savePrefs(next);
    set({prefs: next});
  },

  setAlarmSoundEnabled: (alarmSoundEnabled) => {
    const next = {...get().prefs, alarmSoundEnabled};
    savePrefs(next);
    set({prefs: next});
  },

  setEscalationMinutes: (escalationMinutes) => {
    const next = {...get().prefs, escalationMinutes};
    savePrefs(next);
    set({prefs: next});
  },

  setActiveProfile: (profileId) => {
    const {prefs, dataset} = get();
    const target = dataset.profiles.find((p) => p.profile.id === profileId);
    if (!target) return;
    const nextPrefs = {...prefs, activeProfileId: profileId, language: target.profile.language};
    savePrefs(nextPrefs);
    set({
      prefs: nextPrefs,
      activeLabReportId: target.labReports[0]?.id ?? null,
    });
    get().pushToast(`Now managing: ${target.profile.name}`, 'info');
  },

  addProfile: (profileInput) => {
    const {prefs, dataset} = get();
    const newId = makeUniqueId('prof');
    const newData: ProfileData = {
      profile: {id: newId, ...profileInput},
      medicines: [],
      doseLogs: {},
      labReports: [],
      doctorBriefs: [],
      manualNotes: [],
      medicineEvents: [],
      draftSymptomsNotes: '',
      draftReportText: '',
    };
    const nextDataset: ModeDataset = {profiles: [...dataset.profiles, newData]};
    const nextPrefs: AppPreferences = {...prefs, activeProfileId: newId, language: profileInput.language};
    saveDataset(prefs.demoMode, nextDataset);
    savePrefs(nextPrefs);
    set({dataset: nextDataset, prefs: nextPrefs, activeLabReportId: null});
    get().pushToast(`Added profile: ${profileInput.name}`, 'success');
  },

  updateProfile: (profileId, patch) => {
    const {prefs, dataset} = get();
    const nextDataset: ModeDataset = {
      profiles: dataset.profiles.map((pd) =>
        pd.profile.id === profileId ? {...pd, profile: {...pd.profile, ...patch}} : pd,
      ),
    };
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
    get().pushToast('Profile updated.', 'success');
  },

  addMedicine: (medInput) => {
    const {prefs, dataset} = get();
    const nowIso = new Date().toISOString();
    const todayKey = toLocalDateKey();
    const newMed: Medicine = {
      ...medInput,
      id: makeUniqueId('med'),
      status: 'active',
      createdAt: nowIso,
    };
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      medicines: [newMed, ...pd.medicines],
      medicineEvents: [
        {
          id: makeUniqueId('ev'),
          date: todayKey,
          timestamp: nowIso,
          medicineId: newMed.id,
          medicineName: `${newMed.name} ${newMed.dosage}`,
          type: 'started',
        },
        ...pd.medicineEvents,
      ],
    }));
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
    get().pushToast(`Added ${newMed.name} ${newMed.dosage}`, 'success');
  },

  updateMedicine: (id, patch) => {
    const {prefs, dataset} = get();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      medicines: pd.medicines.map((m) => (m.id === id ? {...m, ...patch} : m)),
    }));
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
    get().pushToast('Medicine updated.', 'success');
  },

  togglePauseMedicine: (id) => {
    const {prefs, dataset} = get();
    const nowIso = new Date().toISOString();
    const todayKey = toLocalDateKey();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => {
      const target = pd.medicines.find((m) => m.id === id);
      if (!target) return pd;
      const nextStatus = target.status === 'paused' ? 'active' : 'paused';
      return {
        ...pd,
        medicines: pd.medicines.map((m) =>
          m.id === id ? {...m, status: nextStatus, pausedAt: nextStatus === 'paused' ? nowIso : undefined} : m,
        ),
        medicineEvents: [
          {
            id: makeUniqueId('ev'),
            date: todayKey,
            timestamp: nowIso,
            medicineId: target.id,
            medicineName: `${target.name} ${target.dosage}`,
            type: nextStatus === 'paused' ? 'paused' : 'resumed',
          },
          ...pd.medicineEvents,
        ],
      };
    });
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
  },

  deleteMedicine: (id) => {
    const {prefs, dataset} = get();
    const nowIso = new Date().toISOString();
    const todayKey = toLocalDateKey();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => {
      const target = pd.medicines.find((m) => m.id === id);
      if (!target) return pd;
      // Keep medicine history marked as deleted for the timeline
      return {
        ...pd,
        medicines: pd.medicines.map((m) =>
          m.id === id ? {...m, status: 'deleted', deletedAt: nowIso} : m,
        ),
        medicineEvents: [
          {
            id: makeUniqueId('ev'),
            date: todayKey,
            timestamp: nowIso,
            medicineId: target.id,
            medicineName: `${target.name} ${target.dosage}`,
            type: 'deleted',
          },
          ...pd.medicineEvents,
        ],
      };
    });
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
    get().pushToast('Medicine removed. History kept on timeline.', 'info');
  },

  setDoseState: (med, timing, dateKey, state, reason, symptom) => {
    const {prefs, dataset} = get();
    const key = getDoseKey(med.id, timing, dateKey);
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => {
      const nextLogs: Record<string, DoseLog> = {...pd.doseLogs};
      if (state === 'pending') {
        delete nextLogs[key];
      } else {
        const prev = nextLogs[key];
        nextLogs[key] = {
          key,
          medicineId: med.id,
          medicineName: med.name,
          dosage: med.dosage,
          timing,
          date: dateKey,
          state,
          markedAt: new Date().toISOString(),
          reason: state === 'missed' ? reason : undefined,
          symptom: state === 'taken' ? (symptom ?? prev?.symptom) : undefined,
        };
      }
      return {...pd, doseLogs: nextLogs};
    });
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
  },

  setDoseSymptom: (doseKey, symptom) => {
    const {prefs, dataset} = get();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => {
      const existing = pd.doseLogs[doseKey];
      if (!existing) return pd;
      return {
        ...pd,
        doseLogs: {
          ...pd.doseLogs,
          [doseKey]: {...existing, symptom},
        },
      };
    });
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
  },

  saveLabReport: (report) => {
    const {prefs, dataset} = get();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      labReports: [report, ...pd.labReports.filter((r) => r.id !== report.id)],
    }));
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset, activeLabReportId: report.id});
  },

  updateLabReport: (id, patch) => {
    const {prefs, dataset} = get();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      labReports: pd.labReports.map((r) => (r.id === id ? {...r, ...patch} : r)),
    }));
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
  },

  deleteLabReport: (id) => {
    const {prefs, dataset, activeLabReportId} = get();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      labReports: pd.labReports.filter((r) => r.id !== id),
    }));
    saveDataset(prefs.demoMode, nextDataset);
    const activeProfile = nextDataset.profiles.find((p) => p.profile.id === prefs.activeProfileId);
    set({
      dataset: nextDataset,
      activeLabReportId:
        activeLabReportId === id ? activeProfile?.labReports[0]?.id ?? null : activeLabReportId,
    });
    get().pushToast('Lab report deleted.', 'info');
  },

  appendLabQa: (reportId, entry) => {
    const {prefs, dataset} = get();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      labReports: pd.labReports.map((r) =>
        r.id === reportId ? {...r, qaHistory: [...r.qaHistory, entry]} : r,
      ),
    }));
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
  },

  setDraftReportText: (text) => {
    const {prefs, dataset} = get();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      draftReportText: text,
    }));
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
  },

  setDraftSymptomsNotes: (text) => {
    const {prefs, dataset} = get();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      draftSymptomsNotes: text,
    }));
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
  },

  saveDoctorBriefRecord: (record) => {
    const {prefs, dataset} = get();
    const fullRecord: DoctorBriefRecord = {
      ...record,
      id: makeUniqueId('brief'),
      createdAt: new Date().toISOString(),
    };
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      doctorBriefs: [fullRecord, ...pd.doctorBriefs],
    }));
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
    get().pushToast('Doctor Visit Brief saved to timeline.', 'success');
  },

  addManualNote: (text) => {
    const {prefs, dataset} = get();
    const note: ManualNote = {
      id: makeUniqueId('note'),
      date: toLocalDateKey(),
      text: text.trim(),
      createdAt: new Date().toISOString(),
    };
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      manualNotes: [note, ...pd.manualNotes],
    }));
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
    get().pushToast('Note added to timeline.', 'success');
  },

  deleteManualNote: (id) => {
    const {prefs, dataset} = get();
    const nextDataset = updateActiveProfile(dataset, prefs.activeProfileId, (pd) => ({
      ...pd,
      manualNotes: pd.manualNotes.filter((n) => n.id !== id),
    }));
    saveDataset(prefs.demoMode, nextDataset);
    set({dataset: nextDataset});
  },

  importDataset: (incoming) => {
    const {prefs} = get();
    if (incoming.profiles.length === 0) return;
    saveDataset(prefs.demoMode, incoming);
    const nextPrefs = {
      ...prefs,
      activeProfileId: incoming.profiles[0].profile.id,
      language: incoming.profiles[0].profile.language,
    };
    savePrefs(nextPrefs);
    set({
      dataset: incoming,
      prefs: nextPrefs,
      activeLabReportId: incoming.profiles[0].labReports[0]?.id ?? null,
    });
    get().pushToast('Backup imported successfully.', 'success');
  },

  deleteAllCurrentModeData: () => {
    const {prefs} = get();
    clearDataset(prefs.demoMode);
    const fresh = prefs.demoMode ? createDemoDataset() : createEmptyRealDataset();
    saveDataset(prefs.demoMode, fresh);
    const nextPrefs = {...prefs, activeProfileId: fresh.profiles[0].profile.id};
    savePrefs(nextPrefs);
    set({
      dataset: fresh,
      prefs: nextPrefs,
      activeLabReportId: fresh.profiles[0].labReports[0]?.id ?? null,
    });
    get().pushToast(
      prefs.demoMode ? 'Demo data reset.' : 'All personal data deleted from this browser.',
      'info',
    );
  },
}));

export function useActiveProfileData(): ProfileData {
  const dataset = useAppStore((s) => s.dataset);
  const activeProfileId = useAppStore((s) => s.prefs.activeProfileId);
  return (
    dataset.profiles.find((p) => p.profile.id === activeProfileId) ??
    dataset.profiles[0]
  );
}
