import {buildDoctorBriefData} from './brief';
import {sanitizeWhatsAppNumber} from './caregiver';
import {
  computePeriodAdherence,
  getLocalOffsetDateKey,
  getRefillDaysLeft,
  isLowStock,
  toLocalDateKey,
} from './doses';
import {BIOMARKER_BY_ID, formatRangeLabel} from './glossary';
import {getMealLabel, getTimingLabel} from './i18n';
import {formatLabValue} from './labEngine';
import type {LabReport, Language, ProfileData} from '../types';

export type ShareReportRange = '7d' | '30d' | '90d' | 'all';

export interface ShareReportSections {
  labs: boolean;
  medicines: boolean;
  adherence: boolean;
  notes: boolean;
  questions: boolean;
}

export const DEFAULT_SHARE_SECTIONS: ShareReportSections = {
  labs: true,
  medicines: true,
  adherence: true,
  notes: true,
  questions: true,
};

function getRangeCutoffDate(range: ShareReportRange, today: Date): string {
  if (range === 'all') return '0000-01-01';
  const days = range === '7d' ? 7 : range === '30d' ? 30 : 90;
  return getLocalOffsetDateKey(-days, today);
}

function getRangeLabel(range: ShareReportRange): string {
  if (range === '7d') return 'Last 7 Days';
  if (range === '30d') return 'Last 30 Days';
  if (range === '90d') return 'Last 3 Months';
  return 'All Time';
}

function escapeHtml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function buildWhatsAppShareUrl(phone: string | undefined, message: string): string {
  const digits = sanitizeWhatsAppNumber(phone);
  const encoded = encodeURIComponent(message);
  return digits.length >= 8
    ? `https://wa.me/${digits}?text=${encoded}`
    : `https://wa.me/?text=${encoded}`;
}

export function buildSingleLabWhatsAppText(
  patientName: string,
  report: LabReport,
  lang: Language = 'en',
): string {
  const lines: string[] = [
    `*MediTrack Lite — Lab Report*`,
    `Patient: ${patientName}`,
    `Lab: ${report.labName || 'Lab Report'} · Date: ${report.date}`,
    '',
  ];

  if (report.parameters.length > 0) {
    lines.push('*Results:*');
    for (const p of report.parameters) {
      const name = BIOMARKER_BY_ID[p.id].text[lang].name;
      lines.push(`• ${name}: ${formatLabValue(p.value, p.id)} ${p.unit} (${p.status})`);
    }
  } else if (report.otherValues.length > 0) {
    lines.push('*Values:*');
    for (const o of report.otherValues.slice(0, 12)) {
      lines.push(`• ${o.name}: ${o.value} ${o.unit}`);
    }
  }

  if (report.aiSummary) {
    lines.push('', `*Summary:* ${report.aiSummary}`);
  }

  lines.push('', '_Educational summary only — please review with your doctor._');
  return lines.join('\n');
}

export function buildShareReportText(
  pd: ProfileData,
  range: ShareReportRange,
  sections: ShareReportSections,
  lang: Language = 'en',
  now: Date = new Date(),
): string {
  const todayKey = toLocalDateKey(now);
  const cutoff = getRangeCutoffDate(range, now);
  const rangeLabel = getRangeLabel(range);
  const periodDays: 7 | 30 = range === '7d' ? 7 : 30;
  const brief = buildDoctorBriefData(
    pd.profile,
    pd.medicines,
    pd.doseLogs,
    pd.labReports,
    periodDays,
    todayKey,
    now,
  );

  const lines: string[] = [
    `*MediTrack Lite — Health Report (${rangeLabel})*`,
    `Patient: ${pd.profile.name} (Age ${pd.profile.age}${pd.profile.phone ? ` · ${pd.profile.phone}` : ''})`,
    `Generated: ${todayKey}`,
  ];

  if (sections.adherence) {
    const daysNum = range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : 365;
    const stats = computePeriodAdherence(pd.medicines, pd.doseLogs, daysNum, now, false);
    lines.push('', `*Adherence (${rangeLabel}):* ${stats.overallPercent}% (${stats.totalTaken}/${stats.totalScheduled} taken, ${stats.totalMissed} missed)`);
    if (brief.topMissedPattern) {
      lines.push(
        `• Most missed: ${brief.topMissedPattern.medicineName} (${getTimingLabel(brief.topMissedPattern.timing, lang)}) — ${brief.topMissedPattern.missedCount}×`,
      );
    }
    if (brief.topReason) {
      lines.push(`• Common reason: ${brief.topReason.reason}`);
    }
  }

  if (sections.medicines) {
    const activeMeds = pd.medicines.filter((m) => m.status === 'active');
    lines.push('', `*Active Medicines (${activeMeds.length}):*`);
    if (activeMeds.length === 0) {
      lines.push('• None listed');
    } else {
      for (const m of activeMeds) {
        const timings = m.timings.map((tm) => getTimingLabel(tm, lang)).join(', ');
        const stockText =
          m.pillsInStock !== undefined
            ? ` · Stock: ${getRefillDaysLeft(m) ?? 0}d${isLowStock(m) ? ' (Low)' : ''}`
            : '';
        lines.push(`• ${m.name} ${m.dosage} — ${timings} (${getMealLabel(m.mealRelation, lang)})${stockText}`);
      }
    }
  }

  if (sections.labs) {
    const filteredLabs = [...pd.labReports]
      .filter((r) => r.date >= cutoff)
      .sort((a, b) => b.date.localeCompare(a.date));
    lines.push('', `*Lab Reports (${filteredLabs.length}):*`);
    if (filteredLabs.length === 0) {
      lines.push('• No lab reports in this range');
    } else {
      for (const r of filteredLabs.slice(0, 5)) {
        lines.push(`_Report: ${r.date}${r.labName ? ` — ${r.labName}` : ''}_`);
        for (const p of r.parameters) {
          const name = BIOMARKER_BY_ID[p.id].text[lang].name;
          lines.push(`  • ${name}: ${formatLabValue(p.value, p.id)} ${p.unit} (${p.status})`);
        }
      }
    }
  }

  if (sections.notes) {
    const notes = pd.manualNotes
      .filter((n) => n.date >= cutoff)
      .sort((a, b) => b.date.localeCompare(a.date));
    const hasDraft = pd.draftSymptomsNotes.trim().length > 0;
    if (notes.length > 0 || hasDraft) {
      lines.push('', '*Symptoms & Personal Notes:*');
      if (hasDraft) {
        lines.push(`• Current concerns: ${pd.draftSymptomsNotes.trim()}`);
      }
      for (const n of notes.slice(0, 10)) {
        lines.push(`• ${n.date}: ${n.text}`);
      }
    }
  }

  if (sections.questions && brief.questions.length > 0) {
    lines.push('', '*Questions for Your Doctor:*');
    for (const q of brief.questions.slice(0, 6)) {
      lines.push(`• ${q}`);
    }
  }

  lines.push('', '_Shared via MediTrack Lite · For educational review with a doctor._');
  return lines.join('\n');
}

export function buildShareReportHtml(
  pd: ProfileData,
  range: ShareReportRange,
  sections: ShareReportSections,
  lang: Language = 'en',
  now: Date = new Date(),
): string {
  const todayKey = toLocalDateKey(now);
  const cutoff = getRangeCutoffDate(range, now);
  const rangeLabel = getRangeLabel(range);
  const periodDays: 7 | 30 = range === '7d' ? 7 : 30;
  const brief = buildDoctorBriefData(
    pd.profile,
    pd.medicines,
    pd.doseLogs,
    pd.labReports,
    periodDays,
    todayKey,
    now,
  );

  const blocks: string[] = [];

  if (sections.adherence) {
    const daysNum = range === '7d' ? 7 : range === '30d' ? 30 : range === '90d' ? 90 : 365;
    const stats = computePeriodAdherence(pd.medicines, pd.doseLogs, daysNum, now, false);
    blocks.push(`
      <section>
        <h2>Adherence Summary (${escapeHtml(rangeLabel)})</h2>
        <p><strong>${stats.overallPercent}%</strong> — ${stats.totalTaken} of ${stats.totalScheduled} doses taken (${stats.totalMissed} missed).</p>
        ${brief.topMissedPattern ? `<p>Most missed: ${escapeHtml(brief.topMissedPattern.medicineName)} (${escapeHtml(getTimingLabel(brief.topMissedPattern.timing, lang))}) — ${brief.topMissedPattern.missedCount} times.</p>` : ''}
        ${brief.topReason ? `<p>Common reason: ${escapeHtml(brief.topReason.reason)}.</p>` : ''}
      </section>
    `);
  }

  if (sections.medicines) {
    const activeMeds = pd.medicines.filter((m) => m.status === 'active');
    const rows = activeMeds
      .map((m) => {
        const timings = m.timings.map((tm) => getTimingLabel(tm, lang)).join(', ');
        const stock = m.pillsInStock !== undefined ? `${getRefillDaysLeft(m) ?? 0}d` : '—';
        return `<tr><td>${escapeHtml(m.name)}</td><td>${escapeHtml(m.dosage)}</td><td>${escapeHtml(timings)}</td><td>${escapeHtml(getMealLabel(m.mealRelation, lang))}</td><td>${escapeHtml(stock)}</td></tr>`;
      })
      .join('');
    blocks.push(`
      <section>
        <h2>Active Medicines (${activeMeds.length})</h2>
        ${
          activeMeds.length === 0
            ? '<p>No active medicines listed.</p>'
            : `<table><thead><tr><th>Medicine</th><th>Dosage</th><th>Timing</th><th>Meal</th><th>Stock</th></tr></thead><tbody>${rows}</tbody></table>`
        }
      </section>
    `);
  }

  if (sections.labs) {
    const filteredLabs = [...pd.labReports]
      .filter((r) => r.date >= cutoff)
      .sort((a, b) => b.date.localeCompare(a.date));
    if (filteredLabs.length === 0) {
      blocks.push(`<section><h2>Lab Reports</h2><p>No lab reports in this range.</p></section>`);
    } else {
      const labHtml = filteredLabs
        .slice(0, 6)
        .map((r) => {
          const rows = r.parameters
            .map((p) => {
              const name = BIOMARKER_BY_ID[p.id].text[lang].name;
              const rangeStr = formatRangeLabel(p.refLow, p.refHigh, p.unit);
              const color =
                p.status === 'Critical'
                  ? '#b91c1c'
                  : p.status === 'High'
                    ? '#c2410c'
                    : p.status === 'Low'
                      ? '#1d4ed8'
                      : '#047857';
              return `<tr><td>${escapeHtml(name)}</td><td><strong>${escapeHtml(formatLabValue(p.value, p.id))} ${escapeHtml(p.unit)}</strong></td><td>${escapeHtml(rangeStr)}</td><td style="color:${color};font-weight:700">${escapeHtml(p.status)}</td></tr>`;
            })
            .join('');
          return `<h3>${escapeHtml(r.date)} — ${escapeHtml(r.labName || 'Lab Report')}</h3><table><thead><tr><th>Test</th><th>Value</th><th>Reference</th><th>Status</th></tr></thead><tbody>${rows}</tbody></table>`;
        })
        .join('');
      blocks.push(`<section><h2>Lab Reports &amp; Trends (${filteredLabs.length})</h2>${labHtml}</section>`);
    }
  }

  if (sections.notes) {
    const notes = pd.manualNotes
      .filter((n) => n.date >= cutoff)
      .sort((a, b) => b.date.localeCompare(a.date));
    const items: string[] = [];
    if (pd.draftSymptomsNotes.trim()) {
      items.push(`<li><strong>Current concerns:</strong> ${escapeHtml(pd.draftSymptomsNotes.trim())}</li>`);
    }
    for (const n of notes.slice(0, 12)) {
      items.push(`<li><strong>${escapeHtml(n.date)}:</strong> ${escapeHtml(n.text)}</li>`);
    }
    if (items.length > 0) {
      blocks.push(`<section><h2>Symptoms &amp; Personal Notes</h2><ul>${items.join('')}</ul></section>`);
    }
  }

  if (sections.questions && brief.questions.length > 0) {
    const items = brief.questions.slice(0, 8).map((q) => `<li>${escapeHtml(q)}</li>`).join('');
    blocks.push(`<section><h2>Questions to Ask Your Doctor</h2><ul>${items}</ul></section>`);
  }

  return `<!doctype html>
<html lang="${escapeHtml(lang)}">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width,initial-scale=1" />
<title>MediTrack Lite Report — ${escapeHtml(pd.profile.name)}</title>
<style>
  body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;max-width:820px;margin:24px auto;padding:0 16px;color:#0f172a;line-height:1.5}
  header{border-bottom:3px solid #0F8B8D;padding-bottom:12px;margin-bottom:20px}
  h1{margin:0;font-size:24px;color:#04686C}
  h2{font-size:16px;margin:22px 0 8px;color:#04686C;border-bottom:1px solid #e2e8f0;padding-bottom:4px}
  h3{font-size:13px;margin:12px 0 6px;color:#334155}
  table{width:100%;border-collapse:collapse;font-size:13px;margin-bottom:12px}
  th,td{border:1px solid #cbd5e1;padding:6px 8px;text-align:left}
  th{background:#f1f5f9;font-weight:600}
  ul{padding-left:20px;font-size:13px}
  footer{margin-top:28px;font-size:12px;color:#64748b;border-top:1px solid #e2e8f0;padding-top:10px}
</style>
</head>
<body>
<header>
  <h1>${escapeHtml(pd.profile.name)} — MediTrack Lite Report</h1>
  <p style="margin:4px 0 0;font-size:13px;color:#475569">
    Age ${pd.profile.age} · ${escapeHtml(pd.profile.sex)}${pd.profile.phone ? ` · ${escapeHtml(pd.profile.phone)}` : ''} · Range: ${escapeHtml(rangeLabel)} · Generated: ${escapeHtml(todayKey)}
  </p>
</header>
${blocks.join('\n')}
<footer>Generated by MediTrack Lite. Educational summary only — please review all results and medications with your doctor.</footer>
</body>
</html>`;
}
