import {AlarmClock, ArrowRight, Download, FlaskConical, ShieldAlert, Smartphone, Sparkles, Stethoscope} from 'lucide-react';
import {useAppStore} from '../store/useAppStore';
import {Modal} from './Modal';

export function HelpSupportModal() {
  const open = useAppStore((s) => s.helpModalOpen);
  const setOpen = useAppStore((s) => s.setHelpModalOpen);
  const setActivePage = useAppStore((s) => s.setActivePage);
  const setTourActive = useAppStore((s) => s.setTourActive);
  const openAlarm = useAppStore((s) => s.openAlarm);

  return (
    <Modal open={open} onClose={() => setOpen(false)} title="Help & Support">
      <div className="space-y-4 text-sm">
        <p className="text-[var(--mt-fg-muted)] leading-relaxed">
          MediTrack Lite helps patients and caregivers organize daily medicines, track adherence, understand lab reports in plain language, and prepare a print-ready Doctor Visit Brief — privately in your browser.
        </p>

        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setTourActive(true);
            }}
            className="flex items-center justify-between rounded-2xl border border-[#0D8E86]/40 bg-[#E6F7F5] p-3 text-left text-xs font-semibold text-[#05444A] hover:bg-[#D5F0EC] dark:bg-[#0F2F34] dark:text-[#A4F0E8]"
          >
            <span className="flex items-center gap-2">
              <Sparkles className="h-4 w-4 shrink-0" />
              <span>Start the 2-minute tour</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              openAlarm('night', true);
            }}
            className="flex items-center justify-between rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3 text-left text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0D8E86]"
          >
            <span className="flex items-center gap-2">
              <AlarmClock className="h-4 w-4 text-[#0D8E86] shrink-0" />
              <span>Test dose alarm now</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setActivePage('labs');
            }}
            className="flex items-center justify-between rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3 text-left text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0D8E86]"
          >
            <span className="flex items-center gap-2">
              <FlaskConical className="h-4 w-4 text-purple-500 shrink-0" />
              <span>Lab report explainer &amp; FAQ</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={() => {
              setOpen(false);
              setActivePage('brief');
            }}
            className="flex items-center justify-between rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3 text-left text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0D8E86]"
          >
            <span className="flex items-center gap-2">
              <Stethoscope className="h-4 w-4 text-[#0D8E86] shrink-0" />
              <span>Doctor Visit Brief</span>
            </span>
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        <a
          href="/downloads/MediTrack-Lite-v2.0.apk"
          download="MediTrack-Lite-v2.0.apk"
          className="flex min-h-[44px] items-center justify-between gap-3 rounded-2xl border border-[#0F8B8D]/40 bg-[#E5F3F3] px-3.5 py-2.5 text-xs font-semibold text-[#0B6E70] transition-colors hover:bg-[#0F8B8D] hover:text-white dark:bg-[#102F35] dark:text-[#7CE4E5] dark:hover:bg-[#0F8B8D] dark:hover:text-white"
        >
          <span className="flex items-center gap-2">
            <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>Download Android App (MediTrack-Lite-v2.0.apk · 4.3 MB)</span>
          </span>
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        </a>

        <div className="rounded-2xl border border-amber-300 bg-amber-50 p-3.5 text-xs leading-relaxed text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100">
          <div className="flex items-start gap-2">
            <ShieldAlert className="h-4 w-4 text-amber-600 mt-0.5 shrink-0" />
            <p>
              <strong>Safety Notice:</strong> Lab statuses (Normal / Low / High / Critical) are always decided by deterministic rules — AI only explains them in plain language. MediTrack Lite never diagnoses, prescribes, or adjusts doses. In an emergency, call your local emergency number immediately.
            </p>
          </div>
        </div>
      </div>
    </Modal>
  );
}
