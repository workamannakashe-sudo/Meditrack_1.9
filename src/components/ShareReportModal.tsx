import {useEffect, useMemo, useState} from 'react';
import {Copy, FileDown, MessageCircle, Share2} from 'lucide-react';
import {Modal} from './Modal';
import {
  buildShareReportHtml,
  buildShareReportText,
  buildWhatsAppShareUrl,
  DEFAULT_SHARE_SECTIONS,
  type ShareReportRange,
  type ShareReportSections,
} from '../lib/reportShare';
import {toLocalDateKey} from '../lib/doses';
import {useActiveProfileData, useAppStore} from '../store/useAppStore';

const RANGE_OPTIONS: Array<{id: ShareReportRange; label: string}> = [
  {id: '7d', label: '7 Days'},
  {id: '30d', label: '30 Days'},
  {id: '90d', label: '3 Months'},
  {id: 'all', label: 'All Time'},
];

const SECTION_LABELS: Array<{key: keyof ShareReportSections; label: string}> = [
  {key: 'labs', label: 'Past Lab Reports & Trends'},
  {key: 'medicines', label: 'Medicine Schedule & Stock'},
  {key: 'adherence', label: 'Adherence & Missed Dose Log'},
  {key: 'notes', label: 'Symptoms & Personal Notes'},
  {key: 'questions', label: 'Doctor Questions'},
];

export function ShareReportModal() {
  const open = useAppStore((s) => s.shareModalOpen);
  const setOpen = useAppStore((s) => s.setShareModalOpen);
  const prefs = useAppStore((s) => s.prefs);
  const pushToast = useAppStore((s) => s.pushToast);
  const pd = useActiveProfileData();

  const [range, setRange] = useState<ShareReportRange>('30d');
  const [sections, setSections] = useState<ShareReportSections>(DEFAULT_SHARE_SECTIONS);
  const [recipientPhone, setRecipientPhone] = useState(pd.profile.caregiverPhone ?? '');

  useEffect(() => {
    if (open) {
      setRecipientPhone(pd.profile.caregiverPhone ?? '');
    }
  }, [open, pd.profile.caregiverPhone]);

  const reportText = useMemo(
    () => buildShareReportText(pd, range, sections, prefs.language),
    [pd, range, sections, prefs.language],
  );

  const whatsAppUrl = useMemo(
    () => buildWhatsAppShareUrl(recipientPhone, reportText),
    [recipientPhone, reportText],
  );

  const toggleSection = (key: keyof ShareReportSections) => {
    setSections((prev) => ({...prev, [key]: !prev[key]}));
  };

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(reportText);
      pushToast('Report text copied to clipboard.', 'success');
    } catch {
      pushToast('Clipboard permission unavailable in this browser.', 'warning');
    }
  };

  const handleSystemShare = async () => {
    if (navigator.share) {
      try {
        await navigator.share({
          title: `MediTrack Lite Report — ${pd.profile.name}`,
          text: reportText,
        });
      } catch {
        // User cancelled share sheet
      }
    } else {
      await handleCopy();
    }
  };

  const handleShareHtml = async () => {
    const html = buildShareReportHtml(pd, range, sections, prefs.language);
    const filename = `meditrack-report-${toLocalDateKey()}.html`;
    const file = new File([html], filename, {type: 'text/html'});

    if (navigator.canShare && navigator.canShare({files: [file]})) {
      try {
        await navigator.share({
          title: `MediTrack Lite Report — ${pd.profile.name}`,
          files: [file],
        });
        return;
      } catch {
        // User cancelled or file sharing not allowed; fall back to download
      }
    }

    const blob = new Blob([html], {type: 'text/html;charset=utf-8'});
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    pushToast('Saved formatted HTML report file.', 'success');
  };

  const anySelected = Object.values(sections).some(Boolean);

  return (
    <Modal
      open={open}
      onClose={() => setOpen(false)}
      title="Share Past Health Report"
      maxWidthClass="max-w-lg"
    >
      <div className="space-y-4">
        {/* Range picker */}
        <div>
          <p className="text-xs font-semibold text-[var(--mt-fg-muted)]">Time Range</p>
          <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {RANGE_OPTIONS.map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setRange(opt.id)}
                aria-pressed={range === opt.id}
                className={`min-h-[38px] rounded-xl border px-2.5 text-xs font-semibold transition-colors ${
                  range === opt.id
                    ? 'border-[#0F8B8D] bg-[#0F8B8D] text-white'
                    : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Section toggles */}
        <div>
          <p className="text-xs font-semibold text-[var(--mt-fg-muted)]">Include Sections</p>
          <div className="mt-2 space-y-1.5">
            {SECTION_LABELS.map((item) => (
              <label
                key={item.key}
                className="flex cursor-pointer items-center gap-2.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 py-2 text-xs font-medium text-[var(--mt-fg)] hover:border-[#0F8B8D]"
              >
                <input
                  type="checkbox"
                  checked={sections[item.key]}
                  onChange={() => toggleSection(item.key)}
                  className="h-4 w-4 accent-[#0F8B8D]"
                />
                <span>{item.label}</span>
              </label>
            ))}
          </div>
        </div>

        {/* Optional WhatsApp phone number */}
        <label className="block text-xs font-semibold text-[var(--mt-fg-muted)]">
          Recipient WhatsApp Number (optional)
          <input
            type="tel"
            value={recipientPhone}
            onChange={(e) => setRecipientPhone(e.target.value)}
            placeholder="Leave blank to pick any contact in WhatsApp"
            className="mt-1.5 min-h-[42px] w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm tabular-nums text-[var(--mt-fg)]"
          />
        </label>

        {/* Preview */}
        <div className="rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3">
          <p className="mb-1 text-[11px] font-semibold text-[var(--mt-fg-muted)]">Message Preview</p>
          <pre className="max-h-36 overflow-y-auto whitespace-pre-wrap font-sans text-[11px] leading-relaxed text-[var(--mt-fg)]">
            {reportText}
          </pre>
        </div>

        {/* Sharing actions */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <a
            href={whatsAppUrl}
            target="_blank"
            rel="noopener noreferrer"
            aria-disabled={!anySelected}
            className={`inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#16A34A] px-4 text-xs font-bold text-white shadow-sm hover:bg-[#15803D] ${
              !anySelected ? 'pointer-events-none opacity-50' : ''
            }`}
          >
            <MessageCircle className="h-4 w-4" aria-hidden="true" />
            <span>Send on WhatsApp</span>
          </a>

          <button
            type="button"
            disabled={!anySelected}
            onClick={() => void handleShareHtml()}
            className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#04686C] px-4 text-xs font-bold text-white hover:bg-[#034F52] disabled:opacity-50"
          >
            <FileDown className="h-4 w-4" aria-hidden="true" />
            <span>Share / Save HTML Report</span>
          </button>

          <button
            type="button"
            disabled={!anySelected}
            onClick={() => void handleSystemShare()}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-4 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D] disabled:opacity-50"
          >
            <Share2 className="h-4 w-4" aria-hidden="true" />
            <span>Share to Other Apps</span>
          </button>

          <button
            type="button"
            disabled={!anySelected}
            onClick={() => void handleCopy()}
            className="inline-flex min-h-[42px] items-center justify-center gap-2 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-4 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D] disabled:opacity-50"
          >
            <Copy className="h-4 w-4" aria-hidden="true" />
            <span>Copy Report Text</span>
          </button>
        </div>
      </div>
    </Modal>
  );
}
