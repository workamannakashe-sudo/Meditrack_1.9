# MediTrack Lite (PS 07) — Staged Build Prompts v3

**How to use:** Send **Prompt 1**, wait until it builds and runs, then send **Prompt 2**, then **Prompt 3**, each in the same project/chat. Each later prompt starts with "Continue the same project". If a stage is too large for the tool, say "continue" and it should resume.

**Priority tags used below:** **[MUST]** = required, build first. **[SHOULD]** = build if the stage has room. **[COULD]** = first to cut. When you cut something, make the cut yourself, do not ask me, and list it under "Known limitations" in the README.

---
---

# PROMPT 1 OF 3 — Core app (copy everything below this line)

You are a senior full-stack engineer, product designer and medical-informatics-aware QA lead. Build a complete, polished, working web app called **MediTrack Lite** for a hackathon (Vibe-A-Thon, Sipna Coders Club, Round 1, **Problem Statement 07: Medication Schedule & Clinical Report Explainer**). This is the 25% micro-project and will later be extended to 100%, so keep the code modular. Do NOT ask me questions. No placeholders, TODOs, fake buttons or "coming soon" items: every control that exists must really work. Build in this stage only what is listed here, then self-review against the checklist at the end.

## 1. Product
A personal health companion combining (1) prescription schedule management, (2) dose adherence tracking and (3) lab report translation into plain language, on ONE timeline. Design goals:
1. Connect medicines, adherence and labs in one place.
2. The rules engine always decides lab status. AI only explains (hallucination guard).
3. Fully usable offline with rules; better with AI when available.
4. Private by default: all data stays in the browser.

## 2. Stack (fixed)
React 18 + Vite + TypeScript (strict, no `any` in `lib/`) + Tailwind CSS. Single-page app, no backend. State: Zustand. Persistence: `localStorage` through one `storage.ts` (swap-ready for a DB). Charts: Recharts. Icons: lucide-react. Dates: date-fns. Validation: zod. Tests: Vitest.
Gemini is called from the browser with a **user-entered key in Settings**, stored in `sessionStorage` only, sent in the `x-goog-api-key` header, never hardcoded, logged, exported or placed in a URL. Model name is one constant `GEMINI_MODEL`, default `"gemini-2.5-flash"`, editable in Settings. Add a code comment: "Verify this model id against the current Gemini API docs; update if retired."

```
src/
  components/  Header, TabBar, DemoBanner, Disclaimer, EngineBadge, StatusChip,
               RangeBar, ProgressRing, Toast, EmptyState, Modal
  pages/       Today, Schedule, LabReport, Timeline, Settings
  lib/         labEngine.ts, glossary.ts, llm.ts, guard.ts, doses.ts,
               timeline.ts, demoData.ts, storage.ts, i18n.ts
  store/       state + selectors
  types.ts
```
(Doctor Brief, insights, brief.ts, notifications.ts, export.ts are added in Prompts 2–3. Leave the nav slot for Doctor Brief visible but route it to a simple "Added in the next stage" page ONLY during this stage; it is replaced in Prompt 2.)

## 3. Global behaviour

### 3.1 Demo Mode (header switch, default ON at first launch) [MUST]
**ON:** load the demo profile and data in section 3.3. Every Level 2 (AI) action returns **pre-written cached answers** with no network call and no key, after a fake 1.2–2 s delay so loading states are visible. Cache answers for the demo reports and the 4 demo Q&A pairs. A thin banner on every page: "DEMO MODE: sample patient, no real AI calls". Demo data uses storage namespace `mt_demo_*`. A "Reset demo data" button exists in Settings.
**OFF (real mode):** clean empty app with friendly empty states; data in `mt_real_*`. Level 2 uses real Gemini with the Settings key. If there is no key, or the call fails or exceeds 15 s, silently fall back to Level 1 and show the badge "Rule-based (offline)". Never crash, never a blank screen.
Switching modes never deletes either dataset and shows a confirm toast.

### 3.2 Engine and verification badges [MUST]
Every analysis result shows "Rule-based" or "AI-enhanced (Gemini)" plus "✅ Verified by rules" or "⚠️ Check original report".

### 3.3 Demo dataset (build exactly this)
Define **day 0 = today**. All medicines have start date = day −6. Dose history covers days −6 to −1; today has Morning doses Taken and the rest Pending.
- **Profile:** Ravi Deshmukh, 58, Male, English.
- **Medicines:** (1) Metformin 500mg, Morning + Night, After food, 60 days. (2) Atorvastatin 10mg, Night, After food, 60 days. (3) Pantoprazole 40mg, Morning, Before food, 14 days. (4) Vitamin D3 1000 IU, Morning, After food, 30 days.
- **Dose history:** about 78% taken overall for days −6 to −1. Missed doses clustered on Metformin Night doses (the pattern the app should notice). Seed missed reasons: mostly "Forgot".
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
Trends: glucose, HbA1c and cholesterol improve; Hemoglobin falls from Normal (13.2) to **Low** (11.2) and is flagged.

### 3.4 Layout [MUST]
Six areas: Today · Schedule · Lab Report · Timeline · Doctor Brief · Settings. Sticky bottom tab bar on mobile, top tabs on desktop. Header: app name, Demo Mode switch. Footer on every page: the permanent disclaimer (section 7).

## 4. Core requirements

### 4.1 Prescription Schedule Builder [MUST]
Fields (inline validation errors):
- Medicine name: required, 2–60 chars, autocomplete from exactly these 30 (free text always allowed): Metformin, Atorvastatin, Amlodipine, Telmisartan, Losartan, Pantoprazole, Levothyroxine, Aspirin, Clopidogrel, Glimepiride, Vildagliptin, Paracetamol, Cetirizine, Azithromycin, Amoxicillin, Vitamin D3, Vitamin B12, Iron, Calcium, Omeprazole, Rabeprazole, Montelukast, Metoprolol, Rosuvastatin, Ecosprin, Folic acid, ORS, Multivitamin, Ibuprofen, Ramipril.
- Dosage: required free text ("500mg", "1 tablet", "5 ml").
- Timing: multi-select chips Morning / Afternoon / Night, at least one.
- Meal relation: Before food / After food (required); "With food" optional third choice.
- Duration in days (1–3650) and start date (default today).
- Optional: notes, "pills in stock".
Actions: add, edit, delete (confirm), pause/resume. List shows timings, meal relation, start/end date, days left, "Completed" tag, and "Low stock" tag. Completed or paused medicines generate no doses. A medicine starting in the future generates no doses until its start date.

### 4.2 Interactive Dose Adherence [MUST]
- Dose slot = medicine × timing × date; states `pending`, `taken`, `missed`; visually "overdue" when its window passed unmarked. Windows: Morning 06:00–11:59, Afternoon 12:00–16:59, Night 17:00–23:59.
- Today page: slots grouped Morning/Afternoon/Night, each row showing medicine, dosage, meal relation with a food icon, and **Taken / Missed** buttons. Pressing again changes or undoes the state; marking time is stored.
- Daily adherence = Taken ÷ slots scheduled today, as an animated progress ring ("3 of 5 taken") plus Pending and Missed counts.
- 7-day bar chart with average line, plus per-medicine adherence bars. Unmarked past slots count as Missed.
- Streak: consecutive days with 100% adherence.
- Tapping Missed opens the **Missed-dose safety sheet**: "Don't double the next dose. Check your medicine leaflet or ask your pharmacist or doctor what to do for this medicine." with reason chips (Forgot / Felt unwell / Ran out / Side effects / Other), saved per dose. Choosing "Side effects" adds "Please tell your doctor about this soon." [MUST]

### 4.3 Report Ingestion [MUST]
1. **Paste text** into a large monospace box.
2. **Upload .txt or .csv** via FileReader, max 200 KB; reject other types with a clear message.
3. **Upload image (PNG/JPG) or PDF** (Gemini accepts `application/pdf` inline). This is Level 2 only. Demo Mode returns a cached extraction. Without AI show: "Image reading needs AI. Add a Gemini key in Settings, or paste the values as text." Limit files to 10 MB.
Also: "Use sample report", "Clear", optional report date (default today) and lab name. Parse 5–12+ biomarkers.

### 4.4 Reference Range Comparison [MUST]
Table: Test · Your value · Reference range · **Range bar** (normal zone shaded, value marker) · **Status chip** (Normal / Low / High / Critical, each with an icon, never colour alone).
- If the report contains its own range (e.g. "Hb 11.2 g/dL (12.0–15.5)") use it and show "Range from your report"; otherwise use the glossary range and show "Standard adult range". Sex-specific ranges come from the active profile.
- Critical → sticky red alert: "⚠️ [Test] is far outside the usual range. Please contact your doctor promptly." All-normal → calm green summary.
- Summary tiles: parameters read, normal, need attention, critical.
- A collapsible **"Not recognised"** list shows every line that was skipped, with reason.

### 4.5 Plain-Language Explanations [MUST]
Per parameter card: **"What it indicates"** and, if abnormal, **"Why it needs your doctor's attention"**. Calm, simple, non-diagnostic. Each card ends with the one-line disclaimer. Level 1 text from the glossary; Level 2 text from Gemini.

### 4.6 Unified Timeline [MUST]
Vertical chronological feed (newest first, toggle oldest first) merging: medicine started/completed/paused/deleted, each dose Taken and Missed with time, each lab report (summary plus abnormal values), and (real mode) manual notes. Date headers, colour-coded dots (blue medicine, green taken, red missed, purple lab, grey note), filter chips (All / Doses / Labs / Notes), date range (7 days / 30 days / All). Tapping a lab event opens that report. Top strip: weekly adherence % bars aligned with lab dates. [SHOULD for the strip, MUST for the feed]
Deleting a medicine keeps its history and marks it "deleted medicine" on the timeline.

### 4.7 "Analyze Lab Report" action [MUST]
1. Click: button disabled, spinner, "Analyzing…".
2. **Level 1 runs first** and renders results immediately (target < 300 ms).
3. If Level 2 is available, show "Enhancing with AI…"; on completion upgrade explanations and show "AI-enhanced (Gemini)".
4. On any Level 2 failure keep Level 1 results and show "AI unavailable, showing rule-based results". Never lose displayed data.
5. Save to report history (deletable).

## 5. The two AI levels

### 5.1 Level 1 — `labEngine.ts` (offline) [MUST]
**Parsing:**
- Process line by line; also split on semicolons and commas when a line holds several tests.
- Find a biomarker by alias (case-insensitive, word-boundary safe); take the **first number after the alias**, tolerating separators `: - = tab spaces`, unit text and "(ref …)" text.
- **Alias priority:** HbA1c / "Hemoglobin A1c" / "Glycated hemoglobin" BEFORE Hemoglobin; "LDL", "LDL-C", "LDL cholesterol" and "HDL", "HDL-C", "HDL cholesterol" BEFORE Total Cholesterol; "Hb" and "Hgb" alias Hemoglobin. One biomarker per line (first match wins). Duplicates: keep the first, list the rest in "Not recognised".
- Numbers: decimals, thousands separators (245,000), decimal comma ("6,1"). **If no unit is written, assume the glossary's default unit** (e.g. Hb 11.2 → g/dL).
- **Platelets:** value > 1000 → divide by 1000; "lakh" → multiply by 100 (2.45 lakh = 245); "x10^3/uL", "×10³/µL", "/cumm" handled.
- **mmol/L conversion:** glucose ×18; total, LDL and HDL cholesterol ×38.67; triglycerides ×88.57. **HbA1c in mmol/mol (IFCC):** % = 0.09148 × IFCC + 2.152. Show "converted from <unit>".
- Plausibility: negative values or values beyond 20× the upper limit go to "Not recognised".
- Extract the report's own range when written as `(a–b)` or `Ref: a - b`.
**Status:** `Critical` if value < critLow or value ≥ critHigh; else `Low` if value < low; else `High` if value > high; else `Normal`. Round only for display, never for comparison.

### 5.2 Glossary — `glossary.ts` (EN + HI + MR text) [MUST for EN, SHOULD for HI/MR in this stage; Prompt 3 completes them]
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

Each entry: `aliases[]`, `unit`, ranges, critical thresholds, `indicates`, `highMeaning`, `lowMeaning`, `whySeeDoctor`, generic non-prescriptive lifestyle notes. Footnote: "Ranges vary by lab, age and sex. Your lab's range on the report takes priority."

### 5.3 Level 2 — Gemini extraction [MUST]
Input: raw text, or image/PDF as base64 inline data. Request with `responseMimeType: "application/json"` and this `responseSchema`:
```
{ "reportDate": string|null, "labName": string|null,
  "parameters": [ { "name": string, "value": number, "unit": string,
                    "referenceLow": number|null, "referenceHigh": number|null } ] }
```
System instruction: "Extract only values that literally appear in the report. Do not invent, estimate or infer any value. If something is unclear, omit it." Validate with zod, retry once on invalid JSON, then fall back to Level 1. Map names to glossary ids with the same alias logic; unknown parameters go to an "Other values (not in glossary)" table with no status.

### 5.4 Level 2 — Gemini interpretation [MUST]
Input: final rule-based parameters with statuses (NOT raw text), profile (age, sex, language), medicine names only. Output JSON: `{ "summary": string, "items": [{ "id": string, "explanation": string }], "doctorQuestions": [string], "followUpNote": string }`.
Prompt rules: warm tone; Class-8 reading level; max 150 words per abnormal item; write in the chosen language (English, Hindi or Marathi, simple spoken style); **never diagnose; never recommend, start, stop or change any medicine or dose; never say a result is "nothing to worry about"; say only the doctor can interpret it; end with a short disclaimer.** Normal values get one short reassuring sentence.

### 5.5 Level 2 — "Ask about my report" [SHOULD]
Chat box under results. The model receives only the parsed report plus glossary text and must answer from them. Out-of-scope questions (diagnosis, dosing, "should I stop my medicine") get exactly: "I can't advise on that. Please ask your doctor or pharmacist." Demo Mode ships 4 cached Q&A pairs. Level 1 shows 6 tap-to-answer FAQ chips served from the glossary.

### 5.6 Hallucination guard — `guard.ts` [MUST]
After any Level 2 extraction, run Level 1 on the same text and compare values (tolerance 1%).
- **Status always comes from the rules engine.**
- If LLM and rules disagree, or the LLM returns a value not present in the source text, mark the row "⚠️ Check original report" and use the rules value if it exists.
- Drop any explanation sentence containing a number that matches no parsed value.
- Show "✅ Verified by rules" only when every row agrees.
- Block and replace any LLM output matching dosage-advice patterns ("increase your dose", "stop taking", "take X mg", etc.) with: "Please ask your doctor or pharmacist about your medicines."
For image/PDF input (no source text to compare), mark the result "⚠️ Check original report" unless the user confirms the extracted values in an editable review table first. [MUST]

## 6. Design
Calm healthcare look. Teal primary `#0F8B8D`, white cards, soft shadows, `rounded-2xl`, generous spacing. Status colours with icons: Normal green, Low blue, High orange-red, Critical deep crimson. Light and dark theme. Font: Noto Sans (+ Noto Sans Devanagari). Skeleton loaders, toasts, animated ring, empty states with an icon and one clear action. Today page: greeting, progress ring, "Next dose: Metformin 500mg at 9:00 PM (in 42 min)", latest lab alert card, dose checklist. Lab Report page order: input → Analyze → summary tiles → critical alert → table with range bars → explanation cards → Ask box → history list.

## 7. Safety and quality rules
**Disclaimer (footer, every lab result):** "MediTrack Lite is for education and personal organisation only. It does not diagnose, treat or replace advice from a qualified doctor. Reference ranges vary by lab, age and sex. In an emergency, call your local emergency number."
- Never diagnose, prescribe, or start/stop/change a medicine or dose. Status is decided by rules only.
- Escape all rendered text; never use `dangerouslySetInnerHTML`; treat uploads as untrusted.
- Key in `sessionStorage` only, masked input, "Clear key" button.
- 15-second timeout with `AbortController` on every API call; friendly error messages, no stack traces.
- Day keys are local `YYYY-MM-DD`, never UTC.
- Edge cases that must work: empty or whitespace paste, non-lab text, duplicate tests, mixed units, decimal comma, one-value report, 30+ value report, medicine ending today, medicine starting in the future, offline use, refresh mid-analysis, switching Demo Mode on and off.

## 8. Stage 1 acceptance tests (self-review, fix failures, then finish)
1. Demo Mode ON: app opens populated, every built tab works, and the browser makes **zero** network calls.
2. Add "Amlodipine 5mg", Morning, After food, 7 days → appears on Today (Morning group) and Schedule with "7 days left".
3. Mark one dose Taken and one Missed → ring, 7-day chart and timeline update immediately; un-marking restores them.
4. Paste `Fasting Glucose 112 mg/dL, HbA1c 6.1%, Hb 11.2, Platelets 245000, LDL-C 142` → five parameters: Glucose 112 **High**, HbA1c 6.1 **High**, Hemoglobin 11.2 g/dL **Low** (Low for both male and female ranges), Platelets 245 **Normal**, LDL 142 **High**.
5. `Hemoglobin A1c: 9.2` parses as HbA1c (High), not Hemoglobin.
6. Glucose 40 or platelets 30 → **Critical** with the red alert.
7. A line with its own range `(12.0–15.5)` uses it and shows "Range from your report".
8. "Platelets 2.45 lakh" → 245, Normal. "Glucose 5.2 mmol/L" → about 94 mg/dL, Normal, labelled "converted". "HbA1c 48 mmol/mol" → about 6.5%.
9. Garbage text → friendly "No supported tests found" with the supported-test list.
10. Real mode, no key: Analyze runs Level 1 and shows "Rule-based (offline)" with no errors.
11. Real mode, valid key: Level 1 appears instantly, then "AI-enhanced (Gemini)" and "Verified by rules".
12. Simulated wrong LLM value → "Check original report" and the rules status kept.
13. LLM text containing "increase your dose" is replaced by the safe sentence.
14. Refresh loses nothing; switching Demo Mode never deletes real data.
Add Vitest tests for `labEngine` (cases 4–9), `doses` adherence maths, and `guard` (cases 12–13). No console errors; no `any` in `lib/`.

---
---

# PROMPT 2 OF 3 — Signature feature and insights

Continue the same project, MediTrack Lite. Do not rewrite working files unless needed. Do NOT ask me questions. Replace the Doctor Brief placeholder and add the items below.

## 2.1 SIGNATURE FEATURE: Doctor Visit Brief (`brief.ts`, `pages/DoctorBrief`) [MUST]
A one-page, print-ready, shareable summary from the user's own data:
1. Header: patient name, age, sex, date, "Prepared with MediTrack Lite".
2. **Current medicines table:** name, dose, timing, meal relation, days left.
3. **Adherence summary (7 or 30 days, selectable):** overall %, mini bar chart, and "most-missed medicine / time of day" (e.g. "Night doses of Metformin were missed 3 times"), plus "Most common reason: Forgot" from logged reasons.
4. **Latest lab results:** table with status chips, **trend arrows (↑ ↓ →) and change versus the previous report**, and a flag on anything Critical.
5. **"Questions to ask your doctor"**, 4–8 personalised, rule-based: one per abnormal value ("My HbA1c was 6.1% (high). Could we repeat it or add other tests?"); adherence below 80% ("I took only X% of my doses. Can the schedule be simplified?"); a repeatedly missed time slot; "Are any of my medicines affected by food or by each other?"; "Which side effects should make me call you?"; "When is my next follow-up test?". With Level 2 (or cached in Demo Mode), rephrase naturally in the chosen language.
6. An editable **"My symptoms / concerns"** box and a **"What changed since my last visit"** section (new or stopped medicines, lab deltas).
7. Footer disclaimer.
Actions: **Print / Save as PDF** (clean `@media print`, fits one A4 page, no nav), **Copy as text** (WhatsApp-friendly with emoji bullets), **Share** (Web Share API where available). Each generated brief is stored as a timeline event. Page shows a live preview exactly as it prints, with an edit panel for the notes box.

## 2.2 Medicine ↔ Lab Connection Insights (`insights.ts`) [MUST]
A card on Lab Report and Doctor Brief, rules only, never diagnosing or claiming causes:
- High HbA1c or glucose AND a diabetes medicine present (Metformin, Glimepiride, Vildagliptin) → "Your HbA1c is high. Your Metformin adherence this week was 64%. Please discuss this with your doctor."
- High LDL or cholesterol AND a statin present (Atorvastatin, Rosuvastatin) with adherence < 80% → similar wording.
- Low Hemoglobin AND no iron / B12 / folic acid listed → "Ask your doctor whether any supplement is needed." (no product recommendation)
- Abnormal value and no related medicine → "You have no medicine listed for this. Ask your doctor whether anything is needed."
Always show: "This is a conversation prompt, not a diagnosis."

## 2.3 Lab trends [MUST]
With 2 or more reports: per biomarker a sparkline, delta, and a **Better / Worse / Stable** tag relative to the normal range (movement toward the range is better), plus a full Recharts trend chart with the normal band shaded.

## 2.4 Refill and low-stock alerts [SHOULD]
From "pills in stock" and daily dose count, show "Metformin: 3 days left, refill soon" on Today and Schedule, with a "Copy refill message" for WhatsApp.

## 2.5 Stage 2 acceptance tests
1. The brief shows medicines, adherence with the Metformin-Night pattern, labs with trend arrows, and personalised questions, and prints as one clean A4 page.
2. "Copy as text" produces a readable WhatsApp message.
3. The demo shows the Hemoglobin Normal→Low trend as **Worse** and glucose/HbA1c as **Better**.
4. The Metformin insight appears in Demo Mode with the right adherence number.
5. A generated brief appears on the timeline.
Add Vitest tests for `brief.ts` question generation and `insights.ts` rules. No console errors.

---
---

# PROMPT 3 OF 3 — Languages, accessibility, reminders, profiles, data ownership

Continue the same project, MediTrack Lite. Do not rewrite working files unless needed. Do NOT ask me questions. If this stage is too large, make the cuts yourself in this order: Prescription scan, then Caregiver profiles, then Reminders, then PWA. State every cut in the README.

## 3.1 Multilingual EN / हिन्दी / मराठी (`i18n.ts`) [MUST]
Translate the full UI (labels, buttons, errors) and complete the HI + MR glossary text. Level 2 outputs follow the selected language. A language switcher in the header; the choice persists. Switching language mid-result updates the visible result.

## 3.2 Accessibility and elder-friendly mode [MUST]
Large-text toggle (125% / 150%), high-contrast toggle, 44px minimum touch targets, ARIA labels, visible focus rings, full keyboard operation, status never conveyed by colour alone, and a "read this result aloud" button using SpeechSynthesis in the selected language (show a notice if no voice is installed for that language). Large text must not break the layout at 360 px width.

## 3.3 Data ownership and Settings [MUST]
Settings page: profile, language, theme, text size, Gemini key (masked, Clear key) and model, Demo Mode, reminders. Export all data as JSON (never including the key); import JSON validated by zod; "Delete all my data" with confirmation. Privacy card: "Your data stays in this browser. If you add a Gemini key, lab values are sent to Google only for AI analysis."

## 3.4 Reminders (`notifications.ts`) [SHOULD]
Per-slot reminder times (defaults 08:00 / 14:00 / 21:00), on/off toggle, browser Notification permission request with a clear message if denied. While the tab or PWA is open, notify at the set time for pending doses. In-app "Next dose in 42 min" countdown on Today. Add a README note that web notifications do not fire when the browser is fully closed.

## 3.5 Caregiver and family profiles [SHOULD]
Multiple profiles (name, age, sex, language, relation), each with fully separate medicines, doses, reports and briefs. Header profile switcher and a large "Managing: [name]" label. A weekly "Caregiver summary" card (taken vs missed per person).

## 3.6 Prescription scan [COULD]
"Scan prescription photo" (Level 2): upload an image; Gemini extracts medicine, dose, frequency and duration into a **pre-filled editable draft** the user must confirm (never auto-save). Demo Mode returns a cached 3-medicine draft. Without AI show the same "needs a Gemini key" message as image reports.

## 3.7 PWA [COULD]
Manifest + service worker so the app installs and opens offline.

## 3.8 Documentation deliverables [MUST]
1. `README.md`: overview; quick start (`npm install`, `npm run dev`); how to set the Gemini key; Demo Mode explained; a **requirement → feature → file mapping table** for every item in the problem statement; a **Signature Feature section** (what it is; who it helps: patients and caregivers, especially older adults on several medicines; why it was built: appointments are short, people forget what to say, and tracking only matters if it changes the conversation); a table of beyond-the-brief features; the reference-range table with its disclaimer; the safety design (hallucination guard); **known limitations**, including that a browser-side Gemini key is visible to anyone using that browser and a production version needs a backend proxy, that notifications need an open tab, and anything cut; and future scope for the remaining 75%.
2. A **2-minute demo script** (numbered): Demo Mode → Today → mark doses → Analyze Lab Report (Level 1, then the AI badge) → insights and trends → Timeline → Doctor Brief → print.
3. A **Judging checklist** listing each requirement of the problem statement and the exact place in the app where a judge sees it.

## 3.9 Final acceptance tests (self-review and fix)
1. Hindi and Marathi switching changes UI text and explanations.
2. Export → delete all → import restores everything; the key is never in the export.
3. Two profiles keep fully separate data (if built).
4. A reminder fires at the configured time when permission is granted (if built).
5. Keyboard-only navigation works across all pages; large-text mode is intact at 360 px.
6. Refresh at any time loses nothing; Demo Mode switching never deletes real data.
7. All earlier stage tests still pass; `npm run build` and `vitest` succeed with no console errors.
