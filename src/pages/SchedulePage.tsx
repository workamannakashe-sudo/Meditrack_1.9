import {useState, type FormEvent} from 'react';
import {
  BellRing,
  Calendar,
  Camera,
  Copy,
  Edit3,
  Pause,
  Pill,
  Play,
  Plus,
  Trash2,
  Utensils,
} from 'lucide-react';
import {z} from 'zod';
import {CameraCaptureModal} from '../components/CameraCaptureModal';
import {EmptyState} from '../components/EmptyState';
import {Modal} from '../components/Modal';
import {
  getMedicineDaysLeft,
  getMedicineEndDate,
  getRefillDaysLeft,
  isLowStock,
  isMedicineCompleted,
  TIMING_ORDER,
  toLocalDateKey,
} from '../lib/doses';
import {AUTOCOMPLETE_MEDICINES} from '../lib/glossary';
import {getMealLabel, getTimingLabel, I18N} from '../lib/i18n';
import {getDemoPrescriptionDraft, scanPrescriptionWithGemini} from '../lib/llm';
import {useActiveProfileData, useAppStore} from '../store/useAppStore';
import type {MealRelation, Medicine, PrescriptionDraftItem, Timing} from '../types';

const MedicineFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter 2–60 characters').max(60, 'Enter 2–60 characters'),
  dosage: z.string().trim().min(1, 'Dosage is required'),
  timings: z.array(z.enum(['morning', 'afternoon', 'night'])).min(1, 'Select at least one timing'),
  mealRelation: z.enum(['before', 'after', 'with']),
  durationDays: z.number().int().min(1, 'Must be 1–3650 days').max(3650, 'Must be 1–3650 days'),
  startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Choose a valid start date'),
  pillsInStock: z.number().int().min(0).optional(),
  notes: z.string().max(240).optional(),
});

interface FormState {
  name: string;
  dosage: string;
  timings: Timing[];
  mealRelation: MealRelation;
  durationDays: string;
  startDate: string;
  pillsInStock: string;
  notes: string;
}

const emptyForm = (): FormState => ({
  name: '',
  dosage: '',
  timings: ['morning'],
  mealRelation: 'after',
  durationDays: '30',
  startDate: toLocalDateKey(),
  pillsInStock: '',
  notes: '',
});

export function SchedulePage() {
  const prefs = useAppStore((s) => s.prefs);
  const aiConfigured = useAppStore((s) => s.aiConfigured);
  const addMedicine = useAppStore((s) => s.addMedicine);
  const updateMedicine = useAppStore((s) => s.updateMedicine);
  const togglePauseMedicine = useAppStore((s) => s.togglePauseMedicine);
  const deleteMedicine = useAppStore((s) => s.deleteMedicine);
  const openAlarm = useAppStore((s) => s.openAlarm);
  const pushToast = useAppStore((s) => s.pushToast);
  const pd = useActiveProfileData();
  const t = I18N[prefs.language];

  const [formOpen, setFormOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [form, setForm] = useState<FormState>(emptyForm());
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [deleteConfirm, setDeleteConfirm] = useState<Medicine | null>(null);

  const [cameraOpen, setCameraOpen] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [rxDraft, setRxDraft] = useState<PrescriptionDraftItem[] | null>(null);
  const [rxPrescriptionDate, setRxPrescriptionDate] = useState(toLocalDateKey());

  const visibleMedicines = pd.medicines.filter((m) => m.status !== 'deleted');
  const todayKey = toLocalDateKey();

  const openAdd = () => {
    setEditingId(null);
    setForm(emptyForm());
    setErrors({});
    setFormOpen(true);
  };

  const openEdit = (med: Medicine) => {
    setEditingId(med.id);
    setForm({
      name: med.name,
      dosage: med.dosage,
      timings: [...med.timings],
      mealRelation: med.mealRelation,
      durationDays: String(med.durationDays),
      startDate: med.startDate,
      pillsInStock: med.pillsInStock !== undefined ? String(med.pillsInStock) : '',
      notes: med.notes ?? '',
    });
    setErrors({});
    setFormOpen(true);
  };

  const toggleTiming = (timing: Timing) => {
    setForm((prev) => ({
      ...prev,
      timings: prev.timings.includes(timing)
        ? prev.timings.filter((item) => item !== timing)
        : [...prev.timings, timing],
    }));
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const parsedStock = form.pillsInStock.trim() === '' ? undefined : Number(form.pillsInStock);
    const result = MedicineFormSchema.safeParse({
      name: form.name,
      dosage: form.dosage,
      timings: form.timings,
      mealRelation: form.mealRelation,
      durationDays: Number(form.durationDays),
      startDate: form.startDate,
      pillsInStock: parsedStock,
      notes: form.notes.trim() || undefined,
    });

    if (!result.success) {
      const fieldErrors: Record<string, string> = {};
      for (const issue of result.error.issues) {
        const key = String(issue.path[0] ?? 'form');
        fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    if (editingId) {
      updateMedicine(editingId, result.data);
    } else {
      addMedicine(result.data);
    }
    setFormOpen(false);
    setEditingId(null);
    setErrors({});
  };

  const handleDemoPrescriptionScan = async () => {
    setScanning(true);
    try {
      const result = await getDemoPrescriptionDraft();
      setRxPrescriptionDate(result.prescriptionDate ?? todayKey);
      setRxDraft(result.medicines);
      pushToast('Demo prescription scanned! Check the prescription date before saving.', 'info');
    } finally {
      setScanning(false);
    }
  };

  const handleScanPrescriptionFile = async (file: File) => {
    if (prefs.demoMode) {
      await handleDemoPrescriptionScan();
      return;
    }

    if (!aiConfigured) {
      pushToast(
        'Prescription image reading requires AI to be configured on the server. Add medicines manually below.',
        'warning',
      );
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      pushToast('Please capture or upload a PNG, JPG, or WebP prescription photo.', 'error');
      return;
    }
    if (file.size > 10 * 1024 * 1024) {
      pushToast('Image file must be under 10 MB.', 'error');
      return;
    }

    setScanning(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result));
        reader.onerror = () => reject(new Error('Could not read file'));
        reader.readAsDataURL(file);
      });
      const base64 = dataUrl.split(',')[1] ?? '';
      const result = await scanPrescriptionWithGemini(base64, file.type);
      if (result.medicines.length === 0) {
        pushToast('No clear medicines found in that image. Try a clearer photo.', 'warning');
      } else {
        setRxPrescriptionDate(result.prescriptionDate ?? todayKey);
        setRxDraft(result.medicines);
        pushToast('Prescription scanned — review date and details before saving.', 'success');
      }
    } catch {
      pushToast('Prescription scan unavailable right now. Please add medicines manually.', 'warning');
    } finally {
      setScanning(false);
    }
  };

  const handleConfirmDraft = () => {
    if (!rxDraft) return;
    const validStartDate = /^\d{4}-\d{2}-\d{2}$/.test(rxPrescriptionDate)
      ? rxPrescriptionDate
      : todayKey;
    const selected = rxDraft.filter((item) => item.selected && item.name.trim().length >= 2);
    for (const item of selected) {
      addMedicine({
        name: item.name.trim(),
        dosage: item.dosage.trim() || '1 tablet',
        timings: item.timings.length > 0 ? item.timings : ['morning'],
        mealRelation: item.mealRelation,
        durationDays: Math.max(1, item.durationDays),
        startDate: validStartDate,
      });
    }
    if (selected.length > 0) {
      pushToast(
        `Added ${selected.length} medicine${selected.length === 1 ? '' : 's'} starting from Rx date ${validStartDate}.`,
        'success',
      );
    }
    setRxDraft(null);
  };

  const handleCopyRefill = async (med: Medicine) => {
    const days = getRefillDaysLeft(med) ?? 0;
    const msg = `Hi, I need to refill ${med.name} ${med.dosage} (about ${days} days remaining).`;
    try {
      await navigator.clipboard.writeText(msg);
      pushToast(t.common.copied, 'success');
    } catch {
      pushToast(msg, 'info');
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-[var(--mt-fg)]">
            {t.schedule.title}
          </h1>
          <p className="text-xs text-[var(--mt-fg-muted)] mt-0.5">
            Reminders run automatically from each medicine’s prescription date.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => openAlarm('night', true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3.5 text-sm font-semibold text-[var(--mt-fg)] transition-colors hover:border-[#0F8B8D]"
          >
            <BellRing className="h-4 w-4 shrink-0 text-[#0F8B8D]" aria-hidden="true" />
            <span>Test Alarm</span>
          </button>

          <button
            type="button"
            disabled={scanning}
            onClick={() => setCameraOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[#0F8B8D] bg-[#E5F3F3]/70 dark:bg-[#102F35]/70 px-4 text-sm font-semibold text-[#04686C] dark:text-[#7CE4E5] transition-colors hover:bg-[#D4EDED] disabled:opacity-60"
          >
            <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{scanning ? t.common.loading : 'Scan with Camera'}</span>
          </button>

          <button
            type="button"
            onClick={openAdd}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#0F8B8D] px-4 text-sm font-semibold text-white transition-colors hover:bg-[#0B6E70]"
          >
            <Plus className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{t.schedule.addMedicine}</span>
          </button>
        </div>
      </div>

      {visibleMedicines.length === 0 ? (
        <EmptyState
          icon={Pill}
          title={t.schedule.emptyTitle}
          description={t.schedule.emptyDesc}
          actionLabel={t.schedule.addMedicine}
          onAction={openAdd}
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {visibleMedicines.map((med) => {
            const completed = isMedicineCompleted(med, todayKey);
            const daysLeft = getMedicineDaysLeft(med, todayKey);
            const endDate = getMedicineEndDate(med);
            const lowStock = isLowStock(med);
            const refillDays = getRefillDaysLeft(med);
            const startsFuture = med.startDate > todayKey;

            return (
              <article key={med.id} className="mt-card flex flex-col justify-between rounded-2xl p-5">
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <h2 className="truncate text-lg font-semibold text-[var(--mt-fg)]">
                        {med.name}
                      </h2>
                      <p className="text-sm font-medium tabular-nums text-[var(--mt-fg-muted)]">
                        {med.dosage}
                      </p>
                    </div>
                    <div className="flex flex-wrap justify-end gap-1.5 shrink-0">
                      {completed && (
                        <span className="rounded-lg border border-emerald-300 bg-emerald-50 px-2 py-0.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-200">
                          {t.schedule.completed}
                        </span>
                      )}
                      {med.status === 'paused' && (
                        <span className="rounded-lg border border-slate-300 bg-slate-100 px-2 py-0.5 text-xs font-semibold text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200">
                          {t.schedule.paused}
                        </span>
                      )}
                      {lowStock && (
                        <span className="rounded-lg border border-amber-300 bg-amber-50 px-2 py-0.5 text-xs font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-200">
                          {t.schedule.lowStock}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[var(--mt-fg)]">
                    <span>{med.timings.map((tm) => getTimingLabel(tm, prefs.language)).join(', ')}</span>
                    <span aria-hidden="true" className="text-[var(--mt-fg-muted)]">·</span>
                    <span className="inline-flex items-center gap-1 text-[var(--mt-fg-muted)]">
                      <Utensils className="h-3.5 w-3.5" aria-hidden="true" />
                      {getMealLabel(med.mealRelation, prefs.language)}
                    </span>
                  </div>

                  <div className="mt-2 flex flex-wrap items-center gap-2 text-xs tabular-nums text-[var(--mt-fg-muted)]">
                    <span className="inline-flex items-center gap-1 rounded-md border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-2 py-0.5 font-semibold text-[var(--mt-fg)]">
                      <Calendar className="h-3 w-3 text-[#0F8B8D]" aria-hidden="true" />
                      Rx Date: {med.startDate}
                    </span>
                    <span>
                      → {endDate} ·{' '}
                      {startsFuture
                        ? `Starts ${med.startDate}`
                        : completed
                          ? t.schedule.completed
                          : `${daysLeft} ${t.common.daysLeft}`}
                    </span>
                  </div>

                  {refillDays !== null && (
                    <div className="mt-2 flex items-center justify-between gap-2 text-xs text-[var(--mt-fg-muted)] tabular-nums">
                      <span>
                        Stock: {med.pillsInStock} pills ({refillDays} {t.common.daysLeft})
                      </span>
                      {lowStock && (
                        <button
                          type="button"
                          onClick={() => handleCopyRefill(med)}
                          className="inline-flex items-center gap-1 font-semibold text-[#0F8B8D] hover:underline"
                        >
                          <Copy className="h-3 w-3" aria-hidden="true" />
                          <span>{t.today.copyRefill}</span>
                        </button>
                      )}
                    </div>
                  )}

                  {med.notes && (
                    <p className="mt-2 text-xs text-[var(--mt-fg-muted)] leading-relaxed">
                      {med.notes}
                    </p>
                  )}
                </div>

                <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-[var(--mt-border)] pt-3">
                  <button
                    type="button"
                    onClick={() => togglePauseMedicine(med.id)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] px-3 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
                  >
                    {med.status === 'paused' ? (
                      <>
                        <Play className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.schedule.resume}</span>
                      </>
                    ) : (
                      <>
                        <Pause className="h-3.5 w-3.5" aria-hidden="true" />
                        <span>{t.schedule.pause}</span>
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => openEdit(med)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] px-3 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
                  >
                    <Edit3 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.common.edit}</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setDeleteConfirm(med)}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-red-200 px-3 text-xs font-semibold text-red-700 hover:bg-red-50 dark:border-red-900 dark:text-red-300 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>{t.common.delete}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Add / Edit Modal */}
      <Modal
        open={formOpen}
        onClose={() => setFormOpen(false)}
        title={editingId ? t.schedule.editMedicine : t.schedule.addMedicine}
      >
        <form onSubmit={handleSubmit} className="space-y-4" noValidate>
          <div>
            <label htmlFor="med-name" className="block text-sm font-medium text-[var(--mt-fg)]">
              {t.schedule.medicineName}
            </label>
            <input
              id="med-name"
              list="mt-medicine-suggestions"
              type="text"
              value={form.name}
              onChange={(e) => setForm((f) => ({...f, name: e.target.value}))}
              placeholder="e.g. Amlodipine"
              className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 text-sm text-[var(--mt-fg)]"
            />
            <datalist id="mt-medicine-suggestions">
              {AUTOCOMPLETE_MEDICINES.map((name) => (
                <option key={name} value={name} />
              ))}
            </datalist>
            {errors.name && <p className="mt-1 text-xs text-red-600">{errors.name}</p>}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="med-dosage" className="block text-sm font-medium text-[var(--mt-fg)]">
                {t.schedule.dosage}
              </label>
              <input
                id="med-dosage"
                type="text"
                value={form.dosage}
                onChange={(e) => setForm((f) => ({...f, dosage: e.target.value}))}
                placeholder="500mg, 1 tablet, 5 ml"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 text-sm text-[var(--mt-fg)]"
              />
              {errors.dosage && <p className="mt-1 text-xs text-red-600">{errors.dosage}</p>}
            </div>

            <div>
              <label htmlFor="med-duration" className="block text-sm font-medium text-[var(--mt-fg)]">
                {t.schedule.durationDays}
              </label>
              <input
                id="med-duration"
                type="number"
                min={1}
                max={3650}
                value={form.durationDays}
                onChange={(e) => setForm((f) => ({...f, durationDays: e.target.value}))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 text-sm tabular-nums text-[var(--mt-fg)]"
              />
              {errors.durationDays && (
                <p className="mt-1 text-xs text-red-600">{errors.durationDays}</p>
              )}
            </div>
          </div>

          <div>
            <p className="text-sm font-medium text-[var(--mt-fg)]">{t.schedule.timing}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {TIMING_ORDER.map((tm) => {
                const active = form.timings.includes(tm);
                return (
                  <button
                    key={tm}
                    type="button"
                    onClick={() => toggleTiming(tm)}
                    aria-pressed={active}
                    className={`min-h-[44px] rounded-xl border px-4 text-sm font-semibold transition-colors ${
                      active
                        ? 'border-[#0F8B8D] bg-[#0F8B8D] text-white'
                        : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
                    }`}
                  >
                    {getTimingLabel(tm, prefs.language)}
                  </button>
                );
              })}
            </div>
            {errors.timings && <p className="mt-1 text-xs text-red-600">{errors.timings}</p>}
          </div>

          <div>
            <p className="text-sm font-medium text-[var(--mt-fg)]">{t.schedule.mealRelation}</p>
            <div className="mt-2 flex flex-wrap gap-2">
              {(['before', 'after', 'with'] as MealRelation[]).map((meal) => {
                const active = form.mealRelation === meal;
                return (
                  <button
                    key={meal}
                    type="button"
                    onClick={() => setForm((f) => ({...f, mealRelation: meal}))}
                    aria-pressed={active}
                    className={`min-h-[44px] rounded-xl border px-3.5 text-sm font-medium transition-colors ${
                      active
                        ? 'border-[#0F8B8D] bg-[#E5F3F3] text-[#0B6E70] dark:bg-[#102F35] dark:text-[#7CE4E5]'
                        : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
                    }`}
                  >
                    {getMealLabel(meal, prefs.language)}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="med-start" className="block text-sm font-medium text-[var(--mt-fg)]">
                {t.schedule.startDate}
              </label>
              <input
                id="med-start"
                type="date"
                value={form.startDate}
                onChange={(e) => setForm((f) => ({...f, startDate: e.target.value}))}
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 text-sm tabular-nums text-[var(--mt-fg)]"
              />
              {errors.startDate && <p className="mt-1 text-xs text-red-600">{errors.startDate}</p>}
            </div>

            <div>
              <label htmlFor="med-stock" className="block text-sm font-medium text-[var(--mt-fg)]">
                {t.schedule.pillsInStock}
              </label>
              <input
                id="med-stock"
                type="number"
                min={0}
                value={form.pillsInStock}
                onChange={(e) => setForm((f) => ({...f, pillsInStock: e.target.value}))}
                placeholder="e.g. 30"
                className="mt-1 min-h-[44px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 text-sm tabular-nums text-[var(--mt-fg)]"
              />
            </div>
          </div>

          <div>
            <label htmlFor="med-notes" className="block text-sm font-medium text-[var(--mt-fg)]">
              {t.schedule.notes}
            </label>
            <textarea
              id="med-notes"
              rows={2}
              value={form.notes}
              onChange={(e) => setForm((f) => ({...f, notes: e.target.value}))}
              className="mt-1 w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 py-2.5 text-sm text-[var(--mt-fg)]"
            />
          </div>

          <div className="flex items-center justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => setFormOpen(false)}
              className="min-h-[44px] rounded-xl border border-[var(--mt-border)] px-4 text-sm font-medium text-[var(--mt-fg)]"
            >
              {t.common.cancel}
            </button>
            <button
              type="submit"
              className="min-h-[44px] rounded-xl bg-[#0F8B8D] px-5 text-sm font-semibold text-white hover:bg-[#0B6E70]"
            >
              {t.common.save}
            </button>
          </div>
        </form>
      </Modal>

      {/* Delete confirm modal */}
      <Modal
        open={Boolean(deleteConfirm)}
        onClose={() => setDeleteConfirm(null)}
        title="Remove medicine?"
        maxWidthClass="max-w-md"
      >
        <p className="text-sm text-[var(--mt-fg-muted)] leading-relaxed">
          Remove <strong>{deleteConfirm?.name}</strong> from your active schedule? Past dose history
          will remain safely on your timeline marked as deleted medicine.
        </p>
        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={() => setDeleteConfirm(null)}
            className="min-h-[44px] rounded-xl border border-[var(--mt-border)] px-4 text-sm font-medium text-[var(--mt-fg)]"
          >
            {t.common.cancel}
          </button>
          <button
            type="button"
            onClick={() => {
              if (deleteConfirm) deleteMedicine(deleteConfirm.id);
              setDeleteConfirm(null);
            }}
            className="min-h-[44px] rounded-xl bg-red-600 px-5 text-sm font-semibold text-white hover:bg-red-700"
          >
            {t.common.delete}
          </button>
        </div>
      </Modal>

      {/* Prescription scan editable draft modal */}
      <Modal
        open={Boolean(rxDraft)}
        onClose={() => setRxDraft(null)}
        title={t.schedule.scanDraftTitle}
        maxWidthClass="max-w-2xl"
      >
        <div className="space-y-4">
          <div className="rounded-xl border border-[#0D8E86]/30 bg-[#E5F3F3]/60 dark:bg-[#102F35]/60 p-3.5 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2.5">
            <div>
              <label
                htmlFor="rx-prescription-date"
                className="block text-xs font-bold text-[#04686C] dark:text-[#7CE4E5]"
              >
                Prescription Date
              </label>
              <p className="text-[11px] text-[var(--mt-fg-muted)]">
                Each selected medicine’s schedule and reminders start from this date.
              </p>
            </div>
            <input
              id="rx-prescription-date"
              type="date"
              value={rxPrescriptionDate}
              onChange={(e) => setRxPrescriptionDate(e.target.value)}
              className="min-h-[42px] rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3 text-sm font-semibold tabular-nums text-[var(--mt-fg)]"
            />
          </div>

          <p className="text-xs text-[var(--mt-fg-muted)]">
            Review and edit every entry against your paper prescription before adding. Nothing is
            saved automatically.
          </p>
          <div className="space-y-3">
            {rxDraft?.map((item) => (
              <div
                key={item.id}
                className="rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3.5 space-y-2.5"
              >
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={item.selected}
                    onChange={(e) =>
                      setRxDraft((prev) =>
                        prev
                          ? prev.map((d) =>
                              d.id === item.id ? {...d, selected: e.target.checked} : d,
                            )
                          : null,
                      )
                    }
                    className="mt-2 h-5 w-5 accent-[#0F8B8D]"
                    aria-label={`Select ${item.name}`}
                  />
                  <div className="flex-1 space-y-2.5">
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
                      <input
                        type="text"
                        aria-label="Medicine name"
                        value={item.name}
                        onChange={(e) =>
                          setRxDraft((prev) =>
                            prev
                              ? prev.map((d) => (d.id === item.id ? {...d, name: e.target.value} : d))
                              : null,
                          )
                        }
                        className="min-h-[40px] rounded-lg border border-[var(--mt-border)] bg-[var(--mt-surface)] px-2.5 text-sm text-[var(--mt-fg)]"
                      />
                      <input
                        type="text"
                        aria-label="Dosage"
                        value={item.dosage}
                        onChange={(e) =>
                          setRxDraft((prev) =>
                            prev
                              ? prev.map((d) =>
                                  d.id === item.id ? {...d, dosage: e.target.value} : d,
                                )
                              : null,
                          )
                        }
                        className="min-h-[40px] rounded-lg border border-[var(--mt-border)] bg-[var(--mt-surface)] px-2.5 text-sm text-[var(--mt-fg)]"
                      />
                      <input
                        type="number"
                        aria-label="Duration in days"
                        min={1}
                        value={item.durationDays}
                        onChange={(e) =>
                          setRxDraft((prev) =>
                            prev
                              ? prev.map((d) =>
                                  d.id === item.id
                                    ? {...d, durationDays: Number(e.target.value) || 1}
                                    : d,
                                )
                              : null,
                          )
                        }
                        className="min-h-[40px] rounded-lg border border-[var(--mt-border)] bg-[var(--mt-surface)] px-2.5 text-sm tabular-nums text-[var(--mt-fg)]"
                      />
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      {TIMING_ORDER.map((tm) => {
                        const active = item.timings.includes(tm);
                        return (
                          <button
                            key={tm}
                            type="button"
                            onClick={() =>
                              setRxDraft((prev) =>
                                prev
                                  ? prev.map((d) => {
                                      if (d.id !== item.id) return d;
                                      const exists = d.timings.includes(tm);
                                      const next = exists
                                        ? d.timings.filter((x) => x !== tm)
                                        : [...d.timings, tm];
                                      return {...d, timings: next.length > 0 ? next : [tm]};
                                    })
                                  : null,
                              )
                            }
                            aria-pressed={active}
                            className={`min-h-[34px] rounded-lg border px-2.5 text-xs font-semibold transition-colors ${
                              active
                                ? 'border-[#0F8B8D] bg-[#0F8B8D] text-white'
                                : 'border-[var(--mt-border)] bg-[var(--mt-surface)] text-[var(--mt-fg)]'
                            }`}
                          >
                            {getTimingLabel(tm, prefs.language)}
                          </button>
                        );
                      })}
                      <select
                        aria-label="Meal relation"
                        value={item.mealRelation}
                        onChange={(e) =>
                          setRxDraft((prev) =>
                            prev
                              ? prev.map((d) =>
                                  d.id === item.id
                                    ? {...d, mealRelation: e.target.value as MealRelation}
                                    : d,
                                )
                              : null,
                          )
                        }
                        className="min-h-[34px] rounded-lg border border-[var(--mt-border)] bg-[var(--mt-surface)] px-2 text-xs text-[var(--mt-fg)]"
                      >
                        <option value="before">{getMealLabel('before', prefs.language)}</option>
                        <option value="after">{getMealLabel('after', prefs.language)}</option>
                        <option value="with">{getMealLabel('with', prefs.language)}</option>
                      </select>
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
          <div className="flex flex-wrap justify-end gap-2">
            <button
              type="button"
              onClick={() => setRxDraft(null)}
              className="min-h-[44px] rounded-xl border border-[var(--mt-border)] px-4 text-sm font-medium text-[var(--mt-fg)]"
            >
              {t.common.cancel}
            </button>
            <button
              type="button"
              onClick={handleConfirmDraft}
              className="min-h-[44px] rounded-xl bg-[#0F8B8D] px-5 text-sm font-semibold text-white hover:bg-[#0B6E70]"
            >
              {t.schedule.confirmAddSelected}
            </button>
          </div>
        </div>
      </Modal>

      <CameraCaptureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        title="Scan Prescription"
        mode="prescription"
        demoMode={prefs.demoMode}
        onCaptureFile={(file) => void handleScanPrescriptionFile(file)}
        onUseDemoSample={() => void handleDemoPrescriptionScan()}
      />
    </div>
  );
}
