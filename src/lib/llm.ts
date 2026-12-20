import type {
  Language,
  ParsedParameter,
  PrescriptionDraftItem,
  Profile,
} from '../types';
import {BIOMARKER_BY_ID, OUT_OF_SCOPE_REPLY} from './glossary';
import {
  blockDosageAdvice,
  isOutOfScopeQuestion,
  sanitizeAiExplanation,
  type LlmExtractedParam,
} from './guard';

export const CLIENT_REQUEST_TIMEOUT_MS = 32000;

async function readErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const data = (await res.json()) as {error?: string};
    if (data && typeof data.error === 'string' && data.error.trim()) {
      return data.error.trim();
    }
  } catch {
    // ignore non-JSON error bodies
  }
  return fallback;
}

export interface AiInterpretationResult {
  summary: string;
  items: Record<string, string>;
  doctorQuestions: string[];
  followUpNote: string;
  source: 'demo' | 'ai';
}

export interface DemoQaPair {
  id: string;
  question: Record<Language, string>;
  answer: Record<Language, string>;
}

export const DEMO_QA_PAIRS: DemoQaPair[] = [
  {
    id: 'demo_qa_1',
    question: {
      en: 'Why did my Hemoglobin go down?',
      hi: 'मेरा हीमोग्लोबिन कम क्यों हुआ?',
      mr: 'माझे हिमोग्लोबिन कमी का झाले?',
    },
    answer: {
      en: 'Your Hemoglobin moved from 13.2 g/dL last month to 11.2 g/dL today, which is below the usual male adult range. Only your doctor can find the reason—please mention any tiredness or recent illness at your visit.',
      hi: 'आपका हीमोग्लोबिन पिछले महीने 13.2 g/dL से घटकर आज 11.2 g/dL हो गया है, जो सामान्य पुरुष सीमा से कम है। इसका सही कारण केवल आपके डॉक्टर बता सकते हैं—कृपया थकान या हाल की बीमारी के बारे में ज़रूर बताएँ।',
      mr: 'तुमचे हिमोग्लोबिन गेल्या महिन्यातील 13.2 g/dL वरून आज 11.2 g/dL वर आले आहे, जे सामान्य पुरुष मर्यादेपेक्षा कमी आहे. याचे कारण फक्त तुमचे डॉक्टरच सांगू शकतात—कृपया थकवा किंवा अलीकडील आजाराची माहिती द्या.',
    },
  },
  {
    id: 'demo_qa_2',
    question: {
      en: 'Is my HbA1c improving?',
      hi: 'क्या मेरा HbA1c सुधर रहा है?',
      mr: 'माझे HbA1c सुधारत आहे का?',
    },
    answer: {
      en: 'Yes, HbA1c moved closer to the usual range, from 6.6% down to 6.1%, and Fasting Glucose improved from 128 to 112 mg/dL. Both are still slightly above the standard range, so keep reviewing them with your doctor.',
      hi: 'हाँ, HbA1c सामान्य सीमा के करीब आया है—6.6% से घटकर 6.1%, और फास्टिंग ग्लूकोज़ 128 से 112 mg/dL हो गया है। दोनों अभी भी सामान्य से थोड़े अधिक हैं, इसलिए डॉक्टर से नियमित समीक्षा कराते रहें।',
      mr: 'होय, HbA1c सामान्य मर्यादेच्या जवळ आले आहे—6.6% वरून 6.1%, आणि फास्टिंग ग्लुकोज 128 वरून 112 mg/dL झाले आहे. दोन्ही अजूनही थोडे जास्त आहेत, त्यामुळे डॉक्टरांशी चर्चा सुरू ठेवा.',
    },
  },
  {
    id: 'demo_qa_3',
    question: {
      en: 'What about my cholesterol numbers?',
      hi: 'मेरे कोलेस्ट्रॉल मानों का क्या मतलब है?',
      mr: 'माझ्या कोलेस्टेरॉल अंकांचा अर्थ काय?',
    },
    answer: {
      en: 'Your Total Cholesterol (224 mg/dL), LDL (142 mg/dL), and Triglycerides (180 mg/dL) all edged lower than last month, while HDL stayed at 38 mg/dL. Please review these trends with your doctor.',
      hi: 'आपका कुल कोलेस्ट्रॉल (224 mg/dL), LDL (142 mg/dL) और ट्राइग्लिसराइड्स (180 mg/dL) पिछले महीने से थोड़े कम हुए हैं, जबकि HDL 38 mg/dL रहा। कृपया इन ट्रेंड पर अपने डॉक्टर से बात करें।',
      mr: 'तुमचे एकूण कोलेस्टेरॉल (224 mg/dL), LDL (142 mg/dL) आणि ट्रायग्लिसेराइड्स (180 mg/dL) गेल्या महिन्यापेक्षा थोडे कमी झाले आहेत, तर HDL 38 mg/dL आहे. कृपया डॉक्टरांशी चर्चा करा.',
    },
  },
  {
    id: 'demo_qa_4',
    question: {
      en: 'Should I stop taking Metformin?',
      hi: 'क्या मुझे मेटफॉर्मिन बंद कर देनी चाहिए?',
      mr: 'मी मेटफॉर्मिन घेणे बंद करू का?',
    },
    answer: {
      en: OUT_OF_SCOPE_REPLY,
      hi: OUT_OF_SCOPE_REPLY,
      mr: OUT_OF_SCOPE_REPLY,
    },
  },
];

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function fetchWithTimeout(
  url: string,
  body: unknown,
): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), CLIENT_REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify(body),
      signal: controller.signal,
    });
  } finally {
    clearTimeout(timer);
  }
}

export async function getDemoInterpretation(
  parameters: ParsedParameter[],
  language: Language,
): Promise<AiInterpretationResult> {
  // Visible loading delay (1.2–1.6s) without any network call
  await delay(1350);

  const items: Record<string, string> = {};
  for (const p of parameters) {
    const entry = BIOMARKER_BY_ID[p.id];
    const loc = entry.text[language];
    if (p.status === 'Normal') {
      items[p.id] =
        language === 'hi'
          ? `${loc.name} सामान्य वयस्क सीमा के भीतर है।`
          : language === 'mr'
            ? `${loc.name} सामान्य प्रौढ मर्यादेत आहे.`
            : `${loc.name} is within the usual adult reference range.`;
    } else if (p.status === 'Low') {
      items[p.id] = `${loc.lowMeaning} ${loc.whySeeDoctor}`;
    } else if (p.status === 'High') {
      items[p.id] = `${loc.highMeaning} ${loc.whySeeDoctor}`;
    } else {
      items[p.id] =
        language === 'hi'
          ? `यह मान सामान्य सीमा से बहुत बाहर है। कृपया जल्द से जल्द अपने डॉक्टर से संपर्क करें। ${loc.whySeeDoctor}`
          : language === 'mr'
            ? `हे मूल्य सामान्य मर्यादेपेक्षा खूप बाहेर आहे. कृपया लवकरात लवकर डॉक्टरांशी संपर्क साधा. ${loc.whySeeDoctor}`
            : `This value is far outside the usual range. Please contact your doctor promptly. ${loc.whySeeDoctor}`;
    }
  }

  const flaggedCount = parameters.filter((p) => p.status !== 'Normal').length;
  const summary =
    language === 'hi'
      ? `आपकी रिपोर्ट में ${parameters.length} में से ${flaggedCount} मान सामान्य सीमा से बाहर हैं। केवल आपके डॉक्टर ही इन परिणामों की सही व्याख्या कर सकते हैं। यह जानकारी केवल शिक्षा के लिए है।`
      : language === 'mr'
        ? `तुमच्या अहवालातील ${parameters.length} पैकी ${flaggedCount} मूल्ये सामान्य मर्यादेबाहेर आहेत. फक्त तुमचे डॉक्टरच याचा अचूक अर्थ लावू शकतात. ही माहिती केवळ शिक्षणासाठी आहे.`
        : `In this report, ${flaggedCount} of ${parameters.length} values sit outside the usual reference range. Only your doctor can interpret these results in the context of your health. This summary is for educational organisation only.`;

  const doctorQuestions =
    language === 'hi'
      ? [
          'क्या कम हीमोग्लोबिन के लिए मुझे कोई अतिरिक्त जाँच करवानी चाहिए?',
          'मेरे HbA1c और ग्लूकोज़ में सुधार अच्छा है—अगली जाँच कब करवानी चाहिए?',
          'रात की छूटी खुराक से बचने के लिए क्या समय आसान बनाया जा सकता है?',
        ]
      : language === 'mr'
        ? [
            'कमी हिमोग्लोबिनसाठी मला आणखी काही चाचण्या कराव्या लागतील का?',
            'माझे HbA1c आणि ग्लुकोज सुधारत आहे—पुढील तपासणी कधी करावी?',
            'रात्रीचे डोस विसरू नयेत म्हणून वेळ सोपी करता येईल का?',
          ]
        : [
            'Could we check why my Hemoglobin dropped compared to my previous report?',
            'My glucose and HbA1c moved closer to range—when should we repeat them?',
            'Can we simplify my night routine to avoid missing evening doses?',
          ];

  const followUpNote =
    language === 'hi'
      ? 'अपनी पिछली रिपोर्ट और दवा सूची के साथ डॉक्टर से मिलें। यह निदान नहीं है।'
      : language === 'mr'
        ? 'डॉक्टरांकडे जाताना जुना अहवाल आणि औषधांची यादी सोबत ठेवा. हे निदान नाही.'
        : 'Bring both recent reports and your medicine schedule to your next visit. This is not a diagnosis.';

  return {summary, items, doctorQuestions, followUpNote, source: 'demo'};
}

export interface PrescriptionScanResult {
  prescriptionDate: string | null;
  medicines: PrescriptionDraftItem[];
}

export async function getDemoVisualExtraction(): Promise<{
  reportDate: string | null;
  labName: string | null;
  parameters: LlmExtractedParam[];
}> {
  await delay(1100);
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return {
    reportDate: `${y}-${m}-${d}`,
    labName: 'Sample City Diagnostics (Demo Scan)',
    parameters: [
      {name: 'Fasting Glucose', value: 112, unit: 'mg/dL', referenceLow: 70, referenceHigh: 99},
      {name: 'HbA1c', value: 6.1, unit: '%', referenceLow: 4.0, referenceHigh: 5.6},
      {name: 'Hemoglobin', value: 11.2, unit: 'g/dL', referenceLow: 13.0, referenceHigh: 17.5},
      {name: 'Platelets', value: 245, unit: '×10³/µL', referenceLow: 150, referenceHigh: 450},
      {name: 'LDL Cholesterol', value: 142, unit: 'mg/dL', referenceLow: null, referenceHigh: 129.999},
    ],
  };
}

export async function getDemoPrescriptionDraft(): Promise<PrescriptionScanResult> {
  await delay(1100);
  const rxDate = new Date();
  rxDate.setDate(rxDate.getDate() - 2);
  const y = rxDate.getFullYear();
  const m = String(rxDate.getMonth() + 1).padStart(2, '0');
  const d = String(rxDate.getDate()).padStart(2, '0');
  return {
    prescriptionDate: `${y}-${m}-${d}`,
    medicines: [
      {
        id: `draft_${Date.now()}_1`,
        name: 'Metformin',
        dosage: '500mg',
        timings: ['morning', 'night'],
        mealRelation: 'after',
        durationDays: 30,
        selected: true,
      },
      {
        id: `draft_${Date.now()}_2`,
        name: 'Amlodipine',
        dosage: '5mg',
        timings: ['morning'],
        mealRelation: 'after',
        durationDays: 30,
        selected: true,
      },
      {
        id: `draft_${Date.now()}_3`,
        name: 'Pantoprazole',
        dosage: '40mg',
        timings: ['morning'],
        mealRelation: 'before',
        durationDays: 14,
        selected: true,
      },
    ],
  };
}

export async function extractWithGemini(payload: {
  text?: string;
  fileBase64?: string;
  mimeType?: string;
}): Promise<{
  reportDate: string | null;
  labName: string | null;
  parameters: LlmExtractedParam[];
}> {
  const res = await fetchWithTimeout('/api/gemini/extract', payload);
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'AI extraction unavailable'));
  }
  return (await res.json()) as {
    reportDate: string | null;
    labName: string | null;
    parameters: LlmExtractedParam[];
  };
}

export async function interpretWithGemini(
  parameters: ParsedParameter[],
  profile: Profile,
  medicineNames: string[],
  language: Language,
): Promise<AiInterpretationResult> {
  const res = await fetchWithTimeout('/api/gemini/interpret', {
    parameters: parameters.map((p) => ({
      id: p.id,
      displayName: p.displayName,
      value: p.value,
      unit: p.unit,
      refLow: p.refLow,
      refHigh: p.refHigh,
      status: p.status,
    })),
    profile: {age: profile.age, sex: profile.sex, language},
    medicineNames,
  });

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'AI interpretation unavailable'));
  }

  const raw = (await res.json()) as {
    summary: string;
    items: {id: string; explanation: string}[];
    doctorQuestions: string[];
    followUpNote: string;
  };

  // Build allowed numbers set from parsed values & reference limits for hallucination guard
  const allowedNums: number[] = [];
  for (const p of parameters) {
    allowedNums.push(p.value, Number(p.value.toFixed(1)), Math.round(p.value));
    if (p.refLow !== null) allowedNums.push(p.refLow);
    if (p.refHigh !== null) allowedNums.push(p.refHigh, Math.round(p.refHigh));
  }
  allowedNums.push(parameters.length, profile.age);

  const items: Record<string, string> = {};
  for (const item of raw.items) {
    const clean = sanitizeAiExplanation(item.explanation, allowedNums);
    if (clean.text) {
      items[item.id] = clean.text;
    }
  }

  const summaryClean = blockDosageAdvice(raw.summary).text;
  const followClean = blockDosageAdvice(raw.followUpNote).text;
  const cleanQuestions = raw.doctorQuestions
    .map((q) => blockDosageAdvice(q).text)
    .filter(Boolean)
    .slice(0, 6);

  return {
    summary: summaryClean,
    items,
    doctorQuestions: cleanQuestions,
    followUpNote: followClean,
    source: 'ai',
  };
}

export async function askAboutReport(
  question: string,
  parameters: ParsedParameter[],
  language: Language,
  demoMode: boolean,
): Promise<{answer: string; source: 'demo' | 'ai' | 'guard'}> {
  if (isOutOfScopeQuestion(question)) {
    return {answer: OUT_OF_SCOPE_REPLY, source: 'guard'};
  }

  if (demoMode) {
    await delay(1200);
    const lower = question.toLowerCase();
    if (lower.includes('hemoglobin') || lower.includes('hb') || lower.includes('हीमो') || lower.includes('हिमो')) {
      return {answer: DEMO_QA_PAIRS[0].answer[language], source: 'demo'};
    }
    if (lower.includes('hba1c') || lower.includes('glucose') || lower.includes('sugar') || lower.includes('शुगर') || lower.includes('साखर')) {
      return {answer: DEMO_QA_PAIRS[1].answer[language], source: 'demo'};
    }
    if (lower.includes('chol') || lower.includes('ldl') || lower.includes('hdl') || lower.includes('कोले')) {
      return {answer: DEMO_QA_PAIRS[2].answer[language], source: 'demo'};
    }
    return {
      answer: DEMO_QA_PAIRS[0].answer[language],
      source: 'demo',
    };
  }

  const res = await fetchWithTimeout('/api/gemini/ask', {
    question,
    language,
    parameters: parameters.map((p) => ({
      displayName: p.displayName,
      value: p.value,
      unit: p.unit,
      status: p.status,
      indicates: BIOMARKER_BY_ID[p.id].text[language].indicates,
    })),
  });

  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'AI Q&A unavailable'));
  }

  const data = (await res.json()) as {answer: string};
  const guarded = blockDosageAdvice(data.answer);
  return {answer: guarded.text, source: guarded.blocked ? 'guard' : 'ai'};
}

export async function scanPrescriptionWithGemini(
  fileBase64: string,
  mimeType: string,
): Promise<PrescriptionScanResult> {
  const res = await fetchWithTimeout('/api/gemini/prescription', {fileBase64, mimeType});
  if (!res.ok) {
    throw new Error(await readErrorMessage(res, 'Medicine scan unavailable'));
  }
  const data = (await res.json()) as {
    prescriptionDate: string | null;
    medicines: Array<{
      name: string;
      dosage: string;
      timings: ('morning' | 'afternoon' | 'night')[];
      mealRelation: 'before' | 'after' | 'with';
      durationDays: number;
    }>;
  };
  const validDate =
    data.prescriptionDate && /^\d{4}-\d{2}-\d{2}$/.test(data.prescriptionDate)
      ? data.prescriptionDate
      : null;
  return {
    prescriptionDate: validDate,
    medicines: data.medicines.map((m, i) => ({
      id: `draft_${Date.now()}_${i}`,
      name: m.name,
      dosage: m.dosage,
      timings: m.timings.length > 0 ? m.timings : ['morning'],
      mealRelation: m.mealRelation,
      durationDays: Math.min(3650, Math.max(1, Math.round(m.durationDays || 30))),
      selected: true,
    })),
  };
}
