# MediTrack Lite (PS 07): Staged Build Prompts v5.0 (win-focused)
### Free stack · Level 1 (offline rules + free OCR) · Level 2 (Gemini free key) · Doctor Visit Brief · Dose alerts

---

## WHAT CHANGED FROM v4.0 (this revision aims at a winning demo, not the widest app)

1. **Scope cut and re-staged.** Five prompts instead of four: Prompt 2 is split into 2A (Gemini + lab scan) and 2B (Scan-to-Schedule + pill photos). Each stage ends with a **GATE**: do not send the next prompt until the gate passes.
2. **Number parsing is now fully specified**, including "1,100" (comma + exactly 3 digits = thousands separator; otherwise decimal comma).
3. **"No placeholders" contradiction removed.** Temporary stage stubs are allowed if clearly labelled and replaced in a later stage.
4. **OCR/PDF bundling instructions are explicit** (copy worker, WASM and traineddata into `public/`, test offline before moving on).
5. **Library versions pinned** to avoid mid-build breaking changes.
6. **Notifications demoted for safety.** In-app alarm is [MUST]; system notifications and service-worker actions are [SHOULD]; the live demo never depends on them.
7. **Demo script cut to a rehearsed 2 minutes**, with a fallback path for every risky step.
8. **Judge layer added** (Prompt 5): a Judging checklist, a "Why this matters" landing card, a wow-moment order, a Q&A cheat sheet, and a freeze rule.

## HOW TO USE (read first)

1. Send prompts **in order**: 1, 2A, 2B, 3, 4, 5. Each starts with "Continue the same project". If a tool stops early, reply only: `continue`.
2. **GATES are mandatory.** After each stage, run its acceptance tests yourself in the browser (not just in the builder's report). Fix before moving on.
3. Tags: **[MUST]** build first · **[SHOULD]** if there is room · **[COULD]** cut first. The builder makes cuts alone (no questions) and lists them under "Known limitations" in the README.
4. **Scope rule:** the core demo path (add schedule → Analyze Lab Report → Doctor Visit Brief) must be flawless before anything [COULD] or [SHOULD] is started. A smaller app that works end to end beats a wide app with shallow features.
5. Paste your free Google AI Studio key into Settings after the app is built. Never put it in a prompt or in code.
6. **Time plan (suggested):** Prompt 1 → test 20 min; 2A → 20 min; 2B → 15 min; 3 → 25 min; 4 → 15 min; 5 → 15 min. If you are behind, skip 2B first, then the caregiver items in 3.

## COST: everything is free

| Part | Free choice |
|---|---|
| Framework | React 18, Vite, TypeScript, Tailwind, Zustand, Recharts, lucide-react, date-fns, zod, Vitest, idb-keyval, @fontsource Noto Sans (+ Devanagari) |
| Level 1 | Pure code in the browser; **Tesseract.js** (English data bundled locally); **pdf.js** |
| Level 2 | **Gemini API free tier** with your AI Studio key |
| Backend | None. localStorage + IndexedDB |
| Reminders | In-app alarm, browser notifications, free `.ics` export |
| Caregiver | WhatsApp `wa.me` link (no paid API) |
| Hosting | Local, or Netlify / Vercel / GitHub Pages free tier |

**Pin versions at install** (exact versions in `package.json`, no `^`): `tesseract.js@5.x`, `pdfjs-dist@4.x`, `vite@5.x`, `react@18.x`. Commit the lockfile.

## PS 07 COVERAGE MAP

| Requirement | Built in |
|---|---|
| Prescription Schedule Builder | P1 §4.1 |
| Interactive Dose Adherence + daily % | P1 §4.2 |
| Report Ingestion (paste/upload, + scan) | P1 §4.3, P2A §A5 |
| Reference Range Comparison | P1 §4.4, §5 |
| Plain-Language Explanations + disclaimer | P1 §4.5 |
| Unified Health Timeline | P1 §4.6 |
| **Analyze Lab Report** action | P1 §4.7, P2A §A7 |
| Level 1 (pattern matching + glossary) | P1 §5 |
| Level 2 (LLM extraction + empathetic interpretation) | P2A |
| **Signature feature** (Doctor Visit Brief) + README | skeleton P1, feature P3, docs P4 |

## LEVEL 1 vs LEVEL 2

| Capability | Level 1 (offline, no key) | Level 2 (Gemini free key) |
|---|---|---|
| Lab text to values | Regex parser + alias glossary | Structured JSON extraction |
| Lab photo/PDF to values | Tesseract OCR → same parser | Gemini vision / PDF |
| Status | Rules engine (always final) | Never decides, only explains |
| Explanations | Glossary text | Empathetic, personalised, chosen language |
| Prescription photo to schedule | OCR + parser (printed text) | Gemini vision (handwriting) |
| Doctor questions | Rule-based | Naturally rephrased |
| Verification | n/a | Guard cross-checks against rules and OCR |

---
---

# PROMPT 1 OF 5: Core app + full Level 1 (copy everything below this line)

You are a senior full-stack engineer, product designer and medical-informatics-aware QA lead. Build a complete, polished, working web app called **MediTrack Lite** for a hackathon (Vibe-A-Thon, Sipna Coders Club, Round 1, **Problem Statement 07: Medication Schedule & Clinical Report Explainer**). It will be extended in later stages, so keep the code modular. Do NOT ask me questions. No fake buttons, no "coming soon" on working screens: every control that exists must really work. The only allowed exceptions are the **temporary stage stubs** named in this prompt (a Doctor Brief page and a Scan card), each clearly labelled "Added in a later stage" and replaced in a later prompt. Build only what is listed here, then self-review against section 9.

**Problem statement (satisfy all of it):** Patients and caregivers struggle to maintain complex daily medication routines and find lab reports full of jargon. Build a Personal Health & Med Companion combining prescription schedule management, dose tracking and medical report translation on a single timeline. Mandatory: an interactive **Analyze Lab Report** action with Level 1 (pattern matching + glossary lookup against standard ranges) and Level 2 bonus (live LLM extraction and empathetic plain-language interpretation), plus one invented **Signature feature** documented in the README (what, who, why).

## 1. Product goals
1. Medicines, adherence and lab results on one timeline.
2. The **rules engine always decides lab status**; AI only explains.
3. Fully usable offline with Level 1; better with Level 2 when a key exists.
4. Private by default: data stays in the browser.
5. Free tools only. No backend.

## 2. Stack and architecture (fixed)
React 18 + Vite + TypeScript (strict, no `any` in `lib/`) + Tailwind. Zustand state. Persistence through one `storage.ts` (localStorage; IndexedDB via `idb-keyval` for images later). Recharts, lucide-react, date-fns, zod, Vitest.

**Architecture rules (set up now):**
1. **Self-hosted assets, no CDN.** Fonts come from `@fontsource/noto-sans` and `@fontsource/noto-sans-devanagari` imported in code. After first load, Demo Mode makes no request to any external host.
2. **Profile-ready data.** Every stored record has `profileId`. Storage keys: `mt_<mode>_<profileId>_<collection>`, mode = `demo` or `real`. One default profile now; the switcher UI comes in Prompt 3.
3. **i18n from day one.** All user-facing text goes through `t('key')` from `i18n.ts` (English dictionary now). No hardcoded user-facing strings in components. Missing keys fall back to English silently. Language switcher UI is added in Prompt 4.

```
src/
  components/  Header, TabBar, DemoBanner, Disclaimer, EngineBadge, StatusChip,
               RangeBar, ProgressRing, Toast, EmptyState, Modal, Sheet
  pages/       Today, Schedule, LabReport, Timeline, DoctorBrief, Settings
  lib/         labEngine.ts, glossary.ts, doses.ts, timeline.ts, demoData.ts,
               storage.ts, i18n.ts, dates.ts, numbers.ts
  store/       state + selectors
  types.ts
```
(Added later: llm.ts, guard.ts, ocr.ts, prescriptionParser.ts, images.ts, brief.ts, insights.ts, notifications.ts, ics.ts, caregiver.ts, export.ts.)

Core types (`types.ts`):
```ts
type Timing = 'morning' | 'afternoon' | 'night';
type Meal = 'before' | 'after' | 'with';
type Status = 'normal' | 'low' | 'high' | 'critical';
interface Medicine { id: string; profileId: string; name: string; dose: string; timings: Timing[]; meal: Meal;
  startDate: string; durationDays: number; notes?: string; stock?: number;
  paused: boolean; deleted: boolean; photoId?: string; prescriptionId?: string;
  source: 'manual' | 'scan'; }
interface DoseLog { profileId: string; medId: string; date: string; timing: Timing;
  state: 'pending' | 'taken' | 'missed'; markedAt?: string; reason?: string; symptom?: string; }
interface LabValue { id: string; value: number; unit: string; status: Status;
  refLow?: number; refHigh?: number; rangeSource: 'report' | 'standard';
  converted?: string; flag?: 'check'; }
interface Profile { id: string; name: string; age: number; sex: 'M' | 'F';
  language: 'en' | 'hi' | 'mr'; relation?: string; bloodGroup?: string;
  allergies?: string; conditions?: string; caregiverName?: string; caregiverPhone?: string; }
interface LabReport { id: string; profileId: string; date: string; labName?: string;
  values: LabValue[]; notRecognised: { line: string; reason: string }[];
  engine: 'rules' | 'ai'; verified: boolean; originalImageId?: string; }
interface BriefRecord { id: string; profileId: string; createdAt: string; rangeDays: 7 | 30; notes?: string; }
interface TimelineNote { id: string; profileId: string; date: string; text: string; }
```
Day keys are local `YYYY-MM-DD`, never UTC.

## 3. Global behaviour

### 3.1 Demo Mode (header switch, default ON at first launch) [MUST]
**ON:** load the demo profile and data (3.3). Anything that later uses Level 2 returns **pre-written cached answers**, no network, no key, after a fake 1.2 to 2 s delay. Thin banner on every page: "DEMO MODE: sample patient, no real AI calls". Namespace `mt_demo_*`. "Reset demo data" in Settings.
**OFF (real mode):** clean empty app with friendly empty states; data in `mt_real_*`. Switching modes never deletes either dataset and shows a confirm toast.

### 3.2 Badges [MUST]
Every analysis shows an engine badge ("Rule-based" or "AI-enhanced (Gemini)") and a verification badge ("✅ Verified by rules" or "⚠️ Check original report").

### 3.3 Demo dataset (build exactly this)
**Day 0 = today.** All medicines start at day −6. Dose history covers days −6 to −1; today has Morning doses Taken and the rest Pending.
- **Profile:** Ravi Deshmukh, 58, Male, English. Caregiver "Sneha (daughter)", phone `+91 90000 00000` (fake).
- **Medicines:** (1) Metformin 500mg, Morning + Night, After food, 60 days. (2) Atorvastatin 10mg, Night, After food, 60 days. (3) Pantoprazole 40mg, Morning, Before food, 14 days. (4) Vitamin D3 1000 IU, Morning, After food, 30 days. Each has `stock`; Pantoprazole low (3 days).
- **Dose history:** about 78% taken over days −6 to −1. Missed doses clustered on **Metformin Night** (the pattern the app must notice). Reasons mostly "Forgot".
- **Lab report #1 (day −30):** Fasting Glucose 128, HbA1c 6.6, Total Cholesterol 236, LDL 152, HDL 37, Triglycerides 190, Hemoglobin **13.2**, Platelets 238.
- **Lab report #2 (today, pre-filled in the paste box):**
```
Fasting Glucose: 112 mg/dL
HbA1c: 6.1 %
Total Cholesterol: 224 mg/dL
LDL Cholesterol: 142 mg/dL
HDL Cholesterol: 38 mg/dL
Triglycerides: 180 mg/dL
Hemoglobin: 11.2 g/dL
Platelets: 245 x10^3/uL
```
Trends: glucose, HbA1c and cholesterol improve; Hemoglobin falls from Normal (13.2) to **Low** (11.2).

### 3.4 Layout [MUST]
Six areas: Today · Schedule · Lab Report · Timeline · Doctor Brief · Settings. Sticky bottom tab bar on mobile, top tabs on desktop. Header: app name, Demo Mode switch. Footer on every page: the permanent disclaimer (section 7). **Temporary stub:** Doctor Brief routes to a simple page labelled "Added in a later stage" in this prompt only.

## 4. Core requirements

### 4.1 Prescription Schedule Builder [MUST]
Fields with inline validation:
- Name: required, 2 to 60 chars, autocomplete from exactly these 30 (free text allowed): Metformin, Atorvastatin, Amlodipine, Telmisartan, Losartan, Pantoprazole, Levothyroxine, Aspirin, Clopidogrel, Glimepiride, Vildagliptin, Paracetamol, Cetirizine, Azithromycin, Amoxicillin, Vitamin D3, Vitamin B12, Iron, Calcium, Omeprazole, Rabeprazole, Montelukast, Metoprolol, Rosuvastatin, Ecosprin, Folic acid, ORS, Multivitamin, Ibuprofen, Ramipril.
- Dosage: required free text.
- Timing: multi-select chips Morning / Afternoon / Night, at least one.
- Meal: Before / After required; "With food" optional.
- Duration 1 to 3650 days; start date (default today). Optional notes, "pills in stock".
Actions: add, edit, delete (confirm; history kept), pause/resume. List shows timings, meal, start/end, days left, "Completed" and "Low stock" tags. Completed or paused medicines generate no doses; future-start medicines generate none until their start date.

### 4.2 Interactive Dose Adherence [MUST]
- Dose slot = medicine × timing × date; states `pending`, `taken`, `missed`; "overdue" when its window passed unmarked. Windows: Morning 06:00–11:59, Afternoon 12:00–16:59, Night 17:00–23:59.
- Today page: slots grouped Morning / Afternoon / Night; each row shows medicine, dosage, meal icon, a **meal nudge** ("Take 30 minutes before food" / "Take after your meal"), and **Taken / Missed** buttons. Pressing again changes or undoes; marking time stored.
- Daily adherence = Taken ÷ slots today as an animated ring ("3 of 5 taken") plus Pending and Missed counts.
- 7-day bar chart with average line; per-medicine adherence bars. Unmarked past slots count as Missed.
- Streak: consecutive 100% days.
- Tapping Missed opens the **Missed-dose safety sheet**: "Don't double the next dose. Check your medicine leaflet or ask your pharmacist or doctor what to do for this medicine." with reason chips (Forgot / Felt unwell / Ran out / Side effects / Other) saved per dose. "Side effects" adds "Please tell your doctor about this soon."
- After **Taken**, an optional one-tap **symptom check-in** (Fine / Dizzy / Nausea / Headache / Other), skippable, saved on the dose log.

### 4.3 Report Ingestion [MUST]
1. **Paste text** into a large monospace box.
2. **Upload .txt or .csv** (FileReader, max 200 KB; reject other types with a clear message).
3. **Scan card (temporary stub):** "Scan report (photo or PDF)" card that explains "Scanning is added in the next stage". Replaced in Prompt 2A.
Also: "Use sample report", "Clear", optional report date (default today) and lab name.

### 4.4 Reference Range Comparison [MUST]
Table: Test · Your value · Reference range · **Range bar** (normal zone shaded, value marker) · **Status chip** (Normal / Low / High / Critical, icon + text, never colour alone).
- If the report has its own range, use it ("Range from your report"); else glossary ("Standard adult range"). Sex-specific ranges from the active profile.
- Critical: sticky red alert "⚠️ [Test] is far outside the usual range. Please contact your doctor promptly." All-normal: calm green summary.
- Summary tiles: parameters read, normal, need attention, critical.
- Collapsible **"Not recognised"** list with a reason per skipped line.

### 4.5 Plain-Language Explanations [MUST]
Per parameter card: **"What it indicates"** and, if abnormal, **"Why it needs your doctor's attention"**. Calm, simple, non-diagnostic. Each card ends with the one-line disclaimer. Level 1 text comes from the glossary.

### 4.6 Unified Timeline [MUST]
Vertical feed (newest first, toggle oldest first) merging: medicine started / completed / paused / deleted, each dose Taken and Missed with time (and symptom or reason), each lab report (summary + abnormal values), generated briefs (later), and manual notes. Date headers, colour-coded dots (blue medicine, green taken, red missed, purple lab, grey note), filter chips (All / Doses / Labs / Notes), range (7 days / 30 days / All). Tapping a lab event opens that report. Deleted medicines keep history, marked "deleted medicine".

### 4.7 "Analyze Lab Report" action [MUST]
1. Click: button disabled, spinner, "Analyzing…".
2. **Level 1 runs first** and renders immediately (target under 300 ms).
3. In this stage Analyze always runs Level 1 and shows "Rule-based (offline)". The Level 2 hook is wired in Prompt 2A.
4. Save to report history (deletable).

## 5. Level 1 engine (offline, no key) [MUST]

### 5.1 Parsing (`labEngine.ts`, `numbers.ts`)
- Line by line; also split on semicolons and commas when a line holds several tests.
- Find a biomarker by alias (case-insensitive, word-boundary safe); take the **first number after the alias**, tolerating separators `: - = tab spaces`, unit text and "(ref …)" text.
- **Alias priority:** HbA1c / "Hemoglobin A1c" / "Glycated hemoglobin" BEFORE Hemoglobin; "LDL", "LDL-C", "LDL cholesterol" and "HDL", "HDL-C", "HDL cholesterol" BEFORE Total Cholesterol; "Hb", "Hgb" alias Hemoglobin. One biomarker per line (first match wins). Duplicates: keep the first, list the rest in "Not recognised".
- **Number format rules (in `numbers.ts`, unit-tested):**
  - A comma followed by **exactly three digits** and then a non-digit or end is a thousands separator: `245,000` → 245000, `1,100` → 1100.
  - Any other comma between digits is a decimal comma: `6,1` → 6.1, `11,25` → 11.25.
  - A dot is always a decimal point. A stray space inside a number (`1 12`) is a warning "Check this value", not a silent merge.
- **If no unit is written, assume the glossary's default unit.**
- **Platelets (normalise the unit first, then compute status):** unit contains a thousands marker (`x10^3`, `×10³`, `10*3`, `thousand`, `K/`) → use as written, never divide. Raw-count unit (`/cumm`, `/mm3`, `/µL`, `/uL`, `per microlitre`) without a thousands marker → divide by 1000. No unit: value ≥ 10,000 → divide by 1000; value < 10,000 → use as written and flag "Check unit" (so 1100 stays 1100, Critical). "lakh" multiplies by 100 (2.45 lakh = 245).
- **mmol/L conversion:** glucose ×18; total, LDL, HDL cholesterol ×38.67; triglycerides ×88.57. **HbA1c in mmol/mol (IFCC):** % = 0.09148 × IFCC + 2.152. Show "converted from <unit>".
- Plausibility (after unit normalisation): negative values or beyond 20× the upper limit → "Not recognised".
- Extract the report's own range when written `(a-b)` or `Ref: a - b` (en dash and hyphen).
- **OCR-noise tolerance (needed in 2A):** `O`/`o` between digits → 0; `l`/`I` between digits → 1.

**Status:** `critical` if value < critLow or value ≥ critHigh; else `low` if value < low; else `high` if value > high; else `normal`. For ranges written "<X", a value equal to X is High. All critical-high limits are inclusive (≥). Round only for display.

### 5.2 `glossary.ts` (EN now; HI/MR in Prompt 4)
| Biomarker | Unit | Standard adult range | Critical |
|---|---|---|---|
| Fasting Glucose | mg/dL | 70-99 | <54 or ≥300 |
| HbA1c | % | 4.0-5.6 | ≥10 |
| Total Cholesterol | mg/dL | <200 | ≥300 |
| LDL Cholesterol | mg/dL | <130 | ≥190 |
| HDL Cholesterol | mg/dL | M ≥40, F ≥50 | none |
| Triglycerides | mg/dL | <150 | ≥500 |
| Hemoglobin | g/dL | M 13.0-17.5, F 12.0-15.5 | <7 or ≥20 |
| Platelets | ×10³/µL | 150-450 | <50 or ≥1000 |
| WBC | ×10³/µL | 4.0-11.0 | <2 or ≥30 |
| Serum Creatinine | mg/dL | M 0.7-1.3, F 0.6-1.1 | ≥4 |
| TSH | mIU/L | 0.4-4.0 | ≥20 |
| Vitamin D (25-OH) | ng/mL | 30-100 | <10 |

Each entry: `aliases[]`, `unit`, ranges, critical thresholds, `indicates`, `highMeaning`, `lowMeaning`, `whySeeDoctor`, generic non-prescriptive lifestyle notes; every text field stored as `{ en, hi?, mr? }`. Footnote: "Ranges vary by lab, age and sex. Your lab's range on the report takes priority." Also **6 FAQ chips** answered from the glossary (e.g. "What is HbA1c?", "What does a high LDL mean?", "Which values need attention first?").

## 6. Design
Calm healthcare look. Teal primary `#0F8B8D`, white cards, soft shadows, `rounded-2xl`. Status colours with icons: Normal green, Low blue, High orange-red, Critical deep crimson. Light and dark theme. Noto Sans (+ Devanagari). Skeleton loaders, toasts, animated ring, empty states with icon and one clear action. Today page: greeting, progress ring, "Next dose: Metformin 500mg at 9:00 PM (in 42 min)", latest lab alert card, low-stock alert, grouped dose checklist. Lab Report page order: input, Analyze, summary tiles, critical alert, table with range bars, explanation cards, FAQ chips, history.

## 7. Safety and quality rules
**Disclaimer (footer and every lab result):** "MediTrack Lite is for education and personal organisation only. It does not diagnose, treat or replace advice from a qualified doctor. Reference ranges vary by lab, age and sex. In an emergency, call your local emergency number."
- Never diagnose, prescribe, or start/stop/change a medicine or dose. Status is decided by rules only.
- Escape all rendered text; never `dangerouslySetInnerHTML`; treat uploads as untrusted.
- Edge cases that must work: empty/whitespace paste, non-lab text, duplicate tests, mixed units, decimal comma, one-value report, 30+ value report, medicine ending today, medicine starting in the future, offline use, refresh mid-analysis, toggling Demo Mode.

## 8. README skeleton (create now) [MUST]
`README.md` with: overview; quick start (`npm install`, `npm run dev`); Demo Mode explained; a **Signature Feature section** with exactly: *Doctor Visit Brief. What it is: a one-page, print-ready summary built from the user's own medicines, adherence and lab trends, with personalised questions for the doctor. Who it helps: patients and caregivers, especially older adults on several medicines. Why it was built: appointments are short, people forget what to say, and tracking only matters if it changes the conversation.* Plus an empty "Known limitations" list.

## 9. Stage 1 acceptance tests (self-review, fix failures, then finish)
1. Demo Mode ON: populated, every tab works, **zero** requests to external hosts after first load.
2. Add "Amlodipine 5mg", Morning, After food, 7 days: appears on Today and Schedule with "7 days left".
3. Mark one dose Taken and one Missed: ring, chart and timeline update immediately; un-marking restores.
4. Paste `Fasting Glucose 112 mg/dL, HbA1c 6.1%, Hb 11.2, Platelets 245000, LDL-C 142`: five parameters: Glucose **High**, HbA1c **High**, Hemoglobin 11.2 **Low** (both sexes), Platelets 245 **Normal**, LDL 142 **High**.
5. `Hemoglobin A1c: 9.2` parses as HbA1c (High), not Hemoglobin.
6. Glucose 40 or platelets 30: **Critical** with the red alert.
7. A line with its own range `(12.0-15.5)` uses it and shows "Range from your report".
8. "Platelets 2.45 lakh" → 245 Normal. "Glucose 5.2 mmol/L" → about 94 mg/dL Normal, labelled "converted". "HbA1c 48 mmol/mol" → about 6.5%.
9. Garbage text → "No supported tests found" with the supported-test list.
10. Refresh loses nothing; Demo Mode switching never deletes real data.
11. `Platelets 245000 /cumm` → 245 Normal; `Platelets 1100 x10^3/uL` → 1100 **Critical**; `Platelets 1100` (no unit) → 1100 Critical with "Check unit".
12. Boundaries: Total Cholesterol 200 **High**; Hemoglobin 20 and Platelets 1000 **Critical**.
13. Numbers: `1,100`→1100, `245,000`→245000, `6,1`→6.1, `11,25`→11.25.
14. Every stored record carries `profileId`; no user-facing string outside `t()`.
Add Vitest tests for `labEngine` (cases 4–9, 11–13) and `doses` adherence maths. No console errors; no `any` in `lib/`.

**GATE 1 (you, in the browser):** add schedule → mark doses → paste the sample report → Analyze → see the table, range bars and explanations. Fix anything broken before sending Prompt 2A.

---
---

# PROMPT 2A OF 5: Gemini Level 2 + scan a lab report

Continue the same project, MediTrack Lite. Do not rewrite working files unless needed. Do NOT ask me questions. Replace the Stage 1 scan stub. If this stage is too large, make the cuts yourself in this order: Hindi/Marathi OCR download, PDF OCR fallback (keep PDF text-layer), and state every cut in the README. Free tools only.

## A1. Gemini client (`llm.ts`) for the FREE tier [MUST]
- Key entered in Settings (masked, "Clear key"), stored in `sessionStorage`; optional "Remember on this device" uses `localStorage` with the warning "Anyone using this browser can use your key". Send it **only** in the `x-goog-api-key` header. Never hardcode, log, export or put it in a URL.
- Endpoint: `https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent`.
- **Model handling:** never rely on one model id. Preference: (1) model chosen in Settings, (2) best "flash" model from discovery (auto-run on first key save or first AI call), (3) alias `gemini-flash-latest`, (4) alias `gemini-flash-lite-latest`. Settings has **"Test key and find models"** calling `GET https://generativelanguage.googleapis.com/v1beta/models`, listing models that support `generateContent`, auto-selecting the best flash model, with override. Code comment: "Model ids change; verify against current Gemini API docs." On 404, re-run discovery, try the next model once, tell the user to update Settings.
- **Free-tier protection:** one global queue, one call at a time, min 4 s between calls; on 429/503 retry up to 2 times with exponential backoff (respect `Retry-After`), then show "AI limit reached for now (free tier). Showing rule-based results. Try again in a minute." Cache results by input hash (last 30 in localStorage; never cache the key). Downscale images to max 1600 px long side, JPEG q0.8. "AI calls this session: N" counter in Settings. Never assume quota numbers.
- `AbortController` timeouts: 20 s text, 40 s image/PDF. Friendly errors. Any Level 2 failure falls back to Level 1 without losing displayed data.
- Request `responseMimeType: "application/json"` with a `responseSchema`; validate with zod; retry once on invalid JSON, then fall back.
- Privacy card (Settings and before first AI use): "Your data stays in this browser. If you add a Gemini key, the text or photo you analyse is sent to Google for AI processing. On the free tier Google may use this content to improve its products, so do not send anything you are not comfortable sharing."

## A2. Level 1 scanning (`ocr.ts`) [MUST]
- **Tesseract.js** in a Web Worker with a progress bar and "Reading text on your device…".
- **Bundle everything locally, no CDN.** Copy the Tesseract worker, WASM core and `eng.traineddata` into `public/tesseract/` (a small script in `package.json` copies them from `node_modules` on `postinstall`). Set `workerPath`, `corePath`, `langPath` explicitly to those local URLs. Bundle the pdf.js worker via Vite (`?url` import).
- **Before finishing this stage, verify with the network disabled** (DevTools → Offline) that English OCR of a printed lab report works, and that the Network tab shows no CDN requests.
- [COULD] Optional Hindi/Marathi OCR data download in Settings.
- Preprocess: downscale to about 1800 px, grayscale, contrast stretch; rotate button and manual crop box.
- PDFs via **pdf.js**: use the text layer if present, otherwise render to canvas and OCR. First 5 pages, 10 MB max.
- OCR text feeds `labEngine`; shown in a collapsible "What the app read" box, editable, with re-run.
- UI note: "Printed text works best. Handwriting needs AI and must be checked."

## A3. Hallucination guard (`guard.ts`) [MUST]
- **Status always comes from the rules engine.**
- Text input: run Level 1 on the same text and compare values (1% tolerance). Disagreement, or a value absent from the source text → "⚠️ Check original report", use the rules value if it exists.
- Image/PDF input: use local **OCR text as the source**. An AI value not found (within OCR noise tolerance) in the OCR text → "⚠️ Check original report".
- Drop any explanation sentence containing a number that matches no parsed value.
- Show "✅ Verified by rules" only when every row agrees.
- Block and replace LLM output matching dosage-advice patterns ("increase your dose", "stop taking", "take X mg", etc.) with: "Please ask your doctor or pharmacist about your medicines."

## A4. Level 2 tasks (`llm.ts`) [MUST]
1. **Lab extraction.** Input: raw text or image/PDF base64. Schema: `{ "reportDate": string|null, "labName": string|null, "parameters": [ { "name": string, "value": number, "unit": string, "referenceLow": number|null, "referenceHigh": number|null } ] }`. System instruction: "Extract only values that literally appear in the report. Do not invent, estimate or infer any value. If something is unclear, omit it." Map names to glossary ids with the same alias logic; unknown parameters go to "Other values (not in glossary)" with no status.
2. **Interpretation.** Input: final rule-based parameters with statuses (NOT raw text), profile (age, sex, language), medicine names only. Output: `{ "summary": string, "items": [{ "id": string, "explanation": string }], "doctorQuestions": [string], "followUpNote": string }`. Rules: warm, empathetic; Class-8 reading level; max 150 words per abnormal item; chosen language; **never diagnose; never recommend, start, stop or change any medicine or dose; never say a result is "nothing to worry about"; say only the doctor can interpret it; end with a short disclaimer.** Normal values: one short reassuring sentence.
3. **"Ask about my report"** chat. Model receives only the parsed report plus glossary text. Out-of-scope (diagnosis, dosing, "should I stop my medicine") must get exactly: "I can't advise on that. Please ask your doctor or pharmacist." Demo Mode ships 4 cached Q&A pairs.

## A5. Scan a lab report: photo or PDF to values [MUST]
On Lab Report, the scan card now works.
1. Capture/upload (camera `capture="environment"`, gallery, or PDF; max 10 MB).
2. Level 1: OCR → `labEngine`; results first.
3. Level 2 if available: Gemini extraction.
4. **Editable review table is mandatory** for scanned input: Test, Value, Unit, Source (OCR / AI / both), Confidence flag. User can edit values, delete rows, add a missing one. Rows where OCR and AI disagree, or the value is not found in the OCR text, show "⚠️ Check original report". Only **"Looks right, analyse"** runs Analyze, using the confirmed values.
5. Keep the original image on the saved report ("View original", IndexedDB).
If nothing is readable: "Could not read this image. Try a clearer photo or paste the values as text."
**Demo Mode:** "Use sample lab photo" draws a lab report image in code (SVG/canvas, no external files) and returns cached extracted values after the fake delay.

## A6. "Analyze Lab Report" now runs both levels [MUST]
1. Click: disabled, spinner, "Analyzing…".
2. **Level 1 renders immediately.**
3. If Level 2 is available (Demo Mode, or a key): "Enhancing with AI…"; on completion upgrade explanations and show "AI-enhanced (Gemini)".
4. No key, failure, timeout or rate limit: keep Level 1, show "AI unavailable, showing rule-based results" and "Rule-based (offline)". Never lose displayed data.
5. Save to history.

## A7. Stage 2A acceptance tests
1. Demo Mode: sample lab photo → review table → "Looks right, analyse" → Level 1 results, then AI badge and "Verified by rules". Zero network calls.
2. Real mode, no key: a clear printed lab image works with Level 1 only (OCR text visible, badge "Rule-based (offline)").
3. Real mode, valid key: "Test key and find models" lists models; Level 1 instantly, then "AI-enhanced (Gemini)".
4. Simulated 429: retries, then the free-tier message; Level 1 results kept.
5. Simulated wrong AI value on an image → "Check original report"; rules status kept. AI text containing "increase your dose" is replaced by the safe sentence.
6. A scanned report cannot be analysed until the review table is confirmed.
7. The key never appears in storage exports, URLs or console output.
8. **Network disabled:** English OCR of a printed lab report still works; no CDN requests for Tesseract or fonts.
Add Vitest tests for `guard` (including the OCR-source case) and the request queue/backoff. No console errors; no `any` in `lib/`.

**GATE 2A (you):** run the Demo Mode path and the offline OCR test yourself. If OCR fails offline, fix the asset paths now, because it will not fix itself later.

---
---

# PROMPT 2B OF 5: Scan-to-Schedule + medicine pictures

Continue the same project. Do not rewrite working files unless needed. Do NOT ask me questions. If this stage is too large, make the cuts yourself in this order: strip-name read, live camera view, QID handling polish, and state every cut in the README. Free tools only.

## B1. SCAN-TO-SCHEDULE (`prescriptionParser.ts`, `pages/ScanPrescription`) [MUST]
Entry points: "Scan prescription" on Schedule and on the Today empty state.
**Flow (stepper):**
1. **Capture or upload.** `<input type="file" accept="image/*" capture="environment">`, plus PDF. [COULD] live camera via `getUserMedia`. Tip: "Lay the paper flat, good light, fill the frame."
2. **Read.** Always Level 1 (OCR + `prescriptionParser`). If Level 2 is available, also run Gemini and merge: prefer Gemini's value but mark any Level 1 / Gemini disagreement **"Check this"**.
3. **Review draft.** One editable card per medicine: name, dose, timing chips, meal, duration, notes, Include checkbox, confidence flag (Green / Amber / Red). Low-confidence and disagreeing fields highlighted. Original photo beside the draft (desktop) or a zoom viewer (mobile). Unrecognised lines listed. **Nothing is saved until "Confirm and create schedule", which stays disabled while any "Check this" field is untouched.**
4. **Create.** Create included medicines (`source: 'scan'`), start date today (editable), store the image in IndexedDB linked by `prescriptionId`, add "View prescription" on each card, offer "Add a photo of each pill" (B2).

**Level 1 parser rules (printed text):**
- Medicine lines: prefixes `Tab`, `Tab.`, `Cap`, `Syp`, `Syr`, `Inj`, `Oint`, or a name from the 30-medicine list; strip the prefix.
- Strength: number + `mg|mcg|g|ml|IU`; capture dose as written.
- Frequency → timings: `1-0-1` Morning+Night; `1-1-1` all three; `0-0-1`, `HS`, `at bedtime` Night; `1-0-0`, `OD` Morning; `BD`, `BID`, `twice daily` Morning+Night; `TDS`, `TID`, `thrice daily` all three; `QID` → all three and flag "4 times a day is not supported, please check"; `SOS`, `PRN`, `if needed` NOT scheduled, listed under "As-needed (not scheduled)".
- Meal: `AC`, `before food`, `empty stomach`, `before meals` Before; `PC`, `after food`, `after meals` After; `with food` With; otherwise After, flagged "Check this".
- Duration: `x 5 days`, `for 2 weeks` (×7), `1 month` (×30), `x 3/7`; `continue` or missing → ask the user (field highlighted, default 30 flagged).
- OCR noise (O→0, l→1) and line-wrapped lines (join a line starting with a frequency/duration token to the previous medicine).

**Level 2 schema:**
```
{ "doctorName": string|null, "date": string|null, "patientName": string|null,
  "medicines": [ { "name": string, "strength": string|null, "form": string|null,
     "frequencyText": string, "timings": ["morning"|"afternoon"|"night"],
     "meal": "before"|"after"|"with"|"unknown", "durationDays": number|null,
     "instructions": string|null, "confidence": number, "sourceText": string } ],
  "asNeeded": [string] }
```
System instruction: "Extract only what is literally written on the prescription. Do not invent, expand or correct medicine names, doses or durations. If handwriting is unclear, lower the confidence and copy the visible text into sourceText. Never add medicines."
**Safety:** never auto-save, never hide uncertainty, always show `sourceText` for confidence below 0.8.
**Demo Mode:** "Use sample prescription" draws a prescription image in code and returns a cached 3-medicine draft (Amlodipine 5mg Morning After food 30 days; Rabeprazole 20mg Morning Before food 14 days; Vitamin B12 Morning After food 30 days) after the fake delay, with one field marked "Check this".

## B2. Medicine pictures (`images.ts`) [MUST]
- Each medicine can have the user's **own photo**. "Add photo" opens camera or gallery; crop/rotate; resize to 320 px JPEG q0.7; store in **IndexedDB** (`idb-keyval`) as `mt_img_<id>`; link by `photoId`. Delete and replace supported.
- Thumbnail (48 px, rounded) on Today rows, Schedule cards, the Doctor Brief table (later) and the dose alert (Prompt 3). Tap to enlarge. Caption: "Your own photo, to help you recognise this medicine."
- **No AI pill identification.** The app never claims to identify a medicine by its look.
- Demo Mode: distinct SVG pill images (colours and shapes) for the four demo medicines, no external assets.

## B3. Stage 2B acceptance tests
1. Demo Mode: sample prescription → Read → Review (one "Check this") → Confirm → 3 medicines on Today. Zero network calls.
2. Real mode, no key: a clear printed prescription image works with Level 1 only.
3. Parser tests: `Tab Metformin 500mg 1-0-1 AC x 30 days` → Morning+Night, Before, 30; `Cap Amlodipine 5 mg OD PC for 2 weeks` → Morning, After, 14; `Tab Cetirizine SOS` → As-needed, not scheduled; `QID` → "not supported" flag.
4. A pill photo on Metformin appears on its Today rows and Schedule card and survives refresh.
5. Network disabled: OCR of a printed prescription still works.
Add Vitest tests for `prescriptionParser`. No console errors; no `any` in `lib/`.

**GATE 2B (you):** run the Demo prescription flow end to end, then check the pill photo on Today. If this stage is shaky and time is short, **skip to Prompt 3** and list Scan-to-Schedule as partial in the README.

---
---

# PROMPT 3 OF 5: Signature feature + dose alerts + caregiver basics

Continue the same project. Do not rewrite working files unless needed. Do NOT ask me questions. If this stage is too large, make the cuts yourself in this order: Emergency card, Caregiver weekly summary, .ics export, system notifications (keep in-app alarm), and state every cut in the README.

## 3.1 SIGNATURE FEATURE: Doctor Visit Brief (`brief.ts`, `pages/DoctorBrief`) [MUST]
Replace the stub with a one-page, print-ready, shareable summary built from the user's own data:
1. Header: patient name, age, sex, date, "Prepared with MediTrack Lite".
2. **Current medicines table:** pill thumbnail, name, dose, timing, meal relation, days left.
3. **Adherence summary (7 or 30 days):** overall %, mini bar chart, "most-missed medicine / time of day" (e.g. "Night doses of Metformin were missed 3 times"), most common reason, a line summarising symptom check-ins.
4. **Latest lab results:** table with status chips, **trend arrows (↑ ↓ →) and change vs the previous report**, flag on anything Critical.
5. **"Questions to ask your doctor"**, 4 to 8, rule-based: one per abnormal value ("My HbA1c was 6.1% (high). Could we repeat it or add other tests?"); adherence under 80% ("I took only X% of my doses. Can the schedule be simplified?"); a repeatedly missed slot; a logged symptom; "Are any of my medicines affected by food or by each other?"; "Which side effects should make me call you?"; "When is my next follow-up test?". With Level 2 (cached in Demo Mode) rephrase naturally in the chosen language.
6. Editable **"My symptoms / concerns"** box and **"What changed since my last visit"** (new/stopped medicines, lab deltas).
7. Footer disclaimer.
Actions: **Print / Save as PDF** (clean `@media print`, fits one A4 page, no nav), **Copy as text** (WhatsApp-friendly, emoji bullets), **Share** (Web Share API where available). Each generated brief is saved as a timeline event. Live preview exactly as it prints.

## 3.2 Medicine and lab connection insights (`insights.ts`) [MUST]
Rules only; never diagnose or claim causes. Card on Lab Report and Doctor Brief:
- High HbA1c or glucose AND a diabetes medicine present (Metformin, Glimepiride, Vildagliptin): "Your HbA1c is high. Your Metformin adherence this week was 64%. Please discuss this with your doctor."
- High LDL or cholesterol AND a statin present with adherence under 80%: similar wording.
- Low Hemoglobin AND no iron / B12 / folic acid listed: "Ask your doctor whether any supplement is needed." (no product recommendation)
- Abnormal value and no related medicine: "You have no medicine listed for this. Ask your doctor whether anything is needed."
Never imply that missed doses or a medicine caused, or will fix, a lab value. Always show: "This is a conversation prompt, not a diagnosis."

## 3.3 Lab trends [MUST]
With 2+ reports: per biomarker a sparkline, delta, and **Better / Worse / Stable** relative to the normal range (movement toward the range is better), plus a Recharts trend chart with the normal band shaded.

## 3.4 Dose alerts (`notifications.ts`) [MUST for in-app alarm; SHOULD for the rest]
- **Times:** per-slot defaults 08:00 / 14:00 / 21:00, editable, toggle per slot.
- **[MUST] In-app alarm** (app open): full-screen sheet "Time for your Morning medicines", one card per due medicine with **pill photo, name, dose, meal nudge**. Buttons: **Taken**, **Skip** (opens the missed-dose safety sheet), **Taken all**, **Snooze** (5 / 10 / 30 min). Gentle repeating WebAudio sound (no audio files) up to 20 s with a Sound toggle, plus `navigator.vibrate`.
- **[MUST] Scheduler:** check every 15 s while open. On open/foreground show a catch-up banner "You have 2 overdue doses" with quick Taken / Missed. Snoozed doses re-alert at the new time. **Next-dose countdown** on Today.
- **[MUST] Demo helper:** a Settings button **"Test alarm now"** that fires the alarm sheet immediately with the current demo medicines (so the demo never waits for a clock).
- **[SHOULD] System notifications:** service worker, `registration.showNotification` with "Taken" and "Snooze 10 min" actions; click opens the alarm sheet. Ask permission only when the user turns reminders on, with a plain explanation; clear message if denied.
- **[SHOULD] Calendar export (`ics.ts`):** `.ics` with recurring event and `VALARM` per medicine/time until the end date.
- **Honest limitation (Settings and README):** web notifications fire only while the app or tab is running. Recommend installing the PWA and using the calendar export as backup.

## 3.5 Caregiver tools (`caregiver.ts`) [SHOULD for items 1–3; COULD for the weekly summary]
1. Profile fields: caregiver name and WhatsApp number (country code).
2. **Missed-dose escalation:** if a dose stays unmarked N minutes after its alert (default 60, editable), show "Still not marked: Metformin 500mg (9:00 PM)" with **"Message caregiver on WhatsApp"** → `https://wa.me/<number>?text=<prefilled>`, e.g. "Hi Sneha, Ravi hasn't marked his 9:00 PM Metformin 500mg yet. Please check on him. (MediTrack Lite)". The app never sends automatically.
3. **Profile switcher UI** (data already profile-ready): name, age, sex, language, relation, caregiver; fully separate data; header switcher and "Managing: [name]" label.
4. [COULD] Weekly Caregiver summary card.

## 3.6 Refill alerts [SHOULD]
"Metformin: 3 days left, refill soon" on Today and Schedule, with "Copy refill message".

## 3.7 Emergency card [COULD]
Printable one-page card: name, age, blood group, allergies, conditions, current medicines with doses, emergency contact. Print and Copy as text.

## 3.8 Stage 3 acceptance tests
1. The Brief shows medicines (thumbnails), adherence with the Metformin-Night pattern, labs with arrows, personalised questions, and prints as one clean A4 page.
2. "Copy as text" yields a readable WhatsApp message.
3. Demo shows Hemoglobin Normal → Low as **Worse**, glucose and HbA1c as **Better**.
4. The Metformin insight appears in Demo Mode with the correct adherence number.
5. A generated brief appears on the timeline.
6. "Test alarm now" shows the alarm sheet with pill photos; Snooze 5 min re-alerts; Taken updates the ring.
7. Overdue beyond the escalation time shows the caregiver banner; the WhatsApp link has the correct name and medicine.
8. The `.ics` export imports into a calendar with correct recurring times (if built).
Add Vitest tests for `brief.ts` questions, `insights.ts` rules, scheduler snooze/overdue logic, and the WhatsApp message builder. No console errors.

**GATE 3 (you):** this is the signature feature. Generate the Brief in Demo Mode, print it to PDF, and read every line as a judge would. Fix wording, layout and numbers now.

---
---

# PROMPT 4 OF 5: Languages, accessibility, data ownership, PWA, documentation

Continue the same project. Do not rewrite working files unless needed. Do NOT ask me questions. If this stage is too large, make the cuts yourself in this order: PWA polish, Marathi glossary depth, read-aloud, and state every cut in the README.

## 4.1 Multilingual EN / हिन्दी / मराठी (`i18n.ts`) [MUST]
Fill in Hindi and Marathi for the full UI (labels, buttons, errors, alarm text, WhatsApp templates) and complete HI/MR glossary text; add the header language switcher (choice persists; switching mid-result updates it). Add a Vitest test that every EN key exists in HI and MR. Level 2 outputs follow the selected language. Keep wording simple and conversational; add a README note: "Hindi/Marathi text is simplified wording, reviewed informally, not clinical translation."

## 4.2 Accessibility and elder-friendly mode [MUST]
Large-text toggle (125% / 150%), high-contrast toggle, 44 px touch targets, ARIA labels, visible focus rings, full keyboard operation, status never by colour alone, [SHOULD] "read this aloud" (SpeechSynthesis in the selected language, with a notice if no voice). The alarm sheet, scan flow and Doctor Brief must work with keyboard and screen reader. Large text must not break layout at 360 px.

## 4.3 Data ownership and Settings [MUST]
Settings: profile, language, theme, text size, reminders and sound, caregiver, Gemini key (masked, Clear, Remember toggle, "Test key and find models"), model, Demo Mode, AI call counter. Export all data as JSON (photos as base64 when "Include photos" is ticked; **never the key**); import validated by zod; "Delete all my data" (including IndexedDB) with confirmation. Privacy card with the free-tier wording from Prompt 2A.

## 4.4 PWA [SHOULD]
Manifest and service worker; the app installs and opens offline (cache the app shell; English OCR data already bundled and precached). The same service worker handles notification actions.

## 4.5 Documentation deliverables [MUST]
1. Complete `README.md`: overview; quick start; **how to get a free Gemini key from Google AI Studio and where to paste it**; Demo Mode; a **requirement → feature → file mapping table**; the **Signature Feature section** (what, who, why); a **Level 1 vs Level 2 table**; beyond-the-brief features table; the reference-range table with disclaimer; the safety design (guard with OCR cross-check, review-before-save, never advise); **known limitations** (browser-side key visible to anyone using the browser and production needs a backend proxy; free-tier limits and data-use notice; notifications need the app running; OCR weak on handwriting; no pill identification by design; anything cut); future scope for the remaining 75%.
2. `DEMO_SCRIPT.md` (see Prompt 5).
3. `JUDGING_CHECKLIST.md` (see Prompt 5).

## 4.6 Stage 4 acceptance tests
1. Hindi and Marathi switching changes UI text, explanations, alarm text and WhatsApp messages.
2. Export → delete all → import restores everything including photos; the key is never in the export.
3. Two profiles keep fully separate data.
4. Keyboard-only navigation works across pages and the alarm sheet; large text intact at 360 px.
5. Refresh loses nothing; Demo Mode switching never deletes real data.
6. After first load with the network disabled, the app works fully with Level 1, including English OCR.
7. All earlier tests pass; `npm run build` and `vitest` succeed with no console errors.

**GATE 4 (you):** run `npm run build` and open the production build (`npm run preview`). Test on your phone if possible. Fix anything that only breaks in the build.

---
---

# PROMPT 5 OF 5: Judge-ready polish and freeze

Continue the same project. Do NOT ask me questions. Do not add new features. This stage is polish, documentation and verification only.

## 5.1 First-impression screen [MUST]
In Demo Mode, the first screen after load must tell the story in 5 seconds: a dismissible welcome card above the Today page: **"Meet Ravi, 58. He takes 4 medicines, missed his night Metformin 3 times this week, and just got a lab report full of jargon. MediTrack Lite connects all of it."** with one button, "Start the 2-minute tour". The tour is a short guided overlay (5 steps, skippable, keyboard accessible) that highlights: Today → Lab Report (Analyze) → Timeline → Doctor Brief → Settings. It must not block the app.

## 5.2 `DEMO_SCRIPT.md`: a rehearsed 2-minute path [MUST]
Exactly this order, with a timing for each step and a **fallback line** for each risky step:
1. **0:00** Welcome card, state the problem in one sentence.
2. **0:10** Today: mark one dose Taken (ring moves), tap Missed on another (safety sheet).
3. **0:30** "Test alarm now": show the alarm with pill photos, tap Taken all. *Fallback: skip; say system notifications work only while the app runs.*
4. **0:45** Lab Report: Analyze → rule-based results appear instantly → AI badge → "Verified by rules". Show the Hemoglobin Low alert. *Fallback: the badge stays "Rule-based (offline)"; say that is the design.*
5. **1:10** Insights card: Metformin adherence next to HbA1c. Say "a conversation prompt, not a diagnosis".
6. **1:20** Doctor Brief: personalised questions, trend arrows, Print preview. **This is the closer.**
7. **1:45** Scan the sample prescription → confirm 3 medicines. *Fallback: skip if short on time; mention it in Q&A.*
8. **1:55** One closing line: "Everything runs in your browser, works offline, free to run."
Include a **90-second short version** (steps 1, 4, 6 only) and **a pre-demo checklist** (Demo Mode ON, Reset demo data, sound on, brightness up, laptop plugged in, hotspot as backup, tab zoom 100%, screen recording of the run saved as a fallback video).

## 5.3 `JUDGING_CHECKLIST.md` [MUST]
A table: each problem-statement requirement → exact page and control to click → the file that implements it. Also a "Beyond the brief" section and a "Safety design" section (rules decide status, OCR cross-check, review before save, dosage-advice blocker, never diagnoses).

## 5.4 `QA_CHEATSHEET.md`: likely judge questions with 2-sentence answers [MUST]
Cover at least: Why not just ask an AI? (rules decide, AI explains, verification badge) · What if the AI is wrong? (guard + review table) · Is it safe for medical use? (education only, never advises, disclaimer) · Where is my data? (browser only, export/delete) · Why is the API key in the browser? (hackathon scope, free-tier BYO key, production needs a backend proxy) · What about handwriting? (Level 2 + mandatory review) · How would it scale? (profiles, backend sync, clinician sharing) · Why Hindi/Marathi? (target users) · What would you build in the remaining 75%? (list from README future scope) · How is this different from a pill-reminder app? (reports + adherence + brief on one timeline).

## 5.5 Final verification [MUST]
1. Run all acceptance tests from Prompts 1–4 and fix failures.
2. Run the 2-minute demo script end to end three times in Demo Mode; fix anything that stutters, shifts layout, or shows a console error.
3. Check at 360 px, 768 px and 1440 px widths, light and dark themes, and large-text mode.
4. Run `npm run build`; confirm no warnings that affect behaviour; confirm no external network requests in Demo Mode.
5. Confirm no `TODO`, no "coming soon", no temporary stage stub remains (the Doctor Brief and Scan card stubs must be gone), and no `any` in `lib/`.
6. Confirm the README, DEMO_SCRIPT, JUDGING_CHECKLIST and QA_CHEATSHEET exist and match the final app.
Finish by printing: what was built, what was cut and why, and the three riskiest things to rehearse before demoing.

**FREEZE RULE (for you):** once Prompt 5 passes, stop adding features. Spend the remaining time rehearsing the demo script, recording a backup video of a clean run, and deploying a free hosted copy (Netlify/Vercel) so you can show the app from any device.
