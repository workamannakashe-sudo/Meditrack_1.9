# MediTrack Lite

A privacy-first personal health companion connecting **prescription schedules**, **daily dose adherence**, **plain-language clinical lab report explanations**, and a **printable one-page Doctor Visit Brief** on one unified timeline.

Built with React, TypeScript, Tailwind CSS, Zustand, Recharts, Zod, date-fns, Vitest, Vite PWA, and an Express server proxy for optional Gemini AI enhancement.

## Quick Start

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Run tests with:

```bash
npm test
```

## Download Android App (APK)

Users can download **MediTrack Lite v2.0** directly from **Settings → Install App & Android APK** in the app, or from the static bundle path:

- File: [`public/downloads/MediTrack-Lite-v2.0.apk`](public/downloads/MediTrack-Lite-v2.0.apk) (`4.3 MB`, served at `/downloads/MediTrack-Lite-v2.0.apk`)

## Gemini AI Configuration

MediTrack Lite works **100% offline** using its deterministic rules engine (`src/lib/labEngine.ts` + `src/lib/glossary.ts`).

For live AI enhancement in **Real Mode**, set `GEMINI_API_KEY` in the server environment secrets (`.env.example` shows the required variable name). All live AI calls route securely through Express server endpoints (`/api/gemini/*`) using `@google/genai` (`ai.interactions.create` with `store: false`).

## Demo Mode

**Demo Mode** is enabled by default on first launch:
- Loads **Ravi Deshmukh (58, Male, English)** with 4 prescriptions started 6 days ago, ~77% 7-day dose adherence (missed doses clustered on Metformin Night with reason `"Forgot"`), and **4 chronological lab reports** (day −90, −60, −30, and today) showing progressive improving glucose/HbA1c/cholesterol, declining hemoglobin, and stable platelets.
- Automatically opens a responsive, keyboard-navigable **6-slide Feature Walkthrough** whenever Demo Mode is turned ON (explaining what each screen does and what it tells the user).
- Returns **pre-written cached AI responses** and sample camera scans locally with **zero network calls** in Demo Mode.
- Stored separately in `mt_demo_*` vs `mt_real_*` localStorage keys—switching modes never deletes either dataset.
- Reset anytime via **Settings → Reset demo data**.

## Requirement → Feature → File Mapping

| Requirement | Feature | Primary Files |
|---|---|---|
| Prescription Schedule Builder | 30-medicine autocomplete, Zod validation, pause/resume/edit/delete, low stock, completed tags, **live camera prescription scan with `prescriptionDate` anchoring** | `src/pages/SchedulePage.tsx`, `src/components/CameraCaptureModal.tsx`, `src/lib/glossary.ts` |
| Interactive Dose Adherence | Morning/Afternoon/Night slots, Taken/Missed + undo, safety sheet, streak, **explicit Daily `Today: X%` + toggleable 7-Day ring**, catch-up reminders & snooze | `src/pages/TodayPage.tsx`, `src/lib/doses.ts`, `src/App.tsx`, `src/components/AlarmModal.tsx` |
| Report Ingestion | Paste text, `.txt`/`.csv` (≤200KB), PNG/JPG/PDF (≤10MB), **live camera scan**, date-scoped report switcher | `src/pages/LabReportPage.tsx`, `src/components/CameraCaptureModal.tsx` |
| Offline Rules & Unit Conversion | Alias priority, decimal comma, `245000`/`2.45 lakh` platelets, `mmol/L`, IFCC HbA1c, report ranges | `src/lib/labEngine.ts` |
| Plain-Language Glossary | 12 biomarkers in English, Hindi, and Marathi with 6 offline FAQ chips | `src/lib/glossary.ts` |
| Dual-Level AI & Hallucination Guard | Server proxy (`/api/gemini/*`), 1% value check, strip ungrounded numbers, block dosage advice | `server.ts`, `src/lib/llm.ts`, `src/lib/guard.ts` |
| Detailed Trends & Conclusion | **Past 3–4 report conclusion** (Improved / Needs Attention / Stable), **distinct color-coded Area/Bar/Line charts per biomarker**, comparative `%` change overview chart | `src/lib/insights.ts`, `src/lib/biomarkerVisuals.ts`, `src/pages/LabReportPage.tsx` |
| Unified Timeline | Chronological feed, filters, date range, weekly adherence strip, manual notes | `src/pages/TimelinePage.tsx`, `src/lib/timeline.ts` |
| Signature Feature: Doctor Visit Brief | Print-ready A4 preview, trend arrows, adherence pattern, 4–8 questions, WhatsApp copy & share | `src/pages/DoctorBriefPage.tsx`, `src/lib/brief.ts` |
| Demo Mode Walkthrough | Auto-opens responsive 6-slide feature guide explaining what each feature does & tells you | `src/components/GuidedTour.tsx` |
| Multilingual & Accessibility | EN / हिन्दी / मराठी UI + glossary, 100%/125%/150% text scale, high contrast, Read Aloud, phone/tablet/desktop layout | `src/lib/i18n.ts`, `src/components/ReadAloudButton.tsx` |
| Data Ownership & Caregiver Profiles | Separate family profiles, JSON export/import (Zod), delete all, `.ics` calendar reminders, PWA | `src/pages/SettingsPage.tsx`, `src/lib/storage.ts`, `src/lib/notifications.ts` |

## Signature Feature: Doctor Visit Brief

- **What it is:** A one-page, print-ready A4 summary generated straight from the user's medicines, dose adherence, lab trends, and personal concerns—shareable via Print/PDF, WhatsApp text, or Web Share API.
- **Who it helps:** Patients managing multiple prescriptions and family caregivers, especially older adults who juggle several medicines and lab sheets.
- **Why it was built:** Doctor appointments are short and people easily forget what to say. Tracking doses and labs only matters when it changes the clinical conversation.

## Beyond-the-Brief Features

| Feature | Value |
|---|---|
| Medicine ↔ Lab Connection Insights | Connects high HbA1c/LDL or low Hemoglobin directly to adherence/missing supplements as safe conversation prompts |
| Lab Trends with Shaded Normal Band | Shows sparklines, deltas, and Better/Worse/Stable status across reports |
| Refill & Low-Stock Alerts | Calculates days of pills left and offers 1-tap WhatsApp refill messages |
| Caregiver Family Profiles | Completely separate datasets per family member plus a weekly summary |
| Prescription Photo Draft Scan | Extracts editable medicine drafts that must be confirmed by the user (never auto-saved) |
| Installable Offline PWA | Web App Manifest + service worker precaching for reliable offline access |

## Standard Reference Ranges

| Biomarker | Unit | Standard adult range | Critical |
|---|---|---|---|
| Fasting Glucose | mg/dL | 70–99 | <54 or ≥300 |
| HbA1c | % | 4.0–5.6 | ≥10 |
| Total Cholesterol | mg/dL | <200 | ≥300 |
| LDL Cholesterol | mg/dL | <130 | ≥190 |
| HDL Cholesterol | mg/dL | M ≥40, F ≥50 | none |
| Triglycerides | mg/dL | <150 | ≥500 |
| Hemoglobin | g/dL | M 13.0–17.5, F 12.0–15.5 | <7 or >20 |
| Platelets | ×10³/µL | 150–450 | <50 or >1000 |
| WBC | ×10³/µL | 4.0–11.0 | <2 or >30 |
| Serum Creatinine | mg/dL | M 0.7–1.3, F 0.6–1.1 | ≥4 |
| TSH | mIU/L | 0.4–4.0 | ≥20 |
| Vitamin D (25-OH) | ng/mL | 30–100 | <10 |

> *Disclaimer: MediTrack Lite is for education and personal organisation only. It does not diagnose, treat or replace advice from a qualified doctor. Reference ranges vary by lab, age and sex. Your lab's range on the report takes priority. In an emergency, call your local emergency number.*

## Safety Design (Hallucination Guard)

- **Rules always decide status:** AI never sets `Normal`/`Low`/`High`/`Critical`.
- **1% cross-check:** Any Level 2 extracted value disagreeing with the rules engine or missing from source text is flagged **Check original report**, and the rules value wins.
- **Number grounding:** Any explanation sentence containing a number not matching parsed values or reference bounds is dropped automatically.
- **Dosage-advice blocker:** Unsafe phrases (`"increase your dose"`, `"stop taking"`, etc.) are replaced with `"Please ask your doctor or pharmacist about your medicines."`
- **Visual review gate:** Image/PDF uploads remain flagged **Check original report** until the user confirms values in the editable review table.

## Known Limitations

- **Reminders require an open tab or installed PWA window:** Standard web `Notification` timers do not fire when the browser is fully closed.
- **Server-managed Gemini key:** In this deployment, live AI uses the server environment `GEMINI_API_KEY` via `/api/gemini/*` rather than a browser-entered `sessionStorage` key so credentials never live in the client.
- **Browser storage:** Data lives locally in `localStorage` per browser/device; use JSON Export/Import to move across devices.

## Future Scope (Remaining 75%)

- Encrypted cloud sync with multi-device caregiver notifications (Web Push).
- ABDM / FHIR health record interoperability and barcode pill bottle scanning.
- Voice-first dose check-in and regional language audio summaries.
- Direct clinician share links with expiring read-only tokens.

## 2-Minute Demo Script

1. Open **Today** in **Demo Mode** (banner visible, zero network calls). Show Ravi Deshmukh's ring, next-dose countdown, and Metformin low-stock alert.
2. Mark a Night dose **Taken**, then tap **Missed** on another to show the safety sheet and `"Side effects"` notice.
3. Open **Lab Report** → click **Analyze Lab Report** on the pre-filled report. Watch instant **Rule-based** rendering upgrade to **AI-enhanced (Gemini) + Verified by rules**.
4. Highlight the **Medicine ↔ Lab Connections** card (Metformin adherence linked to HbA1c) and **Lab trends** (Hemoglobin Normal→Low marked **Worse**, Glucose/HbA1c **Better**).
5. Switch language to **हिन्दी / मराठी** in the header and watch visible explanations update immediately.
6. Open **Timeline** to show doses, meds, and reports on one feed.
7. Open **Doctor Brief** → show live A4 preview with trend arrows, Metformin-Night pattern, and personalized questions → click **Copy as text** and **Print / Save as PDF**.

## Judging Checklist

- Prescription schedule with autocomplete & validation → **Schedule tab → Add medicine**
- Interactive dose adherence & missed-dose safety sheet → **Today tab → Taken / Missed**
- Offline lab parsing, unit conversion & critical alert → **Lab Report tab**
- Hallucination guard & verification badges → **Lab Report tab** (verified by `src/__tests__/guard.test.ts`)
- Unified timeline linking meds, doses & labs → **Timeline tab**
- Signature Doctor Visit Brief & WhatsApp copy → **Doctor Brief tab**
- Multilingual EN/HI/MR + accessibility (125%/150%, high contrast, read aloud) → **Header & Settings tab**
- Caregiver profiles, reminders & JSON export/import → **Settings tab**
