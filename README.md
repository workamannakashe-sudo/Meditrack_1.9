# MediTrack Lite (v2.0)

A privacy-first, offline-capable personal health companion that connects **prescription schedules**, **daily dose adherence**, **plain-language clinical lab report explanations**, and a **printable one-page Doctor Visit Brief** on one unified timeline.

Available as a responsive **web application**, an installable **offline PWA**, and a direct-download **Android APK (`MediTrack-Lite-v2.0.apk`)**.

---

## Screenshots

| Home Dashboard | Lab Report Explainer |
| :---: | :---: |
| ![Home Dashboard](docs/screenshots/home.png) | ![Lab Report Explainer](docs/screenshots/lab-reports.png) |

| Doctor Visit Brief (Live A4 Preview) | Settings & Android APK Download |
| :---: | :---: |
| ![Doctor Visit Brief](docs/screenshots/doctor-brief.png) | ![Settings & Android APK Download](docs/screenshots/settings-install.png) |

---

## What's New in v2.0

- **Direct Android APK Download:** Bundled `MediTrack-Lite-v2.0.apk` (`4.3 MB`) accessible from **Settings → Install App & Android APK** and the **Help & Support** modal, with Workbox service worker bypass and proper Android package download headers across Vite, Express, and Vercel.
- **First-Run Onboarding Flow:** Dedicated welcome and name setup modal (`OnboardingModal`) alongside a 6-slide interactive **Demo Mode Walkthrough**.
- **Serverless Vercel Deployment Support:** Added production-ready serverless API endpoints under `api/` mirroring the local Express proxy (`server.ts`) so `GEMINI_API_KEY` stays strictly server-side.
- **Enhanced Camera & Lab Parsing:** Expanded mobile camera input handling, client-side image utilities (`src/lib/imageUtils.ts`), improved timeout handling, and tighter lab unit/reference-range parsing.
- **Optimized Build & Clean Structure:** Configured Rolldown chunk splitting in `vite.config.ts` and organized project guides cleanly under `docs/`.

---

## Quick Start

### Prerequisites
- Node.js 20+ (or Bun)
- Optional: a `GEMINI_API_KEY` for live server-side AI enhancements

### Local Development

```bash
npm install
npm run dev
```

Open `http://localhost:3000`.

### Scripts

| Command | Purpose |
|---|---|
| `npm run dev` | Starts the Express + Vite dev server on port `3000` |
| `npm run build` | Builds the production bundle and service worker into `dist/` |
| `npm run preview` | Previews the production `dist/` build locally |
| `npm run lint` | Runs strict TypeScript typechecking (`tsc --noEmit`) |
| `npm test` | Runs the Vitest unit test suite (`src/__tests__/`) |

### Download Android App (APK)

Install **MediTrack Lite v2.0** directly on Android from inside the web app:
- **Settings → Install App & Android APK → Download Android APK (v2.0)**
- **Help & Support → Download Android App**
- Direct static path: [`public/downloads/MediTrack-Lite-v2.0.apk`](public/downloads/MediTrack-Lite-v2.0.apk) (served at `/downloads/MediTrack-Lite-v2.0.apk`)

> On Android, open the downloaded APK file and allow **"Install unknown apps"** for your browser if prompted.

---

## Environment Configuration

MediTrack Lite runs **100% offline** using its deterministic rules engine (`src/lib/labEngine.ts` + `src/lib/glossary.ts`).

To enable live AI explanations and photo scanning in **Real Mode**, configure `GEMINI_API_KEY` in `.env.local` (see `.env.example`) or your deployment platform's environment secrets:

```env
GEMINI_API_KEY=your_key_here
```

All live AI requests route through server-side endpoints (`/api/gemini/*`) using `@google/genai` with `store: false` — API keys are never exposed in browser code.

---

## Project Structure

```text
.
├── api/                         # Vercel serverless API functions
│   ├── _lib/gemini.ts           # Shared Gemini client, schemas & error handling
│   ├── gemini/
│   │   ├── ask.ts               # Plain-language Q&A about parsed lab results
│   │   ├── extract.ts           # Lab value extraction from text/image/PDF
│   │   ├── interpret.ts         # Grounded plain-language lab explanations
│   │   └── prescription.ts      # Draft extraction from prescription photos
│   └── health.ts                # API health & AI availability endpoint
├── docs/                        # Project walkthrough, guides & screenshots
│   ├── screenshots/             # Application preview screenshots
│   │   ├── doctor-brief.png
│   │   ├── home.png
│   │   ├── lab-reports.png
│   │   └── settings-install.png
│   ├── DEMO_SCRIPT.md           # Rehearsed 2-minute demo path
│   ├── JUDGING_CHECKLIST.md     # Requirement-to-file verification checklist
│   └── QA_CHEATSHEET.md         # Concise technical & safety Q&A
├── public/
│   ├── downloads/
│   │   └── MediTrack-Lite-v2.0.apk
│   └── icon.svg
├── src/
│   ├── __tests__/               # Vitest unit tests (engine, guard, doses, brief, ICS)
│   ├── components/              # Reusable UI, modals, charts, PWA install, a11y
│   ├── lib/                     # Core domain logic (rules engine, guard, i18n, storage)
│   ├── pages/                   # Today, Schedule, Lab Report, Timeline, Brief, Settings
│   ├── store/useAppStore.ts     # Zustand store with demo/real localStorage isolation
│   ├── App.tsx
│   ├── index.css
│   ├── main.tsx
│   └── types.ts
├── index.html
├── package.json
├── server.ts                    # Local dev & Node production Express server
├── tsconfig.json
├── vercel.json                  # Vercel build, SPA rewrites & APK headers
└── vite.config.ts               # Vite, Tailwind, PWA Workbox & chunk splitting
```

---

## Signature Feature: Doctor Visit Brief

- **What it is:** A one-page, print-ready A4 summary generated straight from the user's active prescriptions, 7- or 30-day dose adherence patterns (most-missed slots and reasons), lab trend arrows, and personal symptoms — with 4–8 personalized questions for the doctor plus **Print / Save PDF**, **Copy as text (WhatsApp)**, and **Share** support.
- **Who it helps:** Patients managing multiple prescriptions and family caregivers, especially older adults juggling several medicines and lab sheets.
- **Why it was built:** Doctor appointments are short and people easily forget what to say. Tracking doses and lab reports only matters when it changes the clinical conversation.

---

## Core Features & Mapping

| Area | Capabilities | Primary Files |
|---|---|---|
| **Prescription Schedule** | 30-medicine autocomplete, Zod validation, pause/resume/edit/delete, low-stock tracking, completed tags, camera prescription draft scan with `prescriptionDate` anchoring | `src/pages/SchedulePage.tsx`, `src/components/CameraCaptureModal.tsx`, `src/lib/glossary.ts` |
| **Daily Dose Adherence** | Morning/Afternoon/Night slots, Taken/Missed with undo, missed-dose safety check, streak counter, `Today: X%` & 7-day ring, symptom tags, in-app alarm & snooze | `src/pages/TodayPage.tsx`, `src/lib/doses.ts`, `src/components/AlarmModal.tsx` |
| **Lab Report Ingestion** | Paste text, upload `.txt`/`.csv` (≤200 KB), PNG/JPG/PDF (≤10 MB), live camera scan, date-scoped report switcher | `src/pages/LabReportPage.tsx`, `src/lib/imageUtils.ts` |
| **Deterministic Rules Engine** | Alias priority, decimal comma support, lakh/count platelet parsing, `mmol/L` & IFCC HbA1c conversions, report-range precedence | `src/lib/labEngine.ts` |
| **Dual-Level AI & Guard** | Server proxy (`/api/gemini/*`), 1% numeric cross-check, ungrounded number stripping, dosage-advice blocker | `server.ts`, `api/`, `src/lib/llm.ts`, `src/lib/guard.ts` |
| **Trends & Connections** | Multi-report trend conclusion (Improved / Needs Attention / Stable), biomarker Area/Bar/Line charts, Medicine ↔ Lab connection prompts | `src/lib/insights.ts`, `src/lib/biomarkerVisuals.ts`, `src/components/InsightsCard.tsx` |
| **Unified Timeline** | Chronological feed combining doses, prescriptions, lab reports, briefs, and manual notes with filters & weekly strip | `src/pages/TimelinePage.tsx`, `src/lib/timeline.ts` |
| **Multilingual & Accessibility** | English, हिन्दी, and मराठी UI + 12-biomarker glossary, `100% / 125% / 150%` text scaling, high contrast, SpeechSynthesis Read Aloud | `src/lib/i18n.ts`, `src/components/ReadAloudButton.tsx` |
| **Caregiver & Data Ownership** | Separate family profiles, WhatsApp refill/missed-dose `wa.me` drafts, `.ics` calendar export, JSON backup export/import, delete all | `src/pages/SettingsPage.tsx`, `src/lib/caregiver.ts`, `src/lib/ics.ts`, `src/lib/storage.ts` |
| **PWA & Android APK** | Offline app shell caching, install prompt button, bundled Android APK download with proper MIME/attachment headers | `public/downloads/MediTrack-Lite-v2.0.apk`, `src/components/PWAInstallButton.tsx`, `vite.config.ts`, `vercel.json` |

---

## API Endpoints

Both `server.ts` (Express) and `api/` (Vercel Serverless Functions) expose:

| Endpoint | Method | Description |
|---|---|---|
| `/api/health` | `GET` | Reports server health and whether `GEMINI_API_KEY` is configured |
| `/api/gemini/extract` | `POST` | Extracts structured lab parameters from text, image, or PDF |
| `/api/gemini/interpret` | `POST` | Generates grounded plain-language explanations and doctor questions |
| `/api/gemini/ask` | `POST` | Answers follow-up questions about the current lab report |
| `/api/gemini/prescription` | `POST` | Drafts editable medicine entries from prescription or packaging photos |

---

## Demo Mode

**Demo Mode** is available out of the box for instant evaluation with **zero network calls**:
- Loads **Ravi Deshmukh (58, Male)** with 4 active prescriptions, ~77% 7-day adherence (missed doses clustered on Metformin Night with reason `"Forgot"`), and **4 chronological lab reports** (day −90, −60, −30, and today) showing improving glucose/HbA1c/cholesterol, declining hemoglobin, and stable platelets.
- Includes a keyboard-navigable **6-slide Feature Walkthrough** explaining every core workflow.
- Keeps Demo and Real datasets isolated in separate `mt_demo_*` vs `mt_real_*` `localStorage` namespaces.
- Reset anytime via **Settings → Reset demo data**.

---

## Safety Design (Hallucination Guard)

- **Rules always decide status:** AI never sets `Normal`, `Low`, `High`, or `Critical`.
- **1% cross-check:** Any AI-extracted value disagreeing with the rules engine or missing from source text is flagged **Check original report**, and the rules value wins.
- **Number grounding:** Explanation sentences containing numbers not matching parsed values or reference bounds are stripped automatically.
- **Dosage-advice blocker:** Unsafe phrases (e.g., `"increase your dose"`, `"stop taking"`) are replaced with `"Please ask your doctor or pharmacist about your medicines."`
- **Review-before-save:** Camera/image/PDF extractions stay editable drafts until the user explicitly confirms them.

---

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

---

## Deployment (Vercel)

`vercel.json` is preconfigured for Vite static output (`dist/`), serverless `api/**/*.ts` functions, SPA fallback routing (excluding `/api/` and `/downloads/`), and Android APK download headers (`Content-Type: application/vnd.android.package-archive`, `Content-Disposition: attachment`).

Set `GEMINI_API_KEY` in your Vercel project environment variables to enable live AI endpoints.

---

## Tech Stack & Development

- **Frontend:** React 19, TypeScript, Tailwind CSS v4, Zustand, Recharts, Zod, date-fns, Lucide Icons
- **PWA & Packaging:** Vite 8, `vite-plugin-pwa` (Workbox), Android APK (`MediTrack-Lite-v2.0.apk`)
- **Backend & AI:** Express, Vercel Serverless Functions, `@google/genai` (Google Gemini API)
- **Testing:** Vitest
- **Tooling:** Built and refined collaboratively using **Antigravity** and modern TypeScript/React developer workflows.

---

## Documentation

- [2-Minute Demo Script](docs/DEMO_SCRIPT.md)
- [Judging Checklist](docs/JUDGING_CHECKLIST.md)
- [Judge Q&A Cheat Sheet](docs/QA_CHEATSHEET.md)

---

## Known Limitations

- **Web reminders need an active window:** Standard browser `Notification` timers do not fire when the browser is fully closed; use the `.ics` calendar export or Android APK as backup.
- **Local browser storage:** Records remain in `localStorage` per browser/device; use JSON Export/Import in **Settings** to move data between devices.
- **Handwriting & image scans:** Printed reports parse reliably offline; handwritten prescriptions rely on live AI and always require manual confirmation before saving.

## Future Scope

- Encrypted cloud sync with multi-device caregiver push notifications
- ABDM / FHIR health record interoperability and barcode pill bottle scanning
- Voice-first dose check-in and regional-language audio summaries
- Expiring read-only clinician share links
