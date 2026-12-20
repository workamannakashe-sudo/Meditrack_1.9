import type {Language} from '../types';

export interface Translations {
  appName: string;
  demoBanner: string;
  demoMode: string;
  managing: string;
  disclaimer: string;
  tabs: {
    today: string;
    schedule: string;
    labs: string;
    timeline: string;
    brief: string;
    settings: string;
  };
  common: {
    save: string;
    cancel: string;
    delete: string;
    edit: string;
    close: string;
    clear: string;
    confirm: string;
    add: string;
    copy: string;
    copied: string;
    print: string;
    share: string;
    readAloud: string;
    stopReading: string;
    loading: string;
    morning: string;
    afternoon: string;
    night: string;
    beforeFood: string;
    afterFood: string;
    withFood: string;
    daysLeft: string;
    normal: string;
    low: string;
    high: string;
    critical: string;
    better: string;
    worse: string;
    stable: string;
  };
  today: {
    greeting: string;
    takenOf: string;
    pending: string;
    missed: string;
    streak: string;
    nextDose: string;
    allDone: string;
    latestLabAlert: string;
    viewReport: string;
    weeklyChart: string;
    perMedicine: string;
    markTaken: string;
    markMissed: string;
    overdue: string;
    refillSoon: string;
    copyRefill: string;
    emptyTitle: string;
    emptyDesc: string;
    emptyAction: string;
    caregiverSummary: string;
    safetyTitle: string;
    safetyWarning: string;
    sideEffectWarning: string;
    chooseReason: string;
  };
  schedule: {
    title: string;
    addMedicine: string;
    editMedicine: string;
    medicineName: string;
    dosage: string;
    timing: string;
    mealRelation: string;
    durationDays: string;
    startDate: string;
    pillsInStock: string;
    notes: string;
    pause: string;
    resume: string;
    completed: string;
    lowStock: string;
    paused: string;
    scanRx: string;
    scanDraftTitle: string;
    confirmAddSelected: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  labs: {
    title: string;
    pasteLabel: string;
    uploadText: string;
    uploadVisual: string;
    useSample: string;
    reportDate: string;
    labName: string;
    analyze: string;
    analyzing: string;
    enhancing: string;
    paramsRead: string;
    needAttention: string;
    allNormalBanner: string;
    criticalBanner: string;
    rangeFromReport: string;
    standardRange: string;
    verifiedByRules: string;
    checkOriginal: string;
    whatIndicates: string;
    whySeeDoctor: string;
    lifestyleNote: string;
    notRecognised: string;
    otherValues: string;
    noTestsFound: string;
    supportedList: string;
    confirmVisualTitle: string;
    confirmValuesBtn: string;
    askTitle: string;
    askPlaceholder: string;
    askSend: string;
    insightsTitle: string;
    insightsDisclaimer: string;
    trendsTitle: string;
    historyTitle: string;
  };
  timeline: {
    title: string;
    newestFirst: string;
    oldestFirst: string;
    all: string;
    doses: string;
    notes: string;
    addNote: string;
    notePlaceholder: string;
    weeklyAdherence: string;
    emptyTitle: string;
    emptyDesc: string;
  };
  brief: {
    title: string;
    previewLabel: string;
    range7: string;
    range30: string;
    preparedWith: string;
    currentMedicines: string;
    adherenceSummary: string;
    mostMissed: string;
    mostCommonReason: string;
    latestLabs: string;
    questionsTitle: string;
    whatChanged: string;
    symptomsLabel: string;
    symptomsPlaceholder: string;
    saveSnapshot: string;
    copyWhatsApp: string;
    printPdf: string;
  };
  settings: {
    title: string;
    profileSection: string;
    addProfile: string;
    name: string;
    age: string;
    sex: string;
    relation: string;
    language: string;
    appearance: string;
    light: string;
    dark: string;
    textSize: string;
    highContrast: string;
    reminders: string;
    enableReminders: string;
    requestPermission: string;
    demoSection: string;
    resetDemo: string;
    dataOwnership: string;
    exportJson: string;
    importJson: string;
    deleteAll: string;
    privacyTitle: string;
    privacyText: string;
    aiStatusTitle: string;
    installTitle: string;
    installDesc: string;
    downloadApk: string;
    installAndroidTip: string;
  };
}

const en: Translations = {
  appName: 'MediTrack Lite',
  demoBanner: 'DEMO MODE: sample patient, no real AI calls',
  demoMode: 'Demo Mode',
  managing: 'Managing',
  disclaimer:
    'MediTrack Lite is for education and personal organisation only. It does not diagnose, treat or replace advice from a qualified doctor. Reference ranges vary by lab, age and sex. In an emergency, call your local emergency number.',
  tabs: {
    today: 'Today',
    schedule: 'Schedule',
    labs: 'Lab Report',
    timeline: 'Timeline',
    brief: 'Doctor Brief',
    settings: 'Settings',
  },
  common: {
    save: 'Save',
    cancel: 'Cancel',
    delete: 'Delete',
    edit: 'Edit',
    close: 'Close',
    clear: 'Clear',
    confirm: 'Confirm',
    add: 'Add',
    copy: 'Copy',
    copied: 'Copied',
    print: 'Print / Save PDF',
    share: 'Share',
    readAloud: 'Read aloud',
    stopReading: 'Stop reading',
    loading: 'Loading…',
    morning: 'Morning',
    afternoon: 'Afternoon',
    night: 'Night',
    beforeFood: 'Before food',
    afterFood: 'After food',
    withFood: 'With food',
    daysLeft: 'days left',
    normal: 'Normal',
    low: 'Low',
    high: 'High',
    critical: 'Critical',
    better: 'Better',
    worse: 'Worse',
    stable: 'Stable',
  },
  today: {
    greeting: 'Hello',
    takenOf: 'taken',
    pending: 'Pending',
    missed: 'Missed',
    streak: 'day streak',
    nextDose: 'Next dose',
    allDone: 'All scheduled doses for today are logged.',
    latestLabAlert: 'Latest lab highlight',
    viewReport: 'Open report',
    weeklyChart: '7-day adherence',
    perMedicine: 'By medicine (7 days)',
    markTaken: 'Taken',
    markMissed: 'Missed',
    overdue: 'Overdue',
    refillSoon: 'refill soon',
    copyRefill: 'Copy refill message',
    emptyTitle: 'No medicines scheduled yet',
    emptyDesc: 'Add your prescriptions to start tracking daily doses and building your timeline.',
    emptyAction: 'Add first medicine',
    caregiverSummary: 'Caregiver weekly summary',
    safetyTitle: 'Missed-dose safety check',
    safetyWarning:
      "Don't double the next dose. Check your medicine leaflet or ask your pharmacist or doctor what to do for this medicine.",
    sideEffectWarning: 'Please tell your doctor about this soon.',
    chooseReason: 'Why was this dose missed? (optional)',
  },
  schedule: {
    title: 'Prescription Schedule',
    addMedicine: 'Add medicine',
    editMedicine: 'Edit medicine',
    medicineName: 'Medicine name',
    dosage: 'Dosage',
    timing: 'Timing',
    mealRelation: 'Meal relation',
    durationDays: 'Duration (days)',
    startDate: 'Start date',
    pillsInStock: 'Pills in stock (optional)',
    notes: 'Notes (optional)',
    pause: 'Pause',
    resume: 'Resume',
    completed: 'Completed',
    lowStock: 'Low stock',
    paused: 'Paused',
    scanRx: 'Scan prescription photo',
    scanDraftTitle: 'Review extracted prescription draft',
    confirmAddSelected: 'Add selected medicines',
    emptyTitle: 'Your schedule is empty',
    emptyDesc: 'Add a medicine manually or scan a prescription photo to draft entries.',
  },
  labs: {
    title: 'Lab Report Explainer',
    pasteLabel: 'Paste lab values (one per line or comma-separated)',
    uploadText: 'Upload .txt / .csv (max 200 KB)',
    uploadVisual: 'Upload PNG / JPG / PDF (max 10 MB)',
    useSample: 'Use sample report',
    reportDate: 'Report date',
    labName: 'Lab name (optional)',
    analyze: 'Analyze Lab Report',
    analyzing: 'Analyzing…',
    enhancing: 'Enhancing with AI…',
    paramsRead: 'Parameters read',
    needAttention: 'Need attention',
    allNormalBanner: 'All recognised values are within their reference range.',
    criticalBanner: 'is far outside the usual range. Please contact your doctor promptly.',
    rangeFromReport: 'Range from your report',
    standardRange: 'Standard adult range',
    verifiedByRules: 'Verified by rules',
    checkOriginal: 'Check original report',
    whatIndicates: 'What it indicates',
    whySeeDoctor: "Why it needs your doctor's attention",
    lifestyleNote: 'General habits',
    notRecognised: 'Not recognised',
    otherValues: 'Other values (not in glossary)',
    noTestsFound: 'No supported tests found.',
    supportedList: 'Supported biomarkers',
    confirmVisualTitle: 'Review extracted values before trusting them',
    confirmValuesBtn: 'Confirm values against original report',
    askTitle: 'Ask about my report',
    askPlaceholder: 'Ask a plain-language question about these results…',
    askSend: 'Ask',
    insightsTitle: 'Medicine ↔ Lab Connections',
    insightsDisclaimer: 'This is a conversation prompt, not a diagnosis.',
    trendsTitle: 'Lab trends across reports',
    historyTitle: 'Saved reports',
  },
  timeline: {
    title: 'Unified Health Timeline',
    newestFirst: 'Newest first',
    oldestFirst: 'Oldest first',
    all: 'All',
    doses: 'Doses',
    notes: 'Notes',
    addNote: 'Add note',
    notePlaceholder: 'Add a personal symptom or appointment note…',
    weeklyAdherence: 'Weekly adherence & lab dates',
    emptyTitle: 'No events yet',
    emptyDesc: 'Logged doses, medicines, lab reports, and briefs will appear here chronologically.',
  },
  brief: {
    title: 'Doctor Visit Brief',
    previewLabel: 'Live A4 print preview',
    range7: 'Last 7 days',
    range30: 'Last 30 days',
    preparedWith: 'Prepared with MediTrack Lite',
    currentMedicines: 'Current medicines',
    adherenceSummary: 'Adherence summary',
    mostMissed: 'Most-missed pattern',
    mostCommonReason: 'Most common reason',
    latestLabs: 'Latest lab results',
    questionsTitle: 'Questions to ask your doctor',
    whatChanged: 'What changed since my last visit',
    symptomsLabel: 'My symptoms / concerns',
    symptomsPlaceholder: 'Note tiredness, dizziness, stomach upset, or topics to discuss…',
    saveSnapshot: 'Save to timeline',
    copyWhatsApp: 'Copy as text',
    printPdf: 'Print / Save as PDF',
  },
  settings: {
    title: 'Settings & Data Ownership',
    profileSection: 'Profiles',
    addProfile: 'Add family profile',
    name: 'Full name',
    age: 'Age',
    sex: 'Sex',
    relation: 'Relation',
    language: 'Language',
    appearance: 'Appearance & Accessibility',
    light: 'Light',
    dark: 'Dark',
    textSize: 'Text size',
    highContrast: 'High contrast mode',
    reminders: 'Dose Reminders',
    enableReminders: 'Enable in-app reminders',
    requestPermission: 'Enable browser notifications',
    demoSection: 'Demo Mode',
    resetDemo: 'Reset demo data',
    dataOwnership: 'Data Ownership',
    exportJson: 'Export all data (JSON)',
    importJson: 'Import JSON backup',
    deleteAll: 'Delete all my data',
    privacyTitle: 'Privacy first',
    privacyText:
      'Your personal health records stay in this browser. When Real Mode AI analysis is requested, only the necessary lab values are sent through the server to Google Gemini.',
    aiStatusTitle: 'AI connection',
    installTitle: 'Install App & Android APK',
    installDesc:
      'Download the Android app (APK) directly or install MediTrack Lite as a web app on your device for quick access.',
    downloadApk: 'Download Android APK (v2.0)',
    installAndroidTip:
      'On Android, open the downloaded APK file and allow "Install unknown apps" for your browser if prompted.',
  },
};

const hi: Translations = {
  appName: 'MediTrack Lite',
  demoBanner: 'डेमो मोड: नमूना रोगी, कोई वास्तविक AI कॉल नहीं',
  demoMode: 'डेमो मोड',
  managing: 'प्रबंधन',
  disclaimer:
    'MediTrack Lite केवल शिक्षा और व्यक्तिगत व्यवस्था के लिए है। यह निदान या इलाज नहीं करता और योग्य डॉक्टर की सलाह का विकल्प नहीं है। रेफ़रंस रेंज लैब, उम्र और लिंग के अनुसार बदलती हैं। आपातकाल में स्थानीय आपातकालीन नंबर पर कॉल करें।',
  tabs: {
    today: 'आज',
    schedule: 'दवा समय',
    labs: 'लैब रिपोर्ट',
    timeline: 'टाइमलाइन',
    brief: 'डॉक्टर ब्रीफ़',
    settings: 'सेटिंग्स',
  },
  common: {
    save: 'सहेजें',
    cancel: 'रद्द करें',
    delete: 'हटाएँ',
    edit: 'बदलें',
    close: 'बंद करें',
    clear: 'साफ़ करें',
    confirm: 'पुष्टि करें',
    add: 'जोड़ें',
    copy: 'कॉपी करें',
    copied: 'कॉपी हो गया',
    print: 'प्रिंट / PDF',
    share: 'शेयर करें',
    readAloud: 'पढ़कर सुनाएँ',
    stopReading: 'रोकें',
    loading: 'लोड हो रहा है…',
    morning: 'सुबह',
    afternoon: 'दोपहर',
    night: 'रात',
    beforeFood: 'खाने से पहले',
    afterFood: 'खाने के बाद',
    withFood: 'खाने के साथ',
    daysLeft: 'दिन शेष',
    normal: 'सामान्य',
    low: 'कम',
    high: 'अधिक',
    critical: 'गंभीर',
    better: 'बेहतर',
    worse: 'खराब',
    stable: 'स्थिर',
  },
  today: {
    greeting: 'नमस्ते',
    takenOf: 'ली गईं',
    pending: 'बाकी',
    missed: 'छूटी',
    streak: 'दिन की स्ट्रीक',
    nextDose: 'अगली खुराक',
    allDone: 'आज की सभी निर्धारित खुराकें दर्ज हो गई हैं।',
    latestLabAlert: 'ताज़ा लैब सूचना',
    viewReport: 'रिपोर्ट देखें',
    weeklyChart: '7-दिन की नियमितता',
    perMedicine: 'दवा के अनुसार (7 दिन)',
    markTaken: 'ली गई',
    markMissed: 'छूट गई',
    overdue: 'समय बीत गया',
    refillSoon: 'जल्द रिफ़िल करें',
    copyRefill: 'रिफ़िल संदेश कॉपी करें',
    emptyTitle: 'अभी कोई दवा नहीं जोड़ी गई है',
    emptyDesc: 'दैनिक खुराक ट्रैक करने के लिए अपनी दवाएँ जोड़ें।',
    emptyAction: 'पहली दवा जोड़ें',
    caregiverSummary: 'परिवार साप्ताहिक सारांश',
    safetyTitle: 'छूटी खुराक सुरक्षा जानकारी',
    safetyWarning:
      'अगली खुराक दोगुनी न करें। दवा का पर्चा देखें या अपने फ़ार्मासिस्ट या डॉक्टर से पूछें।',
    sideEffectWarning: 'कृपया इस बारे में जल्द ही अपने डॉक्टर को बताएँ।',
    chooseReason: 'यह खुराक क्यों छूटी? (वैकल्पिक)',
  },
  schedule: {
    title: 'दवा समय-सारणी',
    addMedicine: 'दवा जोड़ें',
    editMedicine: 'दवा बदलें',
    medicineName: 'दवा का नाम',
    dosage: 'मात्रा',
    timing: 'समय',
    mealRelation: 'भोजन संबंध',
    durationDays: 'अवधि (दिन)',
    startDate: 'शुरू करने की तारीख',
    pillsInStock: 'उपलब्ध गोलियाँ (वैकल्पिक)',
    notes: 'नोट्स (वैकल्पिक)',
    pause: 'रोकें',
    resume: 'फिर शुरू करें',
    completed: 'पूर्ण',
    lowStock: 'कम स्टॉक',
    paused: 'रुकी हुई',
    scanRx: 'पर्चे की फ़ोटो स्कैन करें',
    scanDraftTitle: 'निकाली गई दवा सूची की समीक्षा करें',
    confirmAddSelected: 'चुनी हुई दवाएँ जोड़ें',
    emptyTitle: 'समय-सारणी खाली है',
    emptyDesc: 'दवा हाथ से जोड़ें या पर्चे की फ़ोटो स्कैन करें।',
  },
  labs: {
    title: 'लैब रिपोर्ट व्याख्या',
    pasteLabel: 'लैब मान पेस्ट करें (एक लाइन में एक या कॉमा से अलग)',
    uploadText: '.txt / .csv अपलोड करें (अधिकतम 200 KB)',
    uploadVisual: 'PNG / JPG / PDF अपलोड करें (अधिकतम 10 MB)',
    useSample: 'नमूना रिपोर्ट भरें',
    reportDate: 'रिपोर्ट की तारीख',
    labName: 'लैब का नाम (वैकल्पिक)',
    analyze: 'रिपोर्ट का विश्लेषण करें',
    analyzing: 'विश्लेषण हो रहा है…',
    enhancing: 'AI से सरल व्याख्या जोड़ रहे हैं…',
    paramsRead: 'पढ़े गए मान',
    needAttention: 'ध्यान चाहिए',
    allNormalBanner: 'सभी पहचाने गए मान सामान्य सीमा के भीतर हैं।',
    criticalBanner: 'सामान्य सीमा से बहुत बाहर है। कृपया तुरंत डॉक्टर से संपर्क करें।',
    rangeFromReport: 'आपकी रिपोर्ट की रेंज',
    standardRange: 'सामान्य वयस्क रेंज',
    verifiedByRules: 'नियमों द्वारा सत्यापित',
    checkOriginal: 'मूल रिपोर्ट जाँचें',
    whatIndicates: 'यह क्या दर्शाता है',
    whySeeDoctor: 'डॉक्टर से सलाह क्यों ज़रूरी है',
    lifestyleNote: 'सामान्य आदतें',
    notRecognised: 'पहचाने नहीं गए',
    otherValues: 'अन्य मान (सूची में नहीं)',
    noTestsFound: 'कोई समर्थित जाँच नहीं मिली।',
    supportedList: 'समर्थित जाँचें',
    confirmVisualTitle: 'भरोसा करने से पहले निकाले गए मान जाँचें',
    confirmValuesBtn: 'मूल रिपोर्ट से मिलान की पुष्टि करें',
    askTitle: 'मेरी रिपोर्ट के बारे में पूछें',
    askPlaceholder: 'इन परिणामों के बारे में सरल प्रश्न पूछें…',
    askSend: 'पूछें',
    insightsTitle: 'दवा और लैब संबंध',
    insightsDisclaimer: 'यह केवल डॉक्टर से बातचीत का संकेत है, निदान नहीं।',
    trendsTitle: 'पिछली रिपोर्ट से तुलना',
    historyTitle: 'सहेजी गई रिपोर्ट',
  },
  timeline: {
    title: 'एकीकृत स्वास्थ्य टाइमलाइन',
    newestFirst: 'नया पहले',
    oldestFirst: 'पुराना पहले',
    all: 'सभी',
    doses: 'खुराक',
    notes: 'नोट्स',
    addNote: 'नोट जोड़ें',
    notePlaceholder: 'कोई लक्षण या अपॉइंटमेंट नोट लिखें…',
    weeklyAdherence: 'साप्ताहिक नियमितता और लैब तारीखें',
    emptyTitle: 'अभी कोई गतिविधि नहीं',
    emptyDesc: 'दवाएँ, खुराक और लैब रिपोर्ट यहाँ क्रम से दिखेंगी।',
  },
  brief: {
    title: 'डॉक्टर विज़िट ब्रीफ़',
    previewLabel: 'A4 प्रिंट पूर्वावलोकन',
    range7: 'पिछले 7 दिन',
    range30: 'पिछले 30 दिन',
    preparedWith: 'MediTrack Lite द्वारा तैयार',
    currentMedicines: 'वर्तमान दवाएँ',
    adherenceSummary: 'नियमितता सारांश',
    mostMissed: 'सबसे ज़्यादा छूटी खुराक',
    mostCommonReason: 'मुख्य कारण',
    latestLabs: 'ताज़ा लैब परिणाम',
    questionsTitle: 'डॉक्टर से पूछने के सवाल',
    whatChanged: 'पिछली बार से क्या बदला',
    symptomsLabel: 'मेरे लक्षण / चिंताएँ',
    symptomsPlaceholder: 'थकान, चक्कर या कोई अन्य बात लिखें…',
    saveSnapshot: 'टाइमलाइन में सहेजें',
    copyWhatsApp: 'टेक्स्ट कॉपी करें',
    printPdf: 'प्रिंट / PDF सहेजें',
  },
  settings: {
    title: 'सेटिंग्स और डेटा नियंत्रण',
    profileSection: 'प्रोफ़ाइल',
    addProfile: 'परिवार प्रोफ़ाइल जोड़ें',
    name: 'पूरा नाम',
    age: 'उम्र',
    sex: 'लिंग',
    relation: 'संबंध',
    language: 'भाषा',
    appearance: 'दिखावट और सुविधा',
    light: 'हल्का',
    dark: 'डार्क',
    textSize: 'अक्षर आकार',
    highContrast: 'उच्च कॉन्ट्रास्ट मोड',
    reminders: 'खुराक रिमाइंडर',
    enableReminders: 'ऐप रिमाइंडर चालू करें',
    requestPermission: 'ब्राउज़र नोटिफ़िकेशन अनुमति',
    demoSection: 'डेमो मोड',
    resetDemo: 'डेमो डेटा रीसेट करें',
    dataOwnership: 'डेटा स्वामित्व',
    exportJson: 'डेटा एक्सपोर्ट करें (JSON)',
    importJson: 'JSON बैकअप इम्पोर्ट करें',
    deleteAll: 'मेरा सारा डेटा हटाएँ',
    privacyTitle: 'गोपनीयता सर्वप्रथम',
    privacyText:
      'आपका स्वास्थ्य डेटा इसी ब्राउज़र में रहता है। रियल मोड में AI विश्लेषण के लिए केवल ज़रूरी लैब मान सर्वर के माध्यम से Google Gemini को भेजे जाते हैं।',
    aiStatusTitle: 'AI स्थिति',
    installTitle: 'ऐप इंस्टॉल और Android APK',
    installDesc:
      'तुरंत उपयोग के लिए Android ऐप (APK) सीधे डाउनलोड करें या MediTrack Lite को अपने डिवाइस पर वेब ऐप के रूप में इंस्टॉल करें।',
    downloadApk: 'Android APK डाउनलोड करें (v2.0)',
    installAndroidTip:
      'Android पर डाउनलोड की गई APK फ़ाइल खोलें और पूछने पर अपने ब्राउज़र के लिए "Install unknown apps" की अनुमति दें।',
  },
};

const mr: Translations = {
  appName: 'MediTrack Lite',
  demoBanner: 'डेमो मोड: नमुना रुग्ण, कोणताही वास्तविक AI कॉल नाही',
  demoMode: 'डेमो मोड',
  managing: 'व्यवस्थापन',
  disclaimer:
    'MediTrack Lite केवळ शिक्षण आणि वैयक्तिक नियोजनासाठी आहे. हे निदान किंवा उपचार करत नाही आणि पात्र डॉक्टरांच्या सल्ल्याचा पर्याय नाही. संदर्भ श्रेणी लॅब, वय आणि लिंगानुसार बदलतात. आपत्कालीन परिस्थितीत स्थानिक आपत्कालीन क्रमांकावर कॉल करा.',
  tabs: {
    today: 'आज',
    schedule: 'वेळापत्रक',
    labs: 'लॅब अहवाल',
    timeline: 'टाइमलाइन',
    brief: 'डॉक्टर ब्रीफ',
    settings: 'सेटिंग्ज',
  },
  common: {
    save: 'जतन करा',
    cancel: 'रद्द करा',
    delete: 'हटवा',
    edit: 'बदला',
    close: 'बंद करा',
    clear: 'साफ करा',
    confirm: 'पुष्टी करा',
    add: 'जोडा',
    copy: 'कॉपी करा',
    copied: 'कॉपी झाले',
    print: 'प्रिंट / PDF',
    share: 'शेअर करा',
    readAloud: 'वाचून दाखवा',
    stopReading: 'थांबवा',
    loading: 'लोड होत आहे…',
    morning: 'सकाळी',
    afternoon: 'दुपारी',
    night: 'रात्री',
    beforeFood: 'जेवणापूर्वी',
    afterFood: 'जेवणानंतर',
    withFood: 'जेवणासोबत',
    daysLeft: 'दिवस शिल्लक',
    normal: 'सामान्य',
    low: 'कमी',
    high: 'जास्त',
    critical: 'गंभीर',
    better: 'सुधारणा',
    worse: 'बिघाड',
    stable: 'स्थिर',
  },
  today: {
    greeting: 'नमस्कार',
    takenOf: 'घेतले',
    pending: 'बाकी',
    missed: 'चुकले',
    streak: 'दिवस सातत्य',
    nextDose: 'पुढील डोस',
    allDone: 'आजचे सर्व नियोजित डोस नोंदवले गेले आहेत.',
    latestLabAlert: 'ताजा लॅब इशारा',
    viewReport: 'अहवाल पहा',
    weeklyChart: '7-दिवस सातत्य',
    perMedicine: 'औषधानुसार (7 दिवस)',
    markTaken: 'घेतले',
    markMissed: 'चुकले',
    overdue: 'वेळ उलटली',
    refillSoon: 'लवकर रिफिल करा',
    copyRefill: 'रिफिल संदेश कॉपी करा',
    emptyTitle: 'अद्याप कोणतेही औषध जोडलेले नाही',
    emptyDesc: 'दैनिक डोस ट्रॅक करण्यासाठी तुमची औषधे जोडा.',
    emptyAction: 'पहिले औषध जोडा',
    caregiverSummary: 'कौटुंबिक साप्ताहिक सारांश',
    safetyTitle: 'चुकलेल्या डोसची सुरक्षा सूचना',
    safetyWarning:
      'पुढील डोस दुप्पट घेऊ नका. औषधाचे माहितीपत्रक वाचा किंवा डॉक्टर अथवा फार्मासिस्टला विचारा.',
    sideEffectWarning: 'कृपया याबद्दल लवकरच तुमच्या डॉक्टरांना सांगा.',
    chooseReason: 'हा डोस का चुकला? (ऐच्छिक)',
  },
  schedule: {
    title: 'औषध वेळापत्रक',
    addMedicine: 'औषध जोडा',
    editMedicine: 'औषध बदला',
    medicineName: 'औषधाचे नाव',
    dosage: 'मात्रा',
    timing: 'वेळ',
    mealRelation: 'जेवणाशी संबंध',
    durationDays: 'कालावधी (दिवस)',
    startDate: 'सुरुवातीची तारीख',
    pillsInStock: 'उपलब्ध गोळ्या (ऐच्छिक)',
    notes: 'नोंदी (ऐच्छिक)',
    pause: 'थांबवा',
    resume: 'पुन्हा सुरू करा',
    completed: 'पूर्ण',
    lowStock: 'कमी साठा',
    paused: 'थांबवलेले',
    scanRx: 'प्रिस्क्रिप्शन फोटो स्कॅन करा',
    scanDraftTitle: 'काढलेल्या औषध यादीची तपासणी करा',
    confirmAddSelected: 'निवडलेली औषधे जोडा',
    emptyTitle: 'वेळापत्रक रिकामे आहे',
    emptyDesc: 'औषध स्वतः जोडा किंवा प्रिस्क्रिप्शन फोटो स्कॅन करा.',
  },
  labs: {
    title: 'लॅब अहवाल स्पष्टीकरण',
    pasteLabel: 'लॅब मूल्ये पेस्ट करा (प्रत्येक ओळीवर एक किंवा स्वल्पविरामाने)',
    uploadText: '.txt / .csv अपलोड करा (कमाल 200 KB)',
    uploadVisual: 'PNG / JPG / PDF अपलोड करा (कमाल 10 MB)',
    useSample: 'नमुना अहवाल वापरा',
    reportDate: 'अहवाल तारीख',
    labName: 'लॅबचे नाव (ऐच्छिक)',
    analyze: 'अहवालाचे विश्लेषण करा',
    analyzing: 'विश्लेषण सुरू आहे…',
    enhancing: 'AI द्वारे सोपे स्पष्टीकरण जोडत आहे…',
    paramsRead: 'वाचलेली मूल्ये',
    needAttention: 'लक्ष आवश्यक',
    allNormalBanner: 'सर्व ओळखलेली मूल्ये सामान्य मर्यादेत आहेत.',
    criticalBanner: 'सामान्य मर्यादेपेक्षा खूप बाहेर आहे. कृपया त्वरित डॉक्टरांशी संपर्क साधा.',
    rangeFromReport: 'तुमच्या अहवालातील श्रेणी',
    standardRange: 'सामान्य प्रौढ श्रेणी',
    verifiedByRules: 'नियमांद्वारे तपासले',
    checkOriginal: 'मूळ अहवाल तपासा',
    whatIndicates: 'हे काय दर्शवते',
    whySeeDoctor: 'डॉक्टरांचा सल्ला का गरजेचा आहे',
    lifestyleNote: 'सामान्य सवयी',
    notRecognised: 'ओळखले नाही',
    otherValues: 'इतर मूल्ये (सूचीत नाहीत)',
    noTestsFound: 'कोणत्याही समर्थित चाचण्या आढळल्या नाहीत.',
    supportedList: 'समर्थित चाचण्या',
    confirmVisualTitle: 'विश्वास ठेवण्यापूर्वी मूल्ये तपासा',
    confirmValuesBtn: 'मूळ अहवालाशी पडताळणी झाली',
    askTitle: 'माझ्या अहवालाबद्दल विचारा',
    askPlaceholder: 'या निकालांबद्दल सोपा प्रश्न विचारा…',
    askSend: 'विचारा',
    insightsTitle: 'औषध आणि लॅब संबंध',
    insightsDisclaimer: 'ही डॉक्टरांशी चर्चेसाठी सूचना आहे, निदान नाही.',
    trendsTitle: 'मागील अहवालांशी तुलना',
    historyTitle: 'जतन केलेले अहवाल',
  },
  timeline: {
    title: 'एकत्रित आरोग्य टाइमलाइन',
    newestFirst: 'नवीन आधी',
    oldestFirst: 'जुने आधी',
    all: 'सर्व',
    doses: 'डोस',
    notes: 'नोंदी',
    addNote: 'नोंद जोडा',
    notePlaceholder: 'लक्षण किंवा भेटीची नोंद लिहा…',
    weeklyAdherence: 'साप्ताहिक सातत्य आणि लॅब तारखा',
    emptyTitle: 'अद्याप कोणत्याही नोंदी नाहीत',
    emptyDesc: 'औषधे, डोस आणि लॅब अहवाल येथे क्रमाने दिसतील.',
  },
  brief: {
    title: 'डॉक्टर व्हिजिट ब्रीफ',
    previewLabel: 'A4 प्रिंट पूर्वावलोकन',
    range7: 'मागील 7 दिवस',
    range30: 'मागील 30 दिवस',
    preparedWith: 'MediTrack Lite सह तयार केले',
    currentMedicines: 'सध्याची औषधे',
    adherenceSummary: 'सातत्य सारांश',
    mostMissed: 'सर्वाधिक चुकलेला डोस',
    mostCommonReason: 'मुख्य कारण',
    latestLabs: 'ताजे लॅब निकाल',
    questionsTitle: 'डॉक्टरांना विचारायचे प्रश्न',
    whatChanged: 'मागील भेटीपासून काय बदलले',
    symptomsLabel: 'माझी लक्षणे / शंका',
    symptomsPlaceholder: 'थकवा, चक्कर किंवा इतर तक्रारी लिहा…',
    saveSnapshot: 'टाइमलाइनमध्ये जतन करा',
    copyWhatsApp: 'मजकूर कॉपी करा',
    printPdf: 'प्रिंट / PDF जतन करा',
  },
  settings: {
    title: 'सेटिंग्ज आणि डेटा नियंत्रण',
    profileSection: 'प्रोफाइल',
    addProfile: 'कौटुंबिक प्रोफाइल जोडा',
    name: 'पूर्ण नाव',
    age: 'वय',
    sex: 'लिंग',
    relation: 'नाते',
    language: 'भाषा',
    appearance: 'दिसणे आणि सुलभता',
    light: 'लाइट',
    dark: 'डार्क',
    textSize: 'अक्षरांचा आकार',
    highContrast: 'उच्च कॉन्ट्रास्ट मोड',
    reminders: 'डोस स्मरणपत्रे',
    enableReminders: 'अ‍ॅप स्मरणपत्रे सुरू करा',
    requestPermission: 'ब्राउझर सूचना परवानगी',
    demoSection: 'डेमो मोड',
    resetDemo: 'डेमो डेटा रीसेट करा',
    dataOwnership: 'डेटा मालकी',
    exportJson: 'सर्व डेटा एक्सपोर्ट करा (JSON)',
    importJson: 'JSON बॅकअप इम्पोर्ट करा',
    deleteAll: 'माझा सर्व डेटा हटवा',
    privacyTitle: 'गोपनीयता प्रथम',
    privacyText:
      'तुमची आरोग्य माहिती याच ब्राउझरमध्ये राहते. रिअल मोडमध्ये AI विश्लेषणासाठी केवळ आवश्यक लॅब मूल्ये सर्व्हरद्वारे Google Gemini कडे पाठवली जातात.',
    aiStatusTitle: 'AI स्थिती',
    installTitle: 'अ‍ॅप इंस्टॉल आणि Android APK',
    installDesc:
      'सहज वापरासाठी Android अ‍ॅप (APK) थेट डाउनलोड करा किंवा MediTrack Lite तुमच्या डिव्हाइसवर वेब अ‍ॅप म्हणून इंस्टॉल करा.',
    downloadApk: 'Android APK डाउनलोड करा (v2.0)',
    installAndroidTip:
      'Android वर डाउनलोड केलेली APK फाइल उघडा आणि विचारल्यास तुमच्या ब्राउझरसाठी "Install unknown apps" ला परवानगी द्या.',
  },
};

export const I18N: Record<Language, Translations> = {en, hi, mr};

export function getTimingLabel(timing: 'morning' | 'afternoon' | 'night', lang: Language): string {
  return I18N[lang].common[timing];
}

export function getMealLabel(meal: 'before' | 'after' | 'with', lang: Language): string {
  const c = I18N[lang].common;
  return meal === 'before' ? c.beforeFood : meal === 'after' ? c.afterFood : c.withFood;
}

export function getSpeechLang(lang: Language): string {
  return lang === 'hi' ? 'hi-IN' : lang === 'mr' ? 'mr-IN' : 'en-IN';
}
