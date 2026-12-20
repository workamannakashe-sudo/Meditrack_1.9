import {useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {
  Bell,
  CalendarPlus,
  Download,
  LogOut,
  Moon,
  RotateCcw,
  Share2,
  ShieldCheck,
  Smartphone,
  Sun,
  Trash2,
  Upload,
  UserPlus,
  Volume2,
} from 'lucide-react';
import {Modal} from '../components/Modal';
import {PWAInstallButton} from '../components/PWAInstallButton';
import {buildScheduleIcs, downloadIcsFile} from '../lib/ics';
import {I18N} from '../lib/i18n';
import {
  getNotificationPermission,
  requestNotificationPermission,
} from '../lib/notifications';
import {createExportJson, parseImportJson} from '../lib/storage';
import {useActiveProfileData, useAppStore} from '../store/useAppStore';
import type {Language, Sex, TextScale} from '../types';

export function SettingsPage() {
  const prefs = useAppStore((s) => s.prefs);
  const dataset = useAppStore((s) => s.dataset);
  const aiConfigured = useAppStore((s) => s.aiConfigured);
  const setTheme = useAppStore((s) => s.setTheme);
  const setTextScale = useAppStore((s) => s.setTextScale);
  const setHighContrast = useAppStore((s) => s.setHighContrast);
  const setLanguage = useAppStore((s) => s.setLanguage);
  const setDemoMode = useAppStore((s) => s.setDemoMode);
  const reopenOnboarding = useAppStore((s) => s.reopenOnboarding);
  const signOutAccount = useAppStore((s) => s.signOutAccount);
  const setShareModalOpen = useAppStore((s) => s.setShareModalOpen);
  const resetDemoData = useAppStore((s) => s.resetDemoData);
  const setRemindersEnabled = useAppStore((s) => s.setRemindersEnabled);
  const setReminderTimes = useAppStore((s) => s.setReminderTimes);
  const setEscalationMinutes = useAppStore((s) => s.setEscalationMinutes);
  const openAlarm = useAppStore((s) => s.openAlarm);
  const setActiveProfile = useAppStore((s) => s.setActiveProfile);
  const addProfile = useAppStore((s) => s.addProfile);
  const updateProfile = useAppStore((s) => s.updateProfile);
  const importDataset = useAppStore((s) => s.importDataset);
  const deleteAllCurrentModeData = useAppStore((s) => s.deleteAllCurrentModeData);
  const pushToast = useAppStore((s) => s.pushToast);
  const pd = useActiveProfileData();
  const t = I18N[prefs.language];

  const [newProfileOpen, setNewProfileOpen] = useState(false);
  const [newName, setNewName] = useState('');
  const [newAge, setNewAge] = useState('45');
  const [newSex, setNewSex] = useState<Sex>('male');
  const [newRelation, setNewRelation] = useState('Parent');
  const [newPhone, setNewPhone] = useState('');
  const [deleteConfirmOpen, setDeleteConfirmOpen] = useState(false);
  const [signOutOpen, setSignOutOpen] = useState(false);
  const [notifPerm, setNotifPerm] = useState(getNotificationPermission());
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleExport = () => {
    const json = createExportJson(dataset);
    const blob = new Blob([json], {type: 'application/json'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `meditrack-backup-${prefs.demoMode ? 'demo' : 'personal'}.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Exported JSON backup.', 'success');
  };

  const handleImport = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const imported = parseImportJson(String(reader.result ?? ''));
        importDataset(imported);
      } catch {
        pushToast('Invalid backup file. Choose a valid MediTrack JSON export.', 'error');
      }
    };
    reader.readAsText(file);
  };

  const handleAddProfile = (e: FormEvent) => {
    e.preventDefault();
    if (newName.trim().length < 2) {
      pushToast('Enter a name (at least 2 characters).', 'error');
      return;
    }
    addProfile({
      name: newName.trim(),
      age: Math.max(1, Math.min(120, Number(newAge) || 40)),
      sex: newSex,
      language: prefs.language,
      relation: newRelation.trim() || 'Family',
      phone: newPhone.trim() || undefined,
    });
    setNewName('');
    setNewPhone('');
    setNewProfileOpen(false);
  };

  const handleRequestNotifications = async () => {
    const result = await requestNotificationPermission();
    setNotifPerm(result);
    if (result === 'granted') {
      setRemindersEnabled(true);
      pushToast('Browser notifications enabled while this tab is open.', 'success');
    } else if (result === 'denied') {
      pushToast(
        'Notifications were blocked by your browser. Allow them in site settings to receive reminders.',
        'warning',
      );
    } else {
      pushToast('Browser notifications are not supported on this device.', 'warning');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-bold tracking-tight text-[var(--mt-fg)]">
          {t.settings.title}
        </h1>
      </div>

      {/* Install App & Android APK */}
      <section id="install-app" className="mt-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-1">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--mt-fg)]">
              <Smartphone className="h-5 w-5 text-[#0F8B8D]" aria-hidden="true" />
              <span>{t.settings.installTitle}</span>
            </h2>
            <p className="text-sm text-[var(--mt-fg-muted)]">{t.settings.installDesc}</p>
            <p className="text-xs font-medium text-[var(--mt-fg-muted)]">
              MediTrack-Lite-v2.0.apk · v2.0 · 4.3 MB · Android
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <a
              href="/downloads/MediTrack-Lite-v2.0.apk"
              download="MediTrack-Lite-v2.0.apk"
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F8B8D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B6E70]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t.settings.downloadApk}</span>
            </a>
            <PWAInstallButton />
          </div>
        </div>
        <p className="text-xs text-[var(--mt-fg-muted)]">{t.settings.installAndroidTip}</p>
      </section>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Profiles & Caregiver switcher */}
        <section className="mt-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-semibold text-[var(--mt-fg)]">
              {t.settings.profileSection}
            </h2>
            <button
              type="button"
              onClick={() => setNewProfileOpen(true)}
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] px-3 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              <UserPlus className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{t.settings.addProfile}</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {dataset.profiles.map((p) => (
              <button
                key={p.profile.id}
                type="button"
                onClick={() => setActiveProfile(p.profile.id)}
                className={`min-h-[40px] rounded-xl border px-3.5 text-sm font-medium ${
                  p.profile.id === prefs.activeProfileId
                    ? 'border-[#0F8B8D] bg-[#0F8B8D] text-white'
                    : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
                }`}
              >
                {p.profile.name} ({p.profile.relation})
              </button>
            ))}
          </div>

          <div className="grid grid-cols-1 gap-3 border-t border-[var(--mt-border)] pt-4 sm:grid-cols-3">
            <label className="text-xs font-medium text-[var(--mt-fg-muted)] sm:col-span-2">
              {t.settings.name}
              <input
                type="text"
                value={pd.profile.name}
                onChange={(e) => updateProfile(pd.profile.id, {name: e.target.value})}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm text-[var(--mt-fg)]"
              />
            </label>
            <label className="text-xs font-medium text-[var(--mt-fg-muted)]">
              {t.settings.age}
              <input
                type="number"
                min={1}
                max={120}
                value={pd.profile.age}
                onChange={(e) => updateProfile(pd.profile.id, {age: Number(e.target.value) || 40})}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm tabular-nums text-[var(--mt-fg)]"
              />
            </label>
            <label className="text-xs font-medium text-[var(--mt-fg-muted)]">
              {t.settings.sex}
              <select
                value={pd.profile.sex}
                onChange={(e) => updateProfile(pd.profile.id, {sex: e.target.value as Sex})}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm text-[var(--mt-fg)]"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </label>
            <label className="text-xs font-medium text-[var(--mt-fg-muted)] sm:col-span-2">
              {t.settings.relation}
              <input
                type="text"
                value={pd.profile.relation}
                onChange={(e) => updateProfile(pd.profile.id, {relation: e.target.value})}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm text-[var(--mt-fg)]"
              />
            </label>
            <label className="text-xs font-medium text-[var(--mt-fg-muted)] sm:col-span-3">
              Mobile number
              <input
                type="tel"
                value={pd.profile.phone ?? ''}
                placeholder="e.g. +91 98765 43210"
                onChange={(e) => updateProfile(pd.profile.id, {phone: e.target.value})}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm tabular-nums text-[var(--mt-fg)]"
              />
            </label>
            <label className="text-xs font-medium text-[var(--mt-fg-muted)] sm:col-span-2">
              Caregiver name
              <input
                type="text"
                value={pd.profile.caregiverName ?? ''}
                placeholder="e.g. Sneha (daughter)"
                onChange={(e) => updateProfile(pd.profile.id, {caregiverName: e.target.value})}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm text-[var(--mt-fg)]"
              />
            </label>
            <label className="text-xs font-medium text-[var(--mt-fg-muted)]">
              WhatsApp number
              <input
                type="tel"
                value={pd.profile.caregiverPhone ?? ''}
                placeholder="+91 90000 00000"
                onChange={(e) => updateProfile(pd.profile.id, {caregiverPhone: e.target.value})}
                className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm tabular-nums text-[var(--mt-fg)]"
              />
            </label>
          </div>
        </section>

        {/* Appearance, Language & Accessibility */}
        <section className="mt-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-[var(--mt-fg)]">
            {t.settings.appearance}
          </h2>

          <div>
            <p className="text-xs font-medium text-[var(--mt-fg-muted)]">{t.settings.language}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {([
                {id: 'en', label: 'English'},
                {id: 'hi', label: 'हिन्दी (Hindi)'},
                {id: 'mr', label: 'मराठी (Marathi)'},
              ] as Array<{id: Language; label: string}>).map((l) => (
                <button
                  key={l.id}
                  type="button"
                  onClick={() => setLanguage(l.id)}
                  aria-pressed={prefs.language === l.id}
                  className={`min-h-[42px] rounded-xl border px-3.5 text-sm font-medium ${
                    prefs.language === l.id
                      ? 'border-[#0F8B8D] bg-[#0F8B8D] text-white'
                      : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
                  }`}
                >
                  {l.label}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setTheme('light')}
              aria-pressed={prefs.theme === 'light'}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-4 text-sm font-medium ${
                prefs.theme === 'light'
                  ? 'border-[#0F8B8D] bg-[#E5F3F3] text-[#0B6E70]'
                  : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
              }`}
            >
              <Sun className="h-4 w-4" aria-hidden="true" />
              <span>{t.settings.light}</span>
            </button>
            <button
              type="button"
              onClick={() => setTheme('dark')}
              aria-pressed={prefs.theme === 'dark'}
              className={`inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border px-4 text-sm font-medium ${
                prefs.theme === 'dark'
                  ? 'border-[#22B0B2] bg-[#102F35] text-[#7CE4E5]'
                  : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
              }`}
            >
              <Moon className="h-4 w-4" aria-hidden="true" />
              <span>{t.settings.dark}</span>
            </button>
          </div>

          <div>
            <p className="text-xs font-medium text-[var(--mt-fg-muted)]">{t.settings.textSize}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {([100, 125, 150] as TextScale[]).map((scale) => (
                <button
                  key={scale}
                  type="button"
                  onClick={() => setTextScale(scale)}
                  aria-pressed={prefs.textScale === scale}
                  className={`min-h-[42px] rounded-xl border px-4 text-sm font-semibold tabular-nums ${
                    prefs.textScale === scale
                      ? 'border-[#0F8B8D] bg-[#0F8B8D] text-white'
                      : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
                  }`}
                >
                  {scale}%
                </button>
              ))}
            </div>
          </div>

          <label className="flex cursor-pointer items-center justify-between gap-3 pt-1">
            <span className="text-sm font-medium text-[var(--mt-fg)]">
              {t.settings.highContrast}
            </span>
            <input
              type="checkbox"
              checked={prefs.highContrast}
              onChange={(e) => setHighContrast(e.target.checked)}
              className="h-5 w-5 accent-[#0F8B8D]"
            />
          </label>
        </section>

        {/* Dose Reminders */}
        <section className="mt-card rounded-2xl p-5 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="flex items-center gap-2 text-base font-semibold text-[var(--mt-fg)]">
              <Bell className="h-4 w-4 text-[#0F8B8D]" aria-hidden="true" />
              <span>{t.settings.reminders}</span>
            </h2>
            <input
              type="checkbox"
              aria-label={t.settings.enableReminders}
              checked={prefs.remindersEnabled}
              onChange={(e) => setRemindersEnabled(e.target.checked)}
              className="h-5 w-5 accent-[#0F8B8D]"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            {(['morning', 'afternoon', 'night'] as const).map((slot) => (
              <label key={slot} className="text-xs font-medium text-[var(--mt-fg-muted)]">
                {t.common[slot]}
                <input
                  type="time"
                  value={prefs.reminderTimes[slot]}
                  onChange={(e) =>
                    setReminderTimes({...prefs.reminderTimes, [slot]: e.target.value})
                  }
                  className="mt-1 min-h-[42px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-2 text-sm tabular-nums text-[var(--mt-fg)]"
                />
              </label>
            ))}
          </div>

          <label className="flex items-center justify-between gap-3 text-xs font-medium text-[var(--mt-fg-muted)]">
            <span>Caregiver WhatsApp alert after (minutes overdue)</span>
            <input
              type="number"
              min={15}
              max={240}
              value={prefs.escalationMinutes ?? 60}
              onChange={(e) =>
                setEscalationMinutes(Math.max(15, Math.min(240, Number(e.target.value) || 60)))
              }
              className="min-h-[38px] w-20 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-2 text-center text-sm tabular-nums text-[var(--mt-fg)]"
            />
          </label>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => openAlarm('night', true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#04686C] px-3.5 text-xs font-bold text-white hover:bg-[#034F52]"
            >
              <Volume2 className="h-4 w-4" aria-hidden="true" />
              <span>Test alarm now</span>
            </button>

            <button
              type="button"
              onClick={() => {
                const ics = buildScheduleIcs(pd.medicines, prefs.reminderTimes, pd.profile.name);
                downloadIcsFile(`meditrack-schedule-${pd.profile.id}.ics`, ics);
                pushToast('Exported calendar reminders (.ics).', 'success');
              }}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              <CalendarPlus className="h-4 w-4" aria-hidden="true" />
              <span>Export .ics calendar</span>
            </button>

            <button
              type="button"
              onClick={() => void handleRequestNotifications()}
              className="min-h-[42px] rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              {t.settings.requestPermission}
            </button>
            <span className="text-xs text-[var(--mt-fg-muted)]">({notifPerm})</span>
          </div>
          <p className="text-xs text-[var(--mt-fg-muted)]">
            Note: web reminders fire while this app or tab is running. Install the PWA and export the .ics calendar file as a backup.
          </p>
        </section>

        {/* Demo Mode & AI connection status */}
        <section className="mt-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-[var(--mt-fg)]">{t.settings.demoSection}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setDemoMode(!prefs.demoMode)}
              className="min-h-[42px] rounded-xl bg-[#0F8B8D] px-4 text-sm font-semibold text-white hover:bg-[#0B6E70]"
            >
              {prefs.demoMode ? 'Switch to Real Mode' : 'Switch to Demo Mode'}
            </button>
            <button
              type="button"
              onClick={resetDemoData}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-4 text-sm font-medium text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span>{t.settings.resetDemo}</span>
            </button>
            <button
              type="button"
              onClick={reopenOnboarding}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-4 text-sm font-medium text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              <span>Welcome, Name &amp; Age Setup</span>
            </button>
          </div>

          <div className="border-t border-[var(--mt-border)] pt-3">
            <h3 className="text-sm font-semibold text-[var(--mt-fg)]">{t.settings.aiStatusTitle}</h3>
            <p className="mt-1 text-xs leading-relaxed text-[var(--mt-fg-muted)]">
              {aiConfigured
                ? prefs.demoMode
                  ? 'Server AI scanning is active (even in Demo Mode). Cached summaries are used for Demo text reports.'
                  : 'Server-side Gemini proxy is active. Offline rule-based analysis always runs first.'
                : prefs.demoMode
                  ? 'Demo Mode uses sample scans & cached responses offline. Add GEMINI_API_KEY in server environment secrets to enable live photo scanning.'
                  : 'Running offline with the deterministic rules engine. Add GEMINI_API_KEY in server environment secrets to enable live camera scanning and AI explanations.'}
            </p>
          </div>
        </section>

        {/* Data Ownership */}
        <section className="mt-card rounded-2xl p-5 space-y-4">
          <h2 className="text-base font-semibold text-[var(--mt-fg)]">
            {t.settings.dataOwnership}
          </h2>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setShareModalOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#04686C] px-4 text-xs font-bold text-white hover:bg-[#034F52]"
            >
              <Share2 className="h-4 w-4" aria-hidden="true" />
              <span>Share Past Data Report</span>
            </button>

            <button
              type="button"
              onClick={handleExport}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-4 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>{t.settings.exportJson}</span>
            </button>

            <input
              ref={importInputRef}
              type="file"
              accept="application/json,.json"
              onChange={handleImport}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => importInputRef.current?.click()}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-4 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              <Upload className="h-4 w-4" aria-hidden="true" />
              <span>{t.settings.importJson}</span>
            </button>

            <button
              type="button"
              onClick={() => setSignOutOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-4 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              <span>Sign Out / Change Account</span>
            </button>

            <button
              type="button"
              onClick={() => setDeleteConfirmOpen(true)}
              className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl border border-red-300 px-4 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-800 dark:text-red-300"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              <span>{t.settings.deleteAll}</span>
            </button>
          </div>
        </section>

        {/* Privacy Card */}
        <section className="mt-card rounded-2xl p-5 space-y-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-[#0F8B8D]" aria-hidden="true" />
            <h2 className="text-base font-semibold text-[var(--mt-fg)]">
              {t.settings.privacyTitle}
            </h2>
          </div>
          <p className="text-sm leading-relaxed text-[var(--mt-fg-muted)]">
            {t.settings.privacyText}
          </p>
        </section>
      </div>

      {/* Add Family Profile Modal */}
      <Modal
        open={newProfileOpen}
        onClose={() => setNewProfileOpen(false)}
        title={t.settings.addProfile}
        maxWidthClass="max-w-md"
      >
        <form onSubmit={handleAddProfile} className="space-y-4">
          <label className="block text-sm font-medium text-[var(--mt-fg)]">
            {t.settings.name}
            <input
              type="text"
              required
              value={newName}
              onChange={(e) => setNewName(e.target.value)}
              placeholder="e.g. Meera Deshmukh"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm"
            />
          </label>
          <div className="grid grid-cols-2 gap-3">
            <label className="block text-sm font-medium text-[var(--mt-fg)]">
              {t.settings.age}
              <input
                type="number"
                min={1}
                max={120}
                value={newAge}
                onChange={(e) => setNewAge(e.target.value)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm tabular-nums"
              />
            </label>
            <label className="block text-sm font-medium text-[var(--mt-fg)]">
              {t.settings.sex}
              <select
                value={newSex}
                onChange={(e) => setNewSex(e.target.value as Sex)}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm"
              >
                <option value="male">Male</option>
                <option value="female">Female</option>
                <option value="other">Other</option>
              </select>
            </label>
          </div>
          <label className="block text-sm font-medium text-[var(--mt-fg)]">
            {t.settings.relation}
            <input
              type="text"
              value={newRelation}
              onChange={(e) => setNewRelation(e.target.value)}
              placeholder="Mother, Father, Spouse…"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm"
            />
          </label>
          <label className="block text-sm font-medium text-[var(--mt-fg)]">
            Mobile number (optional)
            <input
              type="tel"
              value={newPhone}
              onChange={(e) => setNewPhone(e.target.value)}
              placeholder="e.g. +91 98765 43210"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm tabular-nums"
            />
          </label>
          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setNewProfileOpen(false)}
              className="min-h-[44px] rounded-xl border border-[var(--mt-border)] px-4 text-sm font-medium"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#0F8B8D] px-5 text-sm font-semibold text-white"
            >
              {t.common.add}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete all confirmation modal */}
      <Modal
        open={deleteConfirmOpen}
        onClose={() => setDeleteConfirmOpen(false)}
        title={t.settings.deleteAll}
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-[var(--mt-fg-muted)] leading-relaxed">
          This permanently clears the current {prefs.demoMode ? 'Demo Mode' : 'Real Mode'} dataset
          from this browser. Export a JSON backup first if you want to keep a copy.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeleteConfirmOpen(false)}
            className="min-h-[44px] rounded-xl border border-[var(--mt-border)] px-4 text-sm font-medium"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              deleteAllCurrentModeData();
              setDeleteConfirmOpen(false);
            }}
            className="min-h-[44px] rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700"
          >
            {t.common.confirm}
          </button>
        </div>
      </Modal>

      {/* Sign Out / Change Account modal */}
      <Modal
        open={signOutOpen}
        onClose={() => setSignOutOpen(false)}
        title="Sign Out / Change Account"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-[var(--mt-fg-muted)] leading-relaxed">
          You can return to the first-time setup screen while keeping your local health records safe on this device, or erase the current {prefs.demoMode ? 'Demo Mode' : 'Live Mode'} records and start fresh.
        </p>
        <div className="mt-5 flex flex-col gap-2">
          <button
            type="button"
            onClick={() => {
              setSignOutOpen(false);
              signOutAccount(false);
            }}
            className="min-h-[44px] w-full rounded-xl bg-[#04686C] px-4 text-sm font-bold text-white hover:bg-[#034F52]"
          >
            Sign Out &amp; Keep My Records
          </button>
          <button
            type="button"
            onClick={() => {
              setSignOutOpen(false);
              signOutAccount(true);
            }}
            className="min-h-[44px] w-full rounded-xl border border-red-300 bg-red-50 px-4 text-sm font-semibold text-red-700 hover:bg-red-100 dark:border-red-800 dark:bg-red-950/50 dark:text-red-300"
          >
            Sign Out &amp; Erase Local Records
          </button>
          <button
            type="button"
            onClick={() => setSignOutOpen(false)}
            className="min-h-[40px] w-full rounded-xl border border-[var(--mt-border)] px-4 text-xs font-semibold text-[var(--mt-fg)]"
          >
            {t.common.cancel}
          </button>
        </div>
      </Modal>
    </div>
  );
}
