import {useMemo, useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {
  AlertOctagon,
  AlertTriangle,
  Calendar,
  Camera,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  FileUp,
  ImageUp,
  Loader2,
  MessageCircle,
  Send,
  Share2,
  Sparkles,
  Trash2,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Line,
  LineChart,
  ReferenceArea,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {BIOMARKER_VISUALS, getHealthVerdict} from '../lib/biomarkerVisuals';
import {CameraCaptureModal} from '../components/CameraCaptureModal';
import {EngineBadge} from '../components/EngineBadge';
import {InsightsCard} from '../components/InsightsCard';
import {RangeBar} from '../components/RangeBar';
import {ReadAloudButton} from '../components/ReadAloudButton';
import {StatusChip} from '../components/StatusChip';
import {DEMO_REPORT_2_TEXT} from '../lib/demoData';
import {toLocalDateKey} from '../lib/doses';
import {
  BIOMARKER_BY_ID,
  BIOMARKER_LIST,
  formatRangeLabel,
  GLOSSARY_FOOTNOTE,
  OFFLINE_FAQ_CHIPS,
} from '../lib/glossary';
import {guardExtractionAgainstRules} from '../lib/guard';
import {I18N} from '../lib/i18n';
import {prepareFileForScan} from '../lib/imageUtils';
import {
  computeLabTrends,
  computeMultiReportConclusion,
  generateConnectionInsights,
} from '../lib/insights';
import {
  evaluateParameterStatus,
  formatLabValue,
  parseLabReportText,
} from '../lib/labEngine';
import {
  askAboutReport,
  extractWithGemini,
  getDemoInterpretation,
  getDemoVisualExtraction,
  interpretWithGemini,
} from '../lib/llm';
import {buildSingleLabWhatsAppText, buildWhatsAppShareUrl} from '../lib/reportShare';
import {useActiveProfileData, useAppStore} from '../store/useAppStore';
import type {BiomarkerId, LabReport, ParsedParameter} from '../types';

export function LabReportPage() {
  const prefs = useAppStore((s) => s.prefs);
  const aiConfigured = useAppStore((s) => s.aiConfigured);
  const setAiConfigured = useAppStore((s) => s.setAiConfigured);
  const activeLabReportId = useAppStore((s) => s.activeLabReportId);
  const setActiveLabReportId = useAppStore((s) => s.setActiveLabReportId);
  const saveLabReport = useAppStore((s) => s.saveLabReport);
  const updateLabReport = useAppStore((s) => s.updateLabReport);
  const deleteLabReport = useAppStore((s) => s.deleteLabReport);
  const appendLabQa = useAppStore((s) => s.appendLabQa);
  const setDraftReportText = useAppStore((s) => s.setDraftReportText);
  const setShareModalOpen = useAppStore((s) => s.setShareModalOpen);
  const pushToast = useAppStore((s) => s.pushToast);
  const pd = useActiveProfileData();
  const t = I18N[prefs.language];

  const [reportDate, setReportDate] = useState(toLocalDateKey());
  const [labName, setLabName] = useState('');
  const [analyzing, setAnalyzing] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [noTestsError, setNoTestsError] = useState(false);
  const [showUnrecognised, setShowUnrecognised] = useState(false);
  const [askText, setAskText] = useState('');
  const [asking, setAsking] = useState(false);
  const [selectedTrendId, setSelectedTrendId] = useState<BiomarkerId | null>(null);
  const [cameraOpen, setCameraOpen] = useState(false);

  const textFileRef = useRef<HTMLInputElement>(null);
  const visualFileRef = useRef<HTMLInputElement>(null);

  const sortedReportsDesc = useMemo(
    () => [...pd.labReports].sort((a, b) => b.date.localeCompare(a.date)),
    [pd.labReports],
  );

  const activeReport: LabReport | null = useMemo(() => {
    if (activeLabReportId) {
      const found = pd.labReports.find((r) => r.id === activeLabReportId);
      if (found) return found;
    }
    return sortedReportsDesc[0] ?? null;
  }, [pd.labReports, sortedReportsDesc, activeLabReportId]);

  const insights = useMemo(
    () => generateConnectionInsights(activeReport, pd.medicines, pd.doseLogs),
    [activeReport, pd.medicines, pd.doseLogs],
  );

  const trends = useMemo(() => computeLabTrends(pd.labReports), [pd.labReports]);

  const conclusion = useMemo(
    () => computeMultiReportConclusion(pd.labReports, 4),
    [pd.labReports],
  );

  const activeTrend = useMemo(() => {
    if (trends.length === 0) return null;
    if (selectedTrendId) {
      const hit = trends.find((tr) => tr.id === selectedTrendId);
      if (hit) return hit;
    }
    return trends.find((tr) => tr.id === 'hemoglobin') ?? trends[0];
  }, [trends, selectedTrendId]);

  const handleAnalyzeText = async () => {
    const raw = pd.draftReportText.trim();
    setNoTestsError(false);

    if (!raw) {
      setNoTestsError(true);
      return;
    }

    setAnalyzing(true);
    // Step 1: Level 1 offline rules ALWAYS run first and render immediately (<300ms)
    const parsed = parseLabReportText(raw, pd.profile.sex);
    let initialParams = parsed.parameters;
    let initialOtherValues: LabReport['otherValues'] = [];
    let initialEngine: LabReport['engine'] = 'rule';
    let initialEngineLabel: LabReport['engineLabel'] =
      prefs.demoMode || aiConfigured ? 'Rule-based' : 'Rule-based (offline)';

    if (initialParams.length === 0) {
      // Try AI extraction for non-standard formats or additional lab tests if configured
      if (!prefs.demoMode && aiConfigured) {
        try {
          const extracted = await extractWithGemini({text: raw});
          const guarded = guardExtractionAgainstRules(
            extracted.parameters,
            raw,
            pd.profile.sex,
            false,
          );
          if (guarded.parameters.length > 0 || guarded.otherValues.length > 0) {
            initialParams = guarded.parameters;
            initialOtherValues = guarded.otherValues;
            initialEngine = 'ai';
            initialEngineLabel = 'AI-enhanced (Gemini)';
          }
        } catch {
          // Fall through to helpful noTestsError message below
        }
      }

      if (initialParams.length === 0 && initialOtherValues.length === 0) {
        setAnalyzing(false);
        setNoTestsError(true);
        return;
      }
    }

    const reportId = `report_${Date.now()}`;
    const baseReport: LabReport = {
      id: reportId,
      date: reportDate || toLocalDateKey(),
      labName: labName.trim(),
      sourceType: 'text',
      rawText: raw,
      parameters: initialParams,
      otherValues: initialOtherValues,
      unrecognisedLines: parsed.unrecognisedLines,
      engine: initialEngine,
      engineLabel: initialEngineLabel,
      verified: true,
      confirmedByUser: true,
      qaHistory: [],
      createdAt: new Date().toISOString(),
    };

    saveLabReport(baseReport);
    setAnalyzing(false);

    // Step 2: Level 2 enhancement (cached in Demo Mode, server proxy in Real Mode)
    if (prefs.demoMode) {
      setEnhancing(true);
      try {
        const aiRes = await getDemoInterpretation(baseReport.parameters, prefs.language);
        updateLabReport(reportId, {
          engine: 'ai',
          engineLabel: 'AI-enhanced (Gemini)',
          verified: true,
          aiSummary: aiRes.summary,
          aiItems: aiRes.items,
          aiDoctorQuestions: aiRes.doctorQuestions,
          aiFollowUpNote: aiRes.followUpNote,
        });
      } finally {
        setEnhancing(false);
      }
      return;
    }

    if (!aiConfigured) {
      updateLabReport(reportId, {engineLabel: 'Rule-based (offline)'});
      return;
    }

    setEnhancing(true);
    try {
      const medNames = pd.medicines
        .filter((m) => m.status === 'active')
        .map((m) => m.name);
      const aiRes = await interpretWithGemini(
        baseReport.parameters,
        pd.profile,
        medNames,
        prefs.language,
      );
      updateLabReport(reportId, {
        engine: 'ai',
        engineLabel: 'AI-enhanced (Gemini)',
        verified: baseReport.verified,
        aiSummary: aiRes.summary,
        aiItems: aiRes.items,
        aiDoctorQuestions: aiRes.doctorQuestions,
        aiFollowUpNote: aiRes.followUpNote,
      });
    } catch {
      updateLabReport(reportId, {
        engine: 'rule',
        engineLabel: 'Rule-based (offline)',
      });
      pushToast('AI unavailable, showing rule-based results.', 'warning');
    } finally {
      setEnhancing(false);
    }
  };

  const handleTextFileUpload = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const validExt = /\.(txt|csv)$/i.test(file.name);
    if (!validExt) {
      pushToast('Only .txt or .csv files are supported for text upload.', 'error');
      return;
    }
    if (file.size > 200 * 1024) {
      pushToast('Text/CSV file must be 200 KB or smaller.', 'error');
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      setDraftReportText(String(reader.result ?? ''));
      setNoTestsError(false);
      pushToast(`Loaded ${file.name}`, 'success');
    };
    reader.onerror = () => pushToast('Could not read that file.', 'error');
    reader.readAsText(file);
  };

  const finalizeExtractedReport = (
    extracted: Awaited<ReturnType<typeof getDemoVisualExtraction>>,
    sourceType: 'image' | 'pdf',
  ) => {
    const guarded = guardExtractionAgainstRules(
      extracted.parameters,
      null,
      pd.profile.sex,
      true,
    );

    if (guarded.parameters.length === 0 && guarded.otherValues.length === 0) {
      setNoTestsError(true);
      pushToast('No readable lab test values were found in that file. Try a clearer photo or paste text.', 'warning');
      return;
    }

    const pickedDate =
      extracted.reportDate && /^\d{4}-\d{2}-\d{2}$/.test(extracted.reportDate)
        ? extracted.reportDate
        : reportDate || toLocalDateKey();

    setReportDate(pickedDate);
    if (extracted.labName) {
      setLabName(extracted.labName);
    }

    const newReport: LabReport = {
      id: `report_${Date.now()}`,
      date: pickedDate,
      labName: extracted.labName ?? labName.trim(),
      sourceType,
      rawText: '',
      parameters: guarded.parameters,
      otherValues: guarded.otherValues,
      unrecognisedLines: [],
      engine: 'ai',
      engineLabel: 'AI-enhanced (Gemini)',
      verified: false, // Must be confirmed by user first for camera/image/PDF
      confirmedByUser: false,
      qaHistory: [],
      createdAt: new Date().toISOString(),
    };
    saveLabReport(newReport);
    pushToast(
      `Report scanned for ${pickedDate}. Please confirm extracted values against your original report.`,
      'warning',
    );
  };

  const handleDemoVisualScan = async () => {
    setAnalyzing(true);
    try {
      const extracted = await getDemoVisualExtraction();
      finalizeExtractedReport(extracted, 'image');
    } finally {
      setAnalyzing(false);
    }
  };

  const processVisualFile = async (file: File) => {
    setAnalyzing(true);
    try {
      const prepared = await prepareFileForScan(file, true);
      const extracted = await extractWithGemini({
        fileBase64: prepared.base64,
        mimeType: prepared.mimeType,
      });
      setAiConfigured(true);
      finalizeExtractedReport(extracted, prepared.isPdf ? 'pdf' : 'image');
    } catch (err) {
      const msg =
        err instanceof Error && err.message
          ? err.message
          : 'Image extraction failed. Please paste the values as text instead.';
      const notConfigured = /GEMINI_API_KEY|not configured/i.test(msg);
      if (notConfigured) {
        setAiConfigured(false);
        if (prefs.demoMode) {
          pushToast(
            'Live AI isn’t configured yet — loading a sample lab report scan in Demo Mode.',
            'info',
          );
          await handleDemoVisualScan();
          return;
        }
        pushToast(
          'Live photo/PDF scanning needs GEMINI_API_KEY added in Settings > Secrets. Paste values as text above anytime.',
          'warning',
        );
      } else {
        pushToast(msg, 'error');
      }
    } finally {
      setAnalyzing(false);
    }
  };

  const handleVisualUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    await processVisualFile(file);
  };

  const handleConfirmVisualValueChange = (paramId: BiomarkerId, newValueStr: string) => {
    if (!activeReport) return;
    const val = Number(newValueStr);
    if (!Number.isFinite(val) || val < 0) return;
    const updatedParams: ParsedParameter[] = activeReport.parameters.map((p) =>
      p.id === paramId
        ? {
            ...p,
            value: val,
            status: evaluateParameterStatus(p.id, val, p.refLow, p.refHigh),
          }
        : p,
    );
    updateLabReport(activeReport.id, {parameters: updatedParams});
  };

  const handleConfirmVisualReport = () => {
    if (!activeReport) return;
    updateLabReport(activeReport.id, {
      verified: true,
      confirmedByUser: true,
      parameters: activeReport.parameters.map((p) => ({
        ...p,
        needsCheck: false,
        checkReason: undefined,
      })),
    });
    pushToast('Values confirmed against your original report.', 'success');
  };

  const handleAskSubmit = async (e?: FormEvent, presetQuestion?: string) => {
    if (e) e.preventDefault();
    if (!activeReport) return;
    const q = (presetQuestion ?? askText).trim();
    if (!q) return;
    setAsking(true);
    setAskText('');
    try {
      if (!prefs.demoMode && !aiConfigured) {
        const lower = q.toLowerCase();
        const matchedParam = activeReport.parameters.find((p) => {
          const entry = BIOMARKER_BY_ID[p.id];
          return (
            entry.aliases.some((a) => lower.includes(a)) ||
            entry.text[prefs.language].name.toLowerCase().includes(lower) ||
            lower.includes(entry.text.en.name.toLowerCase())
          );
        });
        if (matchedParam) {
          const loc = BIOMARKER_BY_ID[matchedParam.id].text[prefs.language];
          const meaning =
            matchedParam.status === 'Low'
              ? loc.lowMeaning
              : matchedParam.status === 'High' || matchedParam.status === 'Critical'
                ? loc.highMeaning
                : loc.indicates;
          appendLabQa(activeReport.id, {
            id: `faq_${Date.now()}`,
            question: q,
            answer: `${loc.name} is ${formatLabValue(matchedParam.value, matchedParam.id)} ${matchedParam.unit} (${matchedParam.status}). ${meaning} ${loc.whySeeDoctor}`,
            source: 'faq',
            timestamp: new Date().toISOString(),
          });
          return;
        }
        pushToast('Live AI Q&A needs GEMINI_API_KEY on the server. Tap any FAQ chip above for instant answers.', 'info');
        return;
      }

      const res = await askAboutReport(q, activeReport.parameters, prefs.language, prefs.demoMode);
      appendLabQa(activeReport.id, {
        id: `qa_${Date.now()}`,
        question: q,
        answer: res.answer,
        source: res.source,
        timestamp: new Date().toISOString(),
      });
    } catch (err) {
      pushToast(
        err instanceof Error && err.message
          ? err.message
          : 'AI Q&A unavailable. Try one of the offline FAQ chips.',
        'warning',
      );
    } finally {
      setAsking(false);
    }
  };

  const criticalParams = activeReport
    ? activeReport.parameters.filter((p) => p.status === 'Critical')
    : [];
  const normalCount = activeReport
    ? activeReport.parameters.filter((p) => p.status === 'Normal').length
    : 0;
  const attentionCount = activeReport
    ? activeReport.parameters.filter((p) => p.status === 'Low' || p.status === 'High').length
    : 0;

  return (
    <div className="space-y-6">
      <h1 className="text-2xl font-bold tracking-tight text-[var(--mt-fg)]">
        {t.labs.title}
      </h1>

      {/* 1. Ingestion Input Card */}
      <section className="mt-card rounded-2xl p-5 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <label htmlFor="lab-paste-box" className="text-sm font-semibold text-[var(--mt-fg)]">
            {t.labs.pasteLabel}
          </label>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setDraftReportText(DEMO_REPORT_2_TEXT);
                setNoTestsError(false);
              }}
              className="min-h-[36px] rounded-lg border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              {t.labs.useSample}
            </button>
            <button
              type="button"
              onClick={() => {
                setDraftReportText('');
                setNoTestsError(false);
              }}
              className="min-h-[36px] rounded-lg border border-[var(--mt-border)] px-3 text-xs font-medium text-[var(--mt-fg-muted)] hover:text-[var(--mt-fg)]"
            >
              {t.common.clear}
            </button>
          </div>
        </div>

        <textarea
          id="lab-paste-box"
          rows={7}
          value={pd.draftReportText}
          onChange={(e) => {
            setDraftReportText(e.target.value);
            if (noTestsError) setNoTestsError(false);
          }}
          placeholder="Fasting Glucose: 112 mg/dL&#10;HbA1c: 6.1 %&#10;Hemoglobin: 11.2 g/dL (13.0–17.5)"
          className="w-full rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3.5 font-mono text-sm leading-relaxed text-[var(--mt-fg)]"
        />

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          <input
            type="date"
            aria-label={t.labs.reportDate}
            value={reportDate}
            onChange={(e) => setReportDate(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm tabular-nums text-[var(--mt-fg)]"
          />
          <input
            type="text"
            aria-label={t.labs.labName}
            placeholder={t.labs.labName}
            value={labName}
            onChange={(e) => setLabName(e.target.value)}
            className="min-h-[44px] rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-sm text-[var(--mt-fg)]"
          />
          <button
            type="button"
            disabled={analyzing}
            onClick={() => setCameraOpen(true)}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#0F8B8D] bg-[#E5F3F3]/75 dark:bg-[#102F35]/75 px-3 text-xs font-bold text-[#04686C] dark:text-[#7CE4E5] hover:bg-[#D4EDED] disabled:opacity-60"
          >
            <Camera className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="truncate">Scan with Camera</span>
          </button>
          <div>
            <input
              ref={textFileRef}
              type="file"
              accept=".txt,.csv,text/plain,text/csv"
              onChange={handleTextFileUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => textFileRef.current?.click()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              <FileUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.labs.uploadText}</span>
            </button>
          </div>
          <div>
            <input
              ref={visualFileRef}
              type="file"
              accept="image/*,application/pdf,.pdf"
              onChange={handleVisualUpload}
              className="hidden"
            />
            <button
              type="button"
              onClick={() => visualFileRef.current?.click()}
              className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
            >
              <ImageUp className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span className="truncate">{t.labs.uploadVisual}</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          <button
            type="button"
            disabled={analyzing}
            onClick={() => void handleAnalyzeText()}
            className="inline-flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-[#0F8B8D] px-6 text-sm font-semibold text-white transition-colors hover:bg-[#0B6E70] disabled:opacity-60"
          >
            {analyzing ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                <span>{t.labs.analyzing}</span>
              </>
            ) : (
              <>
                <Sparkles className="h-4 w-4" aria-hidden="true" />
                <span>{t.labs.analyze}</span>
              </>
            )}
          </button>

          {enhancing && (
            <span className="inline-flex items-center gap-2 text-sm font-medium text-[#0F8B8D] dark:text-[#22B0B2]">
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              <span>{t.labs.enhancing}</span>
            </span>
          )}
        </div>

        {noTestsError && (
          <div className="rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-950 dark:border-amber-700 dark:bg-amber-950/60 dark:text-amber-100">
            <p className="font-semibold">{t.labs.noTestsFound}</p>
            <p className="mt-1 text-xs">
              {t.labs.supportedList}:{' '}
              {BIOMARKER_LIST.map((b) => b.text[prefs.language].name).join(', ')}.
            </p>
          </div>
        )}
      </section>

      {/* Active Report Output */}
      {activeReport && (
        <div className="space-y-6">
          {/* Date switcher pills across past reports */}
          {sortedReportsDesc.length > 1 && (
            <section
              aria-label="Select lab report date"
              className="mt-card rounded-2xl p-3.5 flex flex-col sm:flex-row sm:items-center gap-2.5"
            >
              <span className="shrink-0 text-xs font-semibold text-[var(--mt-fg-muted)]">
                Reports by date ({sortedReportsDesc.length}):
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {sortedReportsDesc.map((rep, idx) => {
                  const isActive = rep.id === activeReport.id;
                  return (
                    <button
                      key={rep.id}
                      type="button"
                      onClick={() => setActiveLabReportId(rep.id)}
                      aria-pressed={isActive}
                      className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold tabular-nums transition-colors ${
                        isActive
                          ? 'border-[#04686C] bg-[#04686C] text-white'
                          : 'border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-[var(--mt-fg)] hover:border-[#0F8B8D]'
                      }`}
                    >
                      <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{rep.date}</span>
                      {idx === 0 && (
                        <span
                          className={`rounded px-1.5 py-0.5 text-[10px] font-bold ${
                            isActive
                              ? 'bg-white/20 text-white'
                              : 'bg-[#E5F3F3] text-[#04686C] dark:bg-[#102F35] dark:text-[#7CE4E5]'
                          }`}
                        >
                          Latest
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Header + Badges + Read Aloud */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h2 className="text-lg font-semibold text-[var(--mt-fg)]">
                {activeReport.labName || t.tabs.labs}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-[#0D8E86]/40 bg-[#E5F3F3]/80 dark:bg-[#102F35]/80 px-2.5 py-1 text-xs font-bold tabular-nums text-[#04686C] dark:text-[#7CE4E5]">
                  <Calendar className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>Report taken on: {activeReport.date} · For this date only</span>
                </span>
                <EngineBadge
                  engineLabel={activeReport.engineLabel}
                  verified={activeReport.verified}
                />
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <a
                href={buildWhatsAppShareUrl(
                  pd.profile.caregiverPhone,
                  buildSingleLabWhatsAppText(pd.profile.name, activeReport, prefs.language),
                )}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl bg-[#16A34A] px-3 text-xs font-bold text-white hover:bg-[#15803D]"
              >
                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                <span>WhatsApp</span>
              </a>
              <button
                type="button"
                onClick={() => setShareModalOpen(true)}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] px-3 text-xs font-semibold text-[var(--mt-fg)] hover:border-[#0F8B8D]"
              >
                <Share2 className="h-3.5 w-3.5 text-[#0F8B8D]" aria-hidden="true" />
                <span>Share</span>
              </button>
              <ReadAloudButton
                text={
                  activeReport.aiSummary ||
                  activeReport.parameters
                    .map(
                      (p) =>
                        `${BIOMARKER_BY_ID[p.id].text[prefs.language].name} ${formatLabValue(p.value, p.id)} ${p.unit}, ${p.status}.`,
                    )
                    .join(' ')
                }
              />
            </div>
          </div>

          {/* Visual review confirmation panel (image/PDF only) */}
          {(activeReport.sourceType === 'image' || activeReport.sourceType === 'pdf') &&
            !activeReport.confirmedByUser && (
              <section className="rounded-2xl border border-amber-400 bg-amber-50 p-4 dark:border-amber-700 dark:bg-amber-950/50">
                <div className="flex items-start gap-2.5">
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600 mt-0.5" aria-hidden="true" />
                  <div className="flex-1">
                    <h3 className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                      {t.labs.confirmVisualTitle}
                    </h3>
                    <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
                      {activeReport.parameters.map((p) => (
                        <label
                          key={p.id}
                          className="flex items-center justify-between gap-2 rounded-lg border border-amber-300 bg-white px-2.5 py-1.5 text-xs dark:border-amber-800 dark:bg-slate-900"
                        >
                          <span className="truncate font-medium text-[var(--mt-fg)]">
                            {p.displayName}
                          </span>
                          <input
                            type="number"
                            step="any"
                            value={p.value}
                            onChange={(e) => handleConfirmVisualValueChange(p.id, e.target.value)}
                            className="w-20 rounded border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-1.5 py-1 text-right font-mono text-xs tabular-nums"
                          />
                        </label>
                      ))}
                    </div>
                    <button
                      type="button"
                      onClick={handleConfirmVisualReport}
                      className="mt-3 min-h-[40px] rounded-xl bg-amber-600 px-4 text-xs font-semibold text-white hover:bg-amber-700"
                    >
                      {t.labs.confirmValuesBtn}
                    </button>
                  </div>
                </div>
              </section>
            )}

          {/* 2. Summary Tiles */}
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            <div className="mt-card rounded-2xl p-4">
              <p className="text-xs text-[var(--mt-fg-muted)]">{t.labs.paramsRead}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-[var(--mt-fg)]">
                {activeReport.parameters.length}
              </p>
            </div>
            <div className="mt-card rounded-2xl p-4">
              <p className="text-xs text-emerald-700 dark:text-emerald-300">{t.common.normal}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-emerald-700 dark:text-emerald-300">
                {normalCount}
              </p>
            </div>
            <div className="mt-card rounded-2xl p-4">
              <p className="text-xs text-orange-700 dark:text-orange-300">{t.labs.needAttention}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-orange-700 dark:text-orange-300">
                {attentionCount}
              </p>
            </div>
            <div className="mt-card rounded-2xl p-4">
              <p className="text-xs text-red-700 dark:text-red-300">{t.common.critical}</p>
              <p className="mt-1 text-2xl font-bold tabular-nums text-red-700 dark:text-red-300">
                {criticalParams.length}
              </p>
            </div>
          </div>

          {/* 3. Critical Alert or All-Normal Banner */}
          {criticalParams.length > 0 ? (
            <div
              role="alert"
              className="sticky top-2 sm:top-4 z-20 rounded-2xl border-2 border-red-600 bg-red-100 p-4 text-red-950 shadow-sm dark:border-red-500 dark:bg-red-950 dark:text-red-100"
            >
              {criticalParams.map((cp) => (
                <p key={cp.id} className="flex items-center gap-2 text-sm font-bold">
                  <AlertOctagon className="h-5 w-5 shrink-0" aria-hidden="true" />
                  <span>
                    {BIOMARKER_BY_ID[cp.id].text[prefs.language].name} ({formatLabValue(cp.value, cp.id)}{' '}
                    {cp.unit}) {t.labs.criticalBanner}
                  </span>
                </p>
              ))}
            </div>
          ) : (
            activeReport.parameters.length > 0 && attentionCount === 0 && (
              <div className="flex items-center gap-2.5 rounded-2xl border border-emerald-300 bg-emerald-50 p-4 text-sm font-medium text-emerald-900 dark:border-emerald-800 dark:bg-emerald-950/60 dark:text-emerald-100">
                <CheckCircle2 className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>{t.labs.allNormalBanner}</span>
              </div>
            )
          )}

          {/* AI Summary */}
          {enhancing ? (
            <div className="mt-card animate-pulse rounded-2xl p-5 space-y-2">
              <div className="h-4 w-1/3 rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3.5 w-full rounded bg-slate-200 dark:bg-slate-800" />
              <div className="h-3.5 w-5/6 rounded bg-slate-200 dark:bg-slate-800" />
            </div>
          ) : (
            activeReport.aiSummary && (
              <div className="mt-card rounded-2xl p-5">
                <p className="text-sm leading-relaxed text-[var(--mt-fg)]">
                  {activeReport.aiSummary}
                </p>
                {activeReport.aiFollowUpNote && (
                  <p className="mt-2 text-xs text-[var(--mt-fg-muted)]">
                    {activeReport.aiFollowUpNote}
                  </p>
                )}
              </div>
            )
          )}

          {/* 4. Reference Range Comparison Table */}
          <section className="mt-card overflow-hidden rounded-2xl">
            <div className="overflow-x-auto">
              <table className="w-full min-w-[640px] border-collapse text-left text-sm">
                <thead>
                  <tr className="border-b border-[var(--mt-border)] bg-[var(--mt-surface-muted)] text-xs font-semibold text-[var(--mt-fg-muted)]">
                    <th className="px-4 py-3">Test</th>
                    <th className="px-4 py-3">Your value</th>
                    <th className="px-4 py-3">Reference range</th>
                    <th className="px-4 py-3">Range bar</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--mt-border)]">
                  {activeReport.parameters.map((p) => {
                    const loc = BIOMARKER_BY_ID[p.id].text[prefs.language];
                    return (
                      <tr key={p.id} className="hover:bg-[var(--mt-surface-muted)]/60">
                        <td className="px-4 py-3.5 font-medium text-[var(--mt-fg)]">
                          <div>{loc.name}</div>
                          {p.needsCheck && (
                            <div className="mt-0.5 text-[11px] text-amber-700 dark:text-amber-300">
                              {p.checkReason || t.labs.checkOriginal}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums">
                          <span className="font-semibold text-[var(--mt-fg)]">
                            {formatLabValue(p.value, p.id)} {p.unit}
                          </span>
                          {p.convertedFrom && (
                            <div className="text-[11px] text-[var(--mt-fg-muted)]">
                              converted from {p.originalValue} {p.convertedFrom}
                            </div>
                          )}
                        </td>
                        <td className="px-4 py-3.5 tabular-nums text-[var(--mt-fg)]">
                          <div>{formatRangeLabel(p.refLow, p.refHigh, p.unit)}</div>
                          <div className="text-[11px] text-[var(--mt-fg-muted)]">
                            {p.rangeSource === 'report'
                              ? t.labs.rangeFromReport
                              : t.labs.standardRange}
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <RangeBar
                            value={p.value}
                            refLow={p.refLow}
                            refHigh={p.refHigh}
                            status={p.status}
                          />
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusChip status={p.status} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <p className="border-t border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-4 py-2.5 text-xs text-[var(--mt-fg-muted)]">
              {GLOSSARY_FOOTNOTE[prefs.language]}
            </p>
          </section>

          {/* Medicine <-> Lab Connection Insights */}
          <InsightsCard insights={insights} />

          {/* Multi-Report Conclusion + Trend Graph (when 2+ reports exist) */}
          {trends.length > 0 && activeTrend && (
            <section className="mt-card rounded-2xl p-5 space-y-5">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-base font-semibold text-[var(--mt-fg)]">
                    {t.labs.trendsTitle}
                  </h3>
                  {conclusion && (
                    <p className="text-xs text-[var(--mt-fg-muted)] tabular-nums">
                      Based on your past {conclusion.reportCount} reports ({conclusion.fromDate} →{' '}
                      {conclusion.toDate})
                    </p>
                  )}
                </div>
              </div>

              {conclusion && (
                <div className="rounded-2xl border border-[#0D8E86]/35 bg-gradient-to-br from-[#E5F3F3]/70 to-white dark:from-[#102F35]/70 dark:to-slate-900 p-4 space-y-3">
                  <div className="flex items-start gap-2.5">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-[#04686C] dark:text-[#7CE4E5]" aria-hidden="true" />
                    <div className="space-y-1">
                      <p className="text-xs font-extrabold uppercase tracking-wide text-[#04686C] dark:text-[#7CE4E5]">
                        Conclusion from Past {conclusion.reportCount} Reports
                      </p>
                      <p className="text-sm font-medium leading-relaxed text-[var(--mt-fg)]">
                        {conclusion.headline}
                      </p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-2.5 md:grid-cols-3">
                    <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 dark:border-emerald-900 dark:bg-emerald-950/40">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-emerald-800 dark:text-emerald-300">
                        Improved ({conclusion.improved.length})
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-emerald-950 dark:text-emerald-100">
                        {conclusion.improved.length > 0
                          ? conclusion.improved
                              .map((m) => {
                                const name = BIOMARKER_BY_ID[m.id].text[prefs.language].name;
                                return `${name} (${formatLabValue(m.previousValue, m.id)} → ${formatLabValue(m.latestValue, m.id)})`;
                              })
                              .join(', ')
                          : 'None shifted toward range in this window.'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-red-200 bg-red-50/70 p-3 dark:border-red-900 dark:bg-red-950/40">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-red-800 dark:text-red-300">
                        Needs Attention ({conclusion.worsened.length})
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-red-950 dark:text-red-100">
                        {conclusion.worsened.length > 0
                          ? conclusion.worsened
                              .map((m) => {
                                const name = BIOMARKER_BY_ID[m.id].text[prefs.language].name;
                                return `${name} (${formatLabValue(m.previousValue, m.id)} → ${formatLabValue(m.latestValue, m.id)})`;
                              })
                              .join(', ')
                          : 'No worsening markers detected.'}
                      </p>
                    </div>

                    <div className="rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface)] p-3">
                      <p className="text-[11px] font-bold uppercase tracking-wide text-[var(--mt-fg-muted)]">
                        Stable ({conclusion.stable.length})
                      </p>
                      <p className="mt-1 text-xs leading-relaxed text-[var(--mt-fg)]">
                        {conclusion.stable.length > 0
                          ? conclusion.stable
                              .map((m) => BIOMARKER_BY_ID[m.id].text[prefs.language].name)
                              .join(', ')
                          : 'All tracked markers shifted over this period.'}
                      </p>
                    </div>
                  </div>
                </div>
              )}

              {/* All-Biomarkers Comparative Health Change Overview Chart */}
              <div className="rounded-2xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)]/60 p-4 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h4 className="text-xs font-extrabold uppercase tracking-wide text-[var(--mt-fg)]">
                      All Test Values — Overall Change Overview (%)
                    </h4>
                    <p className="text-[11px] text-[var(--mt-fg-muted)]">
                      Green = improving toward healthy range · Red = needs doctor attention · Slate = stable
                    </p>
                  </div>
                </div>
                <div className="h-52 w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={trends.map((tr) => {
                        const first = tr.points[0]?.value ?? tr.previousValue;
                        const last = tr.points[tr.points.length - 1]?.value ?? tr.latestValue;
                        const pctChange = first > 0 ? Number((((last - first) / first) * 100).toFixed(1)) : 0;
                        const verdict = getHealthVerdict(tr.direction, tr.latestStatus);
                        return {
                          name: BIOMARKER_VISUALS[tr.id].shortLabel,
                          pctChange,
                          direction: tr.direction,
                          unit: tr.unit,
                          fromTo: `${formatLabValue(first, tr.id)} → ${formatLabValue(last, tr.id)} ${tr.unit}`,
                          verdictLabel: verdict.label,
                          fill:
                            tr.direction === 'better'
                              ? '#16A34A'
                              : tr.direction === 'worse'
                                ? '#DC2626'
                                : '#64748B',
                        };
                      })}
                      margin={{top: 10, right: 14, left: -12, bottom: 4}}
                    >
                      <CartesianGrid strokeDasharray="3 3" stroke="var(--mt-border)" vertical={false} />
                      <XAxis
                        dataKey="name"
                        tick={{fill: 'var(--mt-fg-muted)', fontSize: 10}}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tickFormatter={(v) => `${v}%`}
                        tick={{fill: 'var(--mt-fg-muted)', fontSize: 10}}
                        axisLine={false}
                        tickLine={false}
                      />
                      <ReferenceLine y={0} stroke="var(--mt-fg-muted)" strokeWidth={1.2} />
                      <Tooltip
                        formatter={(_val: unknown, _name: unknown, item: {payload?: {pctChange?: number; fromTo?: string; verdictLabel?: string}}) => {
                          const p = item?.payload;
                          if (!p) return ['', ''];
                          const sign = (p.pctChange ?? 0) > 0 ? '+' : '';
                          return [`${sign}${p.pctChange}% (${p.fromTo}) · ${p.verdictLabel}`, 'Change'];
                        }}
                        contentStyle={{
                          backgroundColor: 'var(--mt-surface)',
                          borderColor: 'var(--mt-border)',
                          borderRadius: '12px',
                          fontSize: '11px',
                          color: 'var(--mt-fg)',
                        }}
                      />
                      <Bar dataKey="pctChange" radius={[6, 6, 0, 0]} maxBarSize={36}>
                        {trends.map((tr) => (
                          <Cell
                            key={tr.id}
                            fill={
                              tr.direction === 'better'
                                ? '#16A34A'
                                : tr.direction === 'worse'
                                  ? '#DC2626'
                                  : '#64748B'
                            }
                          />
                        ))}
                      </Bar>
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              {/* Individual Color-Coded & Distinctly Structured Biomarker Cards */}
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {trends.map((tr) => {
                  const isSelected = activeTrend.id === tr.id;
                  const visual = BIOMARKER_VISUALS[tr.id];
                  const verdict = getHealthVerdict(tr.direction, tr.latestStatus);
                  const dirLabel =
                    tr.direction === 'better'
                      ? t.common.better
                      : tr.direction === 'worse'
                        ? t.common.worse
                        : t.common.stable;
                  const sign = tr.delta > 0 ? '+' : '';
                  const trail = tr.points
                    .slice(-4)
                    .map((pt) => formatLabValue(pt.value, tr.id))
                    .join(' → ');
                  return (
                    <button
                      key={tr.id}
                      type="button"
                      onClick={() => setSelectedTrendId(tr.id)}
                      style={{
                        borderColor: isSelected ? visual.color : visual.border,
                        backgroundColor: isSelected ? visual.softBg : undefined,
                      }}
                      className={`rounded-2xl border-2 p-3 text-left transition-all hover:-translate-y-0.5 ${
                        isSelected ? 'shadow-md' : 'bg-[var(--mt-surface)]'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 truncate text-xs font-bold text-[var(--mt-fg)]">
                          <span
                            className="h-2.5 w-2.5 shrink-0 rounded-full"
                            style={{backgroundColor: visual.color}}
                            aria-hidden="true"
                          />
                          <span className="truncate">
                            {BIOMARKER_BY_ID[tr.id].text[prefs.language].name}
                          </span>
                        </span>
                        <span
                          className="inline-flex items-center gap-0.5 text-[10px] font-bold shrink-0"
                          style={{color: verdict.color}}
                        >
                          {tr.delta > 0 ? (
                            <TrendingUp className="h-3 w-3" aria-hidden="true" />
                          ) : tr.delta < 0 ? (
                            <TrendingDown className="h-3 w-3" aria-hidden="true" />
                          ) : null}
                          {dirLabel}
                        </span>
                      </div>

                      <p className="mt-1 text-base font-extrabold tabular-nums text-[var(--mt-fg)]">
                        {formatLabValue(tr.latestValue, tr.id)}{' '}
                        <span className="text-[11px] font-medium text-[var(--mt-fg-muted)]">
                          {tr.unit} ({sign}
                          {tr.delta.toFixed(1).replace(/\.0$/, '')})
                        </span>
                      </p>

                      <p className="mt-0.5 truncate text-[10px] font-mono tabular-nums text-[var(--mt-fg-muted)]">
                        {trail}
                      </p>

                      <div className="mt-2 h-11 w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          {visual.chartType === 'bar' ? (
                            <BarChart data={tr.points}>
                              <Bar
                                dataKey="value"
                                fill={visual.color}
                                radius={[4, 4, 0, 0]}
                                maxBarSize={18}
                              />
                            </BarChart>
                          ) : visual.chartType === 'area' ? (
                            <AreaChart data={tr.points}>
                              <Area
                                type="monotone"
                                dataKey="value"
                                stroke={visual.color}
                                fill={visual.color}
                                fillOpacity={0.22}
                                strokeWidth={2}
                                dot={{r: 2.5, fill: visual.color}}
                              />
                            </AreaChart>
                          ) : (
                            <LineChart data={tr.points}>
                              <Line
                                type="monotone"
                                dataKey="value"
                                stroke={visual.color}
                                strokeWidth={2.5}
                                dot={{r: 3, fill: visual.color}}
                              />
                            </LineChart>
                          )}
                        </ResponsiveContainer>
                      </div>

                      <span
                        className={`mt-2 inline-block rounded-full border px-2 py-0.5 text-[10px] font-bold ${verdict.badgeClass}`}
                      >
                        {verdict.label}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Detailed Selected Biomarker Graph (adapts structure + color + reference band!) */}
              {(() => {
                const visual = BIOMARKER_VISUALS[activeTrend.id];
                const verdict = getHealthVerdict(activeTrend.direction, activeTrend.latestStatus);
                const chartLabel =
                  visual.chartType === 'bar'
                    ? 'Bar Trend'
                    : visual.chartType === 'area'
                      ? 'Area Trend'
                      : 'Line Trend';
                return (
                  <div
                    className="rounded-2xl border p-4 space-y-3"
                    style={{
                      borderColor: visual.border,
                      backgroundColor: visual.softBg,
                    }}
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3 w-3 rounded-full"
                            style={{backgroundColor: visual.color}}
                            aria-hidden="true"
                          />
                          <h4 className="text-sm font-extrabold text-[var(--mt-fg)]">
                            {BIOMARKER_BY_ID[activeTrend.id].text[prefs.language].name} — Detailed{' '}
                            {chartLabel} ({activeTrend.unit})
                          </h4>
                        </div>
                        <p className="mt-0.5 text-xs text-[var(--mt-fg-muted)]">
                          Normal healthy range:{' '}
                          <strong className="text-[var(--mt-fg)]">
                            {formatRangeLabel(activeTrend.refLow, activeTrend.refHigh, activeTrend.unit)}
                          </strong>{' '}
                          (shaded green zone)
                        </p>
                      </div>
                      <span
                        className={`rounded-full border px-3 py-1 text-xs font-bold ${verdict.badgeClass}`}
                      >
                        {verdict.label}
                      </span>
                    </div>

                    <div className="h-64 w-full rounded-xl bg-[var(--mt-surface)] p-2">
                      <ResponsiveContainer width="100%" height="100%">
                        {visual.chartType === 'bar' ? (
                          <BarChart
                            data={activeTrend.points}
                            margin={{top: 14, right: 18, left: 0, bottom: 4}}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--mt-border)" vertical={false} />
                            <XAxis
                              dataKey="date"
                              tick={{fill: 'var(--mt-fg-muted)', fontSize: 11}}
                              axisLine={false}
                              tickLine={false}
                            />
                            <YAxis
                              domain={['auto', 'auto']}
                              tick={{fill: 'var(--mt-fg-muted)', fontSize: 11}}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip
                              formatter={(val: unknown) => [`${String(val)} ${activeTrend.unit}`, BIOMARKER_BY_ID[activeTrend.id].text[prefs.language].name]}
                              contentStyle={{
                                backgroundColor: 'var(--mt-surface)',
                                borderColor: visual.color,
                                borderRadius: '12px',
                                fontSize: '12px',
                                color: 'var(--mt-fg)',
                              }}
                            />
                            {activeTrend.refLow !== null && activeTrend.refHigh !== null && (
                              <ReferenceArea
                                y1={activeTrend.refLow}
                                y2={activeTrend.refHigh}
                                fill="#10B981"
                                fillOpacity={0.14}
                              />
                            )}
                            {activeTrend.refHigh !== null && (
                              <ReferenceLine
                                y={activeTrend.refHigh}
                                stroke="#16A34A"
                                strokeDasharray="4 3"
                                label={{value: `Max ${Math.round(activeTrend.refHigh)}`, fill: '#15803D', fontSize: 10, position: 'insideTopRight'}}
                              />
                            )}
                            <Bar dataKey="value" fill={visual.color} radius={[8, 8, 0, 0]} maxBarSize={48} />
                          </BarChart>
                        ) : visual.chartType === 'area' ? (
                          <AreaChart
                            data={activeTrend.points}
                            margin={{top: 14, right: 18, left: 0, bottom: 4}}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--mt-border)" vertical={false} />
                            <XAxis
                              dataKey="date"
                              tick={{fill: 'var(--mt-fg-muted)', fontSize: 11}}
                              axisLine={false}
                              tickLine={false}
                            />
                            <YAxis
                              domain={['auto', 'auto']}
                              tick={{fill: 'var(--mt-fg-muted)', fontSize: 11}}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip
                              formatter={(val: unknown) => [`${String(val)} ${activeTrend.unit}`, BIOMARKER_BY_ID[activeTrend.id].text[prefs.language].name]}
                              contentStyle={{
                                backgroundColor: 'var(--mt-surface)',
                                borderColor: visual.color,
                                borderRadius: '12px',
                                fontSize: '12px',
                                color: 'var(--mt-fg)',
                              }}
                            />
                            {activeTrend.refLow !== null && activeTrend.refHigh !== null && (
                              <ReferenceArea
                                y1={activeTrend.refLow}
                                y2={activeTrend.refHigh}
                                fill="#10B981"
                                fillOpacity={0.14}
                              />
                            )}
                            {activeTrend.refLow !== null && (
                              <ReferenceLine
                                y={activeTrend.refLow}
                                stroke="#16A34A"
                                strokeDasharray="4 3"
                                label={{value: `Min ${activeTrend.refLow}`, fill: '#15803D', fontSize: 10, position: 'insideBottomRight'}}
                              />
                            )}
                            {activeTrend.refHigh !== null && (
                              <ReferenceLine
                                y={activeTrend.refHigh}
                                stroke="#16A34A"
                                strokeDasharray="4 3"
                                label={{value: `Max ${activeTrend.refHigh}`, fill: '#15803D', fontSize: 10, position: 'insideTopRight'}}
                              />
                            )}
                            <Area
                              type="monotone"
                              dataKey="value"
                              stroke={visual.color}
                              fill={visual.color}
                              fillOpacity={0.22}
                              strokeWidth={3}
                              dot={{r: 5, fill: visual.color}}
                            />
                          </AreaChart>
                        ) : (
                          <LineChart
                            data={activeTrend.points}
                            margin={{top: 14, right: 18, left: 0, bottom: 4}}
                          >
                            <CartesianGrid strokeDasharray="3 3" stroke="var(--mt-border)" vertical={false} />
                            <XAxis
                              dataKey="date"
                              tick={{fill: 'var(--mt-fg-muted)', fontSize: 11}}
                              axisLine={false}
                              tickLine={false}
                            />
                            <YAxis
                              domain={['auto', 'auto']}
                              tick={{fill: 'var(--mt-fg-muted)', fontSize: 11}}
                              axisLine={false}
                              tickLine={false}
                            />
                            <Tooltip
                              formatter={(val: unknown) => [`${String(val)} ${activeTrend.unit}`, BIOMARKER_BY_ID[activeTrend.id].text[prefs.language].name]}
                              contentStyle={{
                                backgroundColor: 'var(--mt-surface)',
                                borderColor: visual.color,
                                borderRadius: '12px',
                                fontSize: '12px',
                                color: 'var(--mt-fg)',
                              }}
                            />
                            {activeTrend.refLow !== null && activeTrend.refHigh !== null && (
                              <ReferenceArea
                                y1={activeTrend.refLow}
                                y2={activeTrend.refHigh}
                                fill="#10B981"
                                fillOpacity={0.14}
                              />
                            )}
                            {activeTrend.refHigh !== null && (
                              <ReferenceLine
                                y={activeTrend.refHigh}
                                stroke="#16A34A"
                                strokeDasharray="4 3"
                                label={{value: `Max ${activeTrend.refHigh}`, fill: '#15803D', fontSize: 10, position: 'insideTopRight'}}
                              />
                            )}
                            <Line
                              type="monotone"
                              dataKey="value"
                              stroke={visual.color}
                              strokeWidth={3}
                              dot={{r: 5.5, fill: visual.color}}
                              activeDot={{r: 7}}
                            />
                          </LineChart>
                        )}
                      </ResponsiveContainer>
                    </div>
                  </div>
                );
              })()}
            </section>
          )}

          {/* 5. Plain-Language Explanation Cards */}
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            {activeReport.parameters.map((p) => {
              const loc = BIOMARKER_BY_ID[p.id].text[prefs.language];
              const aiText = activeReport.aiItems?.[p.id];
              const cardText =
                aiText ||
                (p.status === 'Low'
                  ? loc.lowMeaning
                  : p.status === 'High' || p.status === 'Critical'
                    ? loc.highMeaning
                    : loc.indicates);

              return (
                <article key={p.id} className="mt-card flex flex-col justify-between rounded-2xl p-5">
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <h3 className="text-base font-semibold text-[var(--mt-fg)]">
                          {loc.name}
                        </h3>
                        <p className="text-sm font-bold tabular-nums text-[var(--mt-fg-muted)]">
                          {formatLabValue(p.value, p.id)} {p.unit}
                        </p>
                      </div>
                      <StatusChip status={p.status} />
                    </div>

                    <div className="mt-3 space-y-2.5 text-sm leading-relaxed text-[var(--mt-fg)]">
                      <div>
                        <p className="text-xs font-semibold text-[var(--mt-fg-muted)]">
                          {t.labs.whatIndicates}
                        </p>
                        <p className="mt-0.5">{aiText ? cardText : loc.indicates}</p>
                      </div>
                      {p.status !== 'Normal' && (
                        <div>
                          <p className="text-xs font-semibold text-[var(--mt-fg-muted)]">
                            {t.labs.whySeeDoctor}
                          </p>
                          <p className="mt-0.5">
                            {aiText ? loc.whySeeDoctor : `${cardText} ${loc.whySeeDoctor}`}
                          </p>
                        </div>
                      )}
                      <p className="text-xs text-[var(--mt-fg-muted)]">
                        {t.labs.lifestyleNote}: {loc.lifestyleNote}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-[var(--mt-border)] pt-3">
                    <p className="text-[11px] text-[var(--mt-fg-muted)]">
                      Educational info only — discuss with your doctor.
                    </p>
                    <ReadAloudButton
                      text={`${loc.name}: ${formatLabValue(p.value, p.id)} ${p.unit}. ${cardText}`}
                    />
                  </div>
                </article>
              );
            })}
          </div>

          {/* Collapsible Not recognised & Other values */}
          {activeReport.otherValues.length > 0 && (
            <section className="mt-card rounded-2xl p-5">
              <h3 className="text-sm font-semibold text-[var(--mt-fg)]">
                {t.labs.otherValues}
              </h3>
              <ul className="mt-2 divide-y divide-[var(--mt-border)] text-sm">
                {activeReport.otherValues.map((ov, i) => (
                  <li key={`${ov.name}_${i}`} className="flex justify-between py-2 tabular-nums">
                    <span>{ov.name}</span>
                    <span>
                      {ov.value} {ov.unit}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          )}

          {activeReport.unrecognisedLines.length > 0 && (
            <section className="mt-card overflow-hidden rounded-2xl">
              <button
                type="button"
                onClick={() => setShowUnrecognised((v) => !v)}
                className="flex min-h-[48px] w-full items-center justify-between px-5 text-sm font-semibold text-[var(--mt-fg)]"
              >
                <span>
                  {t.labs.notRecognised} ({activeReport.unrecognisedLines.length})
                </span>
                {showUnrecognised ? (
                  <ChevronUp className="h-4 w-4" aria-hidden="true" />
                ) : (
                  <ChevronDown className="h-4 w-4" aria-hidden="true" />
                )}
              </button>
              {showUnrecognised && (
                <ul className="divide-y divide-[var(--mt-border)] border-t border-[var(--mt-border)] px-5 pb-3 text-xs">
                  {activeReport.unrecognisedLines.map((u, i) => (
                    <li key={i} className="py-2">
                      <span className="font-mono text-[var(--mt-fg)]">{u.line}</span>
                      <span className="ml-2 text-[var(--mt-fg-muted)]">— {u.reason}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )}

          {/* 6. Ask about my report */}
          <section className="mt-card rounded-2xl p-5 space-y-4">
            <h3 className="text-base font-semibold text-[var(--mt-fg)]">{t.labs.askTitle}</h3>
            <div className="flex flex-wrap gap-2">
              {OFFLINE_FAQ_CHIPS.map((chip) => (
                <button
                  key={chip.id}
                  type="button"
                  onClick={() => {
                    appendLabQa(activeReport.id, {
                      id: `faq_${Date.now()}`,
                      question: chip.question[prefs.language],
                      answer: chip.answer[prefs.language],
                      source: 'faq',
                      timestamp: new Date().toISOString(),
                    });
                  }}
                  className="min-h-[38px] rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3 text-xs font-medium text-[var(--mt-fg)] transition-colors hover:border-[#0F8B8D]"
                >
                  {chip.question[prefs.language]}
                </button>
              ))}
            </div>

            {activeReport.qaHistory.length > 0 && (
              <div className="space-y-3 pt-1">
                {activeReport.qaHistory.map((qa) => (
                  <div
                    key={qa.id}
                    className="rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] p-3.5 text-sm"
                  >
                    <p className="font-semibold text-[var(--mt-fg)]">{qa.question}</p>
                    <p className="mt-1 leading-relaxed text-[var(--mt-fg)]">{qa.answer}</p>
                    <p className="mt-1 text-[11px] text-[var(--mt-fg-muted)]">
                      {qa.source === 'faq'
                        ? 'Glossary FAQ'
                        : qa.source === 'guard'
                          ? 'Safety response'
                          : qa.source === 'demo'
                            ? 'Demo cached response'
                            : 'AI-enhanced (Gemini)'}
                    </p>
                  </div>
                ))}
              </div>
            )}

            <form onSubmit={(e) => void handleAskSubmit(e)} className="flex gap-2">
              <input
                type="text"
                value={askText}
                onChange={(e) => setAskText(e.target.value)}
                placeholder={t.labs.askPlaceholder}
                className="min-h-[44px] flex-1 rounded-xl border border-[var(--mt-border)] bg-[var(--mt-surface-muted)] px-3.5 text-sm text-[var(--mt-fg)]"
              />
              <button
                type="submit"
                disabled={asking || !askText.trim()}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#0F8B8D] px-4 text-sm font-semibold text-white hover:bg-[#0B6E70] disabled:opacity-60"
              >
                <Send className="h-4 w-4" aria-hidden="true" />
                <span>{t.labs.askSend}</span>
              </button>
            </form>
          </section>
        </div>
      )}

      {/* 7. Report History */}
      {pd.labReports.length > 0 && (
        <section className="mt-card rounded-2xl p-5">
          <h3 className="mb-3 text-base font-semibold text-[var(--mt-fg)]">
            {t.labs.historyTitle}
          </h3>
          <ul className="divide-y divide-[var(--mt-border)]">
            {[...pd.labReports]
              .sort((a, b) => b.date.localeCompare(a.date))
              .map((rep) => (
                <li
                  key={rep.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3"
                >
                  <button
                    type="button"
                    onClick={() => setActiveLabReportId(rep.id)}
                    className="text-left hover:text-[#0F8B8D]"
                  >
                    <p
                      className={`text-sm font-semibold ${
                        activeReport?.id === rep.id
                          ? 'text-[#0F8B8D] dark:text-[#22B0B2]'
                          : 'text-[var(--mt-fg)]'
                      }`}
                    >
                      {rep.labName || t.tabs.labs}
                    </p>
                    <p className="text-xs tabular-nums text-[var(--mt-fg-muted)]">
                      {rep.date} · {rep.parameters.length} tests · {rep.engineLabel}
                    </p>
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteLabReport(rep.id)}
                    aria-label={`Delete report from ${rep.date}`}
                    className="flex h-10 w-10 items-center justify-center rounded-xl text-[var(--mt-fg-muted)] hover:bg-red-50 hover:text-red-700 dark:hover:bg-red-950/40"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </li>
              ))}
          </ul>
        </section>
      )}

      <CameraCaptureModal
        open={cameraOpen}
        onClose={() => setCameraOpen(false)}
        title="Scan Lab Report"
        mode="lab"
        demoMode={prefs.demoMode}
        onCaptureFile={(file) => void processVisualFile(file)}
        onUseDemoSample={() => void handleDemoVisualScan()}
      />
    </div>
  );
}
