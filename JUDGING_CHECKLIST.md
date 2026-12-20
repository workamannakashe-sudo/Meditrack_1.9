# MediTrack Lite — Judging Checklist (v5.0)

| Requirement | Exact Page & Control | Implementing File(s) |
|---|---|---|
| Prescription Schedule Builder | Sidebar → **Medicine Schedule** → Add/Edit/Pause/Delete | `src/pages/SchedulePage.tsx`, `src/lib/doses.ts` |
| Interactive Dose Adherence + Daily % | **Home** → Progress ring, Today's Medicines, Daily Dose Checklist, symptom check-in | `src/pages/TodayPage.tsx`, `src/components/ProgressRing.tsx` |
| Report Ingestion (Paste / Upload) | **Lab Reports** → Paste box or `.txt`/`.csv` upload | `src/pages/LabReportPage.tsx` |
| Reference Range Comparison | **Lab Reports** → Summary tiles, range bars, status chips | `src/components/RangeBar.tsx`, `src/components/StatusChip.tsx` |
| Plain-Language Explanations + Disclaimer | **Lab Reports** cards & permanent bottom disclaimer bar | `src/lib/glossary.ts`, `src/components/Disclaimer.tsx` |
| Unified Health Timeline | **Home** preview & **Health Timeline** page | `src/pages/TimelinePage.tsx`, `src/lib/timeline.ts` |
| Analyze Lab Report Action | **Lab Reports** → **Analyze Lab Report** button | `src/pages/LabReportPage.tsx`, `src/lib/labEngine.ts` |
| Level 1 (Offline Pattern Matching + Glossary) | Works with Demo Mode or offline with zero network calls | `src/lib/labEngine.ts`, `src/lib/glossary.ts` |
| Level 2 (Server-Side AI Explanation) | Server-side `/api/gemini/*` proxy with hallucination guard | `server.ts`, `src/lib/llm.ts`, `src/lib/guard.ts` |
| **Signature Feature: Doctor Visit Brief** | **Doctor Visit Brief** → Print A4 / Copy as text / Save to timeline | `src/pages/DoctorBriefPage.tsx`, `src/lib/brief.ts` |

## Beyond the Brief
- **In-app dose alarm sheet** with gentle WebAudio chime, 5/10/30 min snooze, and **Test alarm now** helper (`src/components/AlarmModal.tsx`, `src/lib/notifications.ts`).
- **Caregiver WhatsApp escalation** generating prefilled `wa.me` links without auto-sending (`src/lib/caregiver.ts`).
- **Calendar `.ics` export** with recurring `VALARM` reminders (`src/lib/ics.ts`).
- **Multilingual EN / हिन्दी / मराठी** + `A- / A / A+` elder-friendly text scale + high contrast + SpeechSynthesis read-aloud (`src/lib/i18n.ts`, `src/components/Disclaimer.tsx`).
- **Guided 5-step Tour & Help modal** (`src/components/GuidedTour.tsx`, `src/components/HelpSupportModal.tsx`).

## Safety Design
- Deterministic rules engine **always** decides lab status (`Normal / Low / High / Critical`).
- Hallucination guard cross-checks AI values against parsed source values and blocks dosage-change advice.
- Missed-dose safety sheet explicitly warns never to double the next dose.
- Permanent educational non-diagnostic disclaimer on every page and brief.
