# MediTrack Lite — Judging Checklist (v2.0)

| Requirement | Exact Page & Control | Implementing File(s) |
|---|---|---|
| Prescription Schedule Builder | Sidebar → **Medicine Schedule** → Add / Edit / Pause / Delete / Camera scan | `src/pages/SchedulePage.tsx`, `src/components/CameraCaptureModal.tsx`, `src/lib/doses.ts` |
| Interactive Dose Adherence + Daily % | **Home** → Progress ring, Today's Medicines, Daily Dose Checklist, symptom check-in | `src/pages/TodayPage.tsx`, `src/components/ProgressRing.tsx` |
| Report Ingestion (Paste / Upload / Camera) | **Lab Reports** → Paste box, `.txt`/`.csv`, PNG/JPG/PDF, or live camera scan | `src/pages/LabReportPage.tsx`, `src/components/CameraCaptureModal.tsx` |
| Reference Range Comparison | **Lab Reports** → Summary tiles, range bars, trend charts, status chips | `src/components/RangeBar.tsx`, `src/components/StatusChip.tsx`, `src/lib/biomarkerVisuals.ts` |
| Plain-Language Explanations + Disclaimer | **Lab Reports** cards & permanent bottom disclaimer bar | `src/lib/glossary.ts`, `src/components/Disclaimer.tsx` |
| Unified Health Timeline | **Home** preview & **Health Timeline** page | `src/pages/TimelinePage.tsx`, `src/lib/timeline.ts` |
| Analyze Lab Report Action | **Lab Reports** → **Analyze Lab Report** button | `src/pages/LabReportPage.tsx`, `src/lib/labEngine.ts` |
| Level 1 (Offline Pattern Matching + Glossary) | Works in Demo Mode or offline with zero network calls | `src/lib/labEngine.ts`, `src/lib/glossary.ts` |
| Level 2 (Server-Side AI Explanation) | Express & Vercel `/api/gemini/*` proxy with hallucination guard | `server.ts`, `api/`, `src/lib/llm.ts`, `src/lib/guard.ts` |
| **Signature Feature: Doctor Visit Brief** | **Doctor Visit Brief** → Print A4 / Copy as text / Share / Save to timeline | `src/pages/DoctorBriefPage.tsx`, `src/lib/brief.ts` |
| **Installable PWA & Android APK** | **Settings → Install App & Android APK** & **Help & Support** modal | `public/downloads/MediTrack-Lite-v2.0.apk`, `src/pages/SettingsPage.tsx`, `src/components/PWAInstallButton.tsx` |

## Beyond the Brief
- **In-app dose alarm sheet** with gentle WebAudio chime, 5/10/30 min snooze, and **Test alarm now** helper (`src/components/AlarmModal.tsx`, `src/lib/notifications.ts`).
- **Caregiver WhatsApp escalation** generating prefilled `wa.me` links without auto-sending (`src/lib/caregiver.ts`).
- **Calendar `.ics` export** with recurring `VALARM` reminders (`src/lib/ics.ts`).
- **Multilingual EN / हिन्दी / मराठी** + `A- / A / A+` elder-friendly text scale + high contrast + SpeechSynthesis read-aloud (`src/lib/i18n.ts`, `src/components/ReadAloudButton.tsx`).
- **Guided 6-slide Walkthrough, Onboarding & Help modal** (`src/components/GuidedTour.tsx`, `src/components/OnboardingModal.tsx`, `src/components/HelpSupportModal.tsx`).
- **Direct Android APK distribution** bundled in `public/downloads/` with Workbox bypass and proper APK download headers (`vite.config.ts`, `vercel.json`, `server.ts`).

## Safety Design
- Deterministic rules engine **always** decides lab status (`Normal / Low / High / Critical`).
- Hallucination guard enforces a 1% numeric cross-check against parsed source values, strips ungrounded numbers, and blocks dosage-change advice.
- Missed-dose safety sheet explicitly warns never to double the next dose.
- Permanent educational non-diagnostic disclaimer on every page and printed brief.
