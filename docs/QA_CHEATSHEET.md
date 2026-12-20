# MediTrack Lite — Judge Q&A Cheat Sheet (v2.0)

**Why not just ask an AI chatbot?**
LLMs can misread numbers or hallucinate statuses. In MediTrack Lite, a deterministic, unit-tested rules engine always decides lab statuses, and AI only rephrases explanations warmly with a verification badge.

**What if the AI is wrong?**
Our hallucination guard compares AI outputs against the rules-engine values and replaces dosage-advice phrases automatically. When any value disagrees, the UI flags **"Check original report"** and keeps the rules value.

**Is it safe for medical use?**
MediTrack Lite is strictly for education and personal organization, not diagnosis or treatment. It carries a permanent disclaimer on every page and explicitly warns users never to double a missed dose or adjust medication without their doctor.

**Where is my health data stored?**
All patient profiles, schedules, dose logs, and lab reports stay privately in the browser (`localStorage`), with JSON backup export/import and one-click delete. In Demo Mode, zero external network calls are made.

**How is the Gemini API key protected?**
Instead of storing keys in the browser, live Level 2 requests route through the server-side Express proxy (`/api/gemini/*`) using `GEMINI_API_KEY` from environment secrets. Users never see or paste raw API keys.

**How does it handle prescription handwriting or noisy text?**
Printed text parses reliably offline via regex and alias priority. When AI is enabled for photo/prescription drafts, everything lands in an editable review stage before saving.

**How would it scale beyond the hackathon?**
The data model is already profile-ready (`profileId` separation). Next steps would add encrypted cloud sync, clinician-shared portals, verified clinical translations, and SMS/push caregiver relays.

**Why include Hindi and Marathi?**
Many Indian patients and caregivers manage medicines more comfortably in regional languages. Switching language instantly updates UI labels, biomarker glossary cards, and WhatsApp caregiver templates.

**How is this different from a pill-reminder app?**
Simple reminders only ping a clock. MediTrack Lite connects schedule adherence, lab report trends, medicine-to-lab conversation prompts, and a printable one-page Doctor Visit Brief on one unified timeline.
