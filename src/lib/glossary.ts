import type {BiomarkerId, Language, Sex} from '../types';

export interface LocalizedBiomarkerText {
  name: string;
  indicates: string;
  highMeaning: string;
  lowMeaning: string;
  whySeeDoctor: string;
  lifestyleNote: string;
}

export interface BiomarkerRange {
  low: number | null;
  high: number | null;
  femaleLow?: number | null;
  femaleHigh?: number | null;
}

export interface CriticalThresholds {
  low?: number;
  high?: number;
  highInclusive?: boolean;
}

export interface BiomarkerEntry {
  id: BiomarkerId;
  unit: string;
  aliases: string[];
  priority: number; // lower matches first
  range: BiomarkerRange;
  critical: CriticalThresholds;
  plausibilityMax: number; // absolute max before marking unrecognised
  text: Record<Language, LocalizedBiomarkerText>;
}

export const AUTOCOMPLETE_MEDICINES: string[] = [
  'Metformin',
  'Atorvastatin',
  'Amlodipine',
  'Telmisartan',
  'Losartan',
  'Pantoprazole',
  'Levothyroxine',
  'Aspirin',
  'Clopidogrel',
  'Glimepiride',
  'Vildagliptin',
  'Paracetamol',
  'Cetirizine',
  'Azithromycin',
  'Amoxicillin',
  'Vitamin D3',
  'Vitamin B12',
  'Iron',
  'Calcium',
  'Omeprazole',
  'Rabeprazole',
  'Montelukast',
  'Metoprolol',
  'Rosuvastatin',
  'Ecosprin',
  'Folic acid',
  'ORS',
  'Multivitamin',
  'Ibuprofen',
  'Ramipril',
];

export const GLOSSARY_FOOTNOTE: Record<Language, string> = {
  en: "Ranges vary by lab, age and sex. Your lab's range on the report takes priority.",
  hi: 'रेफ़रंस रेंज लैब, उम्र और लिंग के अनुसार बदलती हैं। आपकी रिपोर्ट पर दी गई रेंज को प्राथमिकता दी जाती है।',
  mr: 'संदर्भ श्रेणी लॅब, वय आणि लिंगानुसार बदलते. तुमच्या अहवालावरील श्रेणीला प्राधान्य दिले जाते.',
};

export const BIOMARKER_LIST: BiomarkerEntry[] = [
  {
    id: 'hba1c',
    unit: '%',
    aliases: [
      'hba1c',
      'hb a1c',
      'hemoglobin a1c',
      'haemoglobin a1c',
      'glycated hemoglobin',
      'glycated haemoglobin',
      'glycosylated hemoglobin',
      'a1c',
    ],
    priority: 1,
    range: {low: 4.0, high: 5.6},
    critical: {high: 10, highInclusive: true},
    plausibilityMax: 25,
    text: {
      en: {
        name: 'HbA1c',
        indicates: 'Shows your average blood sugar level over the past 2 to 3 months.',
        highMeaning: 'Higher than usual average blood sugar over recent months.',
        lowMeaning: 'Lower than usual average blood sugar; can occasionally occur with certain blood conditions.',
        whySeeDoctor: 'Only a doctor can interpret how this relates to your daily routine, diet, or current plan.',
        lifestyleNote: 'Regular meals, walking, and consistent sleep habits support steadier blood sugar.',
      },
      hi: {
        name: 'HbA1c',
        indicates: 'यह पिछले 2 से 3 महीनों में आपके औसत ब्लड शुगर स्तर को दिखाता है।',
        highMeaning: 'पिछले कुछ महीनों में औसत ब्लड शुगर सामान्य से अधिक रही है।',
        lowMeaning: 'औसत ब्लड शुगर सामान्य से कम है; कभी-कभी कुछ रक्त स्थितियों में ऐसा हो सकता है।',
        whySeeDoctor: 'केवल आपके डॉक्टर ही इसे आपकी दिनचर्या, खानपान और इलाज से जोड़कर सही समझ सकते हैं।',
        lifestyleNote: 'नियमित भोजन, टहलना और पूरी नींद शुगर को स्थिर रखने में मदद कर सकते हैं।',
      },
      mr: {
        name: 'HbA1c',
        indicates: 'हे गेल्या 2 ते 3 महिन्यांतील तुमच्या सरासरी रक्तातील साखरेची पातळी दर्शवते.',
        highMeaning: 'गेल्या काही महिन्यांत सरासरी साखर नेहमीपेक्षा जास्त आहे.',
        lowMeaning: 'सरासरी साखर नेहमीपेक्षा कमी आहे; काही वेळा रक्ताच्या इतर कारणांमुळे असे होऊ शकते.',
        whySeeDoctor: 'फक्त तुमचे डॉक्टरच याचा अर्थ तुमच्या दिनचर्येनुसार व उपचारांनुसार स्पष्ट करू शकतात.',
        lifestyleNote: 'नियमित आहार, चालणे आणि पुरेशी झोप साखर स्थिर ठेवण्यास मदत करू शकते.',
      },
    },
  },
  {
    id: 'ldl_cholesterol',
    unit: 'mg/dL',
    aliases: ['ldl cholesterol', 'ldl-c', 'ldl c', 'bad cholesterol', 'ldl'],
    priority: 2,
    range: {low: null, high: 129.999},
    critical: {high: 190, highInclusive: true},
    plausibilityMax: 1000,
    text: {
      en: {
        name: 'LDL Cholesterol',
        indicates: 'Often called "bad" cholesterol; extra amounts can slowly build up inside blood vessels.',
        highMeaning: 'Above the usual adult target level for heart health.',
        lowMeaning: 'Below typical range; usually discussed only if there are other concerns.',
        whySeeDoctor: 'Your doctor reviews LDL alongside your overall heart risk, age, and other lipid values.',
        lifestyleNote: 'Fiber-rich foods, vegetables, and regular physical activity often help support healthy cholesterol.',
      },
      hi: {
        name: 'LDL कोलेस्ट्रॉल',
        indicates: 'इसे अक्सर "खराब" कोलेस्ट्रॉल कहा जाता है; अधिक मात्रा रक्त नलियों में जमा हो सकती है।',
        highMeaning: 'हृदय स्वास्थ्य के लिए सामान्य वयस्क स्तर से अधिक है।',
        lowMeaning: 'सामान्य से कम है; अक्सर केवल अन्य लक्षण होने पर ही डॉक्टर देखते हैं।',
        whySeeDoctor: 'डॉक्टर LDL को आपकी उम्र, दिल के जोखिम और अन्य कोलेस्ट्रॉल मानों के साथ मिलाकर देखते हैं।',
        lifestyleNote: 'रेशेदार भोजन, हरी सब्ज़ियाँ और नियमित व्यायाम कोलेस्ट्रॉल को संतुलित रखने में मदद करते हैं।',
      },
      mr: {
        name: 'LDL कोलेस्टेरॉल',
        indicates: 'याला अनेकदा "वाईट" कोलेस्टेरॉल म्हणतात; अतिरिक्त प्रमाण रक्तवाहिन्यांमध्ये साठू शकते.',
        highMeaning: 'हृदयाच्या आरोग्यासाठी सामान्य प्रौढ पातळीपेक्षा जास्त आहे.',
        lowMeaning: 'सामान्यापेक्षा कमी आहे; इतर तक्रारी असल्यास डॉक्टर त्याकडे पाहतात.',
        whySeeDoctor: 'तुमचे डॉक्टर LDL ची तुलना तुमचे वय, हृदयाची जोखीम आणि इतर लिपिड रिपोर्टसोबत करतात.',
        lifestyleNote: 'फायबरयुक्त आहार, भाज्या आणि नियमित चालणे कोलेस्टेरॉल संतुलित ठेवण्यास मदत करते.',
      },
    },
  },
  {
    id: 'hdl_cholesterol',
    unit: 'mg/dL',
    aliases: ['hdl cholesterol', 'hdl-c', 'hdl c', 'good cholesterol', 'hdl'],
    priority: 3,
    range: {low: 40, high: null, femaleLow: 50, femaleHigh: null},
    critical: {},
    plausibilityMax: 400,
    text: {
      en: {
        name: 'HDL Cholesterol',
        indicates: 'Often called "good" cholesterol; it helps carry excess cholesterol away from blood vessels.',
        highMeaning: 'Higher HDL is generally viewed favorably, though your doctor interprets the full lipid panel.',
        lowMeaning: 'Below the usual protective level for adults.',
        whySeeDoctor: 'Ask your doctor how this compares with your LDL and triglycerides.',
        lifestyleNote: 'Daily walking, healthy fats such as nuts, and avoiding tobacco can support HDL levels.',
      },
      hi: {
        name: 'HDL कोलेस्ट्रॉल',
        indicates: 'इसे "अच्छा" कोलेस्ट्रॉल कहा जाता है; यह अतिरिक्त कोलेस्ट्रॉल को रक्त नलियों से बाहर ले जाने में मदद करता है।',
        highMeaning: 'अधिक HDL आमतौर पर अच्छा माना जाता है, फिर भी डॉक्टर पूरी लिपिड रिपोर्ट देखते हैं।',
        lowMeaning: 'वयस्कों के सामान्य सुरक्षित स्तर से कम है।',
        whySeeDoctor: 'अपने डॉक्टर से पूछें कि यह आपके LDL और ट्राइग्लिसराइड्स के मुकाबले कैसा है।',
        lifestyleNote: 'रोज़ टहलना, स्वस्थ वसा (जैसे मेवे) और तंबाकू से दूर रहना HDL बढ़ाने में सहायक होते हैं।',
      },
      mr: {
        name: 'HDL कोलेस्टेरॉल',
        indicates: 'याला "चांगले" कोलेस्टेरॉल म्हणतात; ते अतिरिक्त कोलेस्टेरॉल रक्तवाहिन्यांतून बाहेर नेण्यास मदत करते.',
        highMeaning: 'जास्त HDL सामान्यतः चांगले मानले जाते, तरीही डॉक्टर संपूर्ण लिपिड पॅनेल तपासतात.',
        lowMeaning: 'प्रौढांसाठीच्या सामान्य संरक्षक पातळीपेक्षा कमी आहे.',
        whySeeDoctor: 'तुमचे LDL आणि ट्रायग्लिसेराइड्सच्या तुलनेत हे कसे आहे ते डॉक्टरांना विचारा.',
        lifestyleNote: 'दररोज चालणे, सकस स्निग्ध पदार्थ आणि तंबाखू टाळणे HDL साठी उपयुक्त ठरते.',
      },
    },
  },
  {
    id: 'total_cholesterol',
    unit: 'mg/dL',
    aliases: ['total cholesterol', 't. cholesterol', 't cholesterol', 'chol total', 'total chol', 's. cholesterol', 'serum cholesterol', 'cholesterol'],
    priority: 4,
    range: {low: null, high: 199.999},
    critical: {high: 300, highInclusive: true},
    plausibilityMax: 1500,
    text: {
      en: {
        name: 'Total Cholesterol',
        indicates: 'Measures the overall amount of cholesterol (LDL, HDL, and others) in your blood.',
        highMeaning: 'Above the usual desirable adult limit.',
        lowMeaning: 'Lower than usual; discuss with your doctor if unexpected.',
        whySeeDoctor: 'Total cholesterol alone does not tell the full story—your doctor compares LDL, HDL, and triglycerides.',
        lifestyleNote: 'Limiting fried foods and keeping active daily are gentle steps toward healthier lipid balance.',
      },
      hi: {
        name: 'कुल कोलेस्ट्रॉल',
        indicates: 'यह आपके खून में मौजूद कुल कोलेस्ट्रॉल (LDL, HDL आदि) की मात्रा मापता है।',
        highMeaning: 'सामान्य वयस्क सीमा से अधिक है।',
        lowMeaning: 'सामान्य से कम है; यदि अचानक कम हो तो डॉक्टर से बात करें।',
        whySeeDoctor: 'केवल कुल कोलेस्ट्रॉल पूरी तस्वीर नहीं दिखाता; डॉक्टर LDL, HDL और ट्राइग्लिसराइड्स भी देखते हैं।',
        lifestyleNote: 'तला हुआ खाना कम करना और रोज़ हल्की कसरत करना लिपिड संतुलन के लिए अच्छा रहता है।',
      },
      mr: {
        name: 'एकूण कोलेस्टेरॉल',
        indicates: 'हे रक्तातील एकूण कोलेस्टेरॉलचे प्रमाण (LDL, HDL आणि इतर) मोजते.',
        highMeaning: 'प्रौढांच्या सामान्य अपेक्षित मर्यादेपेक्षा जास्त आहे.',
        lowMeaning: 'सामान्यापेक्षा कमी आहे; अनपेक्षित असल्यास डॉक्टरांशी बोला.',
        whySeeDoctor: 'फक्त एकूण कोलेस्टेरॉल पूर्ण चित्र सांगत नाही—डॉक्टर LDL, HDL आणि ट्रायग्लिसेराइड्स एकत्र पाहतात.',
        lifestyleNote: 'तळलेले पदार्थ कमी करणे आणि दररोज सक्रिय राहणे कोलेस्टेरॉलसाठी फायदेशीर आहे.',
      },
    },
  },
  {
    id: 'fasting_glucose',
    unit: 'mg/dL',
    aliases: [
      'fasting blood glucose',
      'fasting plasma glucose',
      'fasting blood sugar',
      'fasting glucose',
      'blood glucose fasting',
      'blood sugar fasting',
      'glucose fasting',
      'plasma glucose fasting',
      'blood sugar (f)',
      'glucose (f)',
      'fpg',
      'fbs',
      'fbg',
      'sugar fasting',
      'fasting sugar',
      'glucose',
      'blood sugar',
    ],
    priority: 5,
    range: {low: 70, high: 99},
    critical: {low: 54, high: 300, highInclusive: true},
    plausibilityMax: 1500,
    text: {
      en: {
        name: 'Fasting Glucose',
        indicates: 'Measures the sugar in your blood after not eating for at least 8 hours.',
        highMeaning: 'Higher than the usual fasting range.',
        lowMeaning: 'Lower than the usual fasting range, which can sometimes cause dizziness or shakiness.',
        whySeeDoctor: 'A single reading can vary; your doctor may compare it with HbA1c or repeat testing.',
        lifestyleNote: 'Balanced meals with fiber, hydration, and regular light movement help keep glucose steady.',
      },
      hi: {
        name: 'फास्टिंग ग्लूकोज़',
        indicates: 'यह कम से कम 8 घंटे खाली पेट रहने के बाद आपके खून में शुगर की मात्रा मापता है।',
        highMeaning: 'सामान्य खाली पेट सीमा से अधिक है।',
        lowMeaning: 'सामान्य खाली पेट सीमा से कम है, जिससे कभी-कभी चक्कर या कमज़ोरी लग सकती है।',
        whySeeDoctor: 'एक रीडिंग बदल सकती है; डॉक्टर इसकी तुलना HbA1c से या दोबारा जाँच करके कर सकते हैं।',
        lifestyleNote: 'रेशेदार संतुलित भोजन, पानी और नियमित हल्का व्यायाम शुगर स्थिर रखने में मदद करते हैं।',
      },
      mr: {
        name: 'फास्टिंग ग्लुकोज',
        indicates: 'किमान 8 तास काही न खाता रक्तातील साखरेचे प्रमाण यात मोजले जाते.',
        highMeaning: 'सामान्य उपाशीपोटी मर्यादेपेक्षा जास्त आहे.',
        lowMeaning: 'सामान्य मर्यादेपेक्षा कमी आहे, ज्यामुळे कधीकधी चक्कर किंवा थरथर वाटू शकते.',
        whySeeDoctor: 'एका रीडिंगमध्ये फरक पडू शकतो; डॉक्टर याची तुलना HbA1c शी किंवा पुन्हा चाचणी करून करू शकतात.',
        lifestyleNote: 'संतुलित फायबरयुक्त आहार, पुरेसे पाणी आणि नियमित चालणे साखर स्थिर ठेवण्यास मदत करते.',
      },
    },
  },
  {
    id: 'triglycerides',
    unit: 'mg/dL',
    aliases: ['triglycerides', 'triglyceride', 'tg', 'trigs'],
    priority: 6,
    range: {low: null, high: 149.999},
    critical: {high: 500, highInclusive: true},
    plausibilityMax: 5000,
    text: {
      en: {
        name: 'Triglycerides',
        indicates: 'A type of fat in the blood that your body uses for energy between meals.',
        highMeaning: 'Above the usual adult level; can be influenced by recent meals, sweets, or sugar levels.',
        lowMeaning: 'Lower than usual; typically not concerning on its own.',
        whySeeDoctor: 'Your doctor checks whether fasting conditions, diet, or other lab results explain this number.',
        lifestyleNote: 'Reducing sugary drinks and refined carbs while staying active supports healthier levels.',
      },
      hi: {
        name: 'ट्राइग्लिसराइड्स',
        indicates: 'यह खून में मौजूद एक प्रकार की वसा है जिसे शरीर भोजन के बीच ऊर्जा के लिए उपयोग करता है।',
        highMeaning: 'सामान्य वयस्क स्तर से अधिक है; यह मीठे खाने, भोजन या शुगर स्तर से प्रभावित हो सकता है।',
        lowMeaning: 'सामान्य से कम है; अकेले आमतौर पर चिंताजनक नहीं होता।',
        whySeeDoctor: 'डॉक्टर देखेंगे कि क्या उपवास, खानपान या अन्य रिपोर्ट इस संख्या की वजह हैं।',
        lifestyleNote: 'मीठे पेय और मैदा कम करना तथा सक्रिय रहना ट्राइग्लिसराइड्स को संतुलित रखता है।',
      },
      mr: {
        name: 'ट्रायग्लिसेराइड्स',
        indicates: 'हा रक्तातील एक प्रकारचा चरबीचा घटक आहे जो शरीर ऊर्जेसाठी वापरते.',
        highMeaning: 'सामान्य प्रौढ पातळीपेक्षा जास्त आहे; गोड पदार्थ किंवा आहाराचा यावर परिणाम होतो.',
        lowMeaning: 'सामान्यापेक्षा कमी आहे; एकट्याने सहसा काळजीचे नसते.',
        whySeeDoctor: 'उपाशीपोटी चाचणी, आहार किंवा इतर रिपोर्ट्सचा याच्याशी संबंध आहे का ते डॉक्टर पाहतील.',
        lifestyleNote: 'गोड पेये व रिफाइंड पदार्थ कमी करणे आणि सक्रिय राहणे उपयुक्त ठरते.',
      },
    },
  },
  {
    id: 'hemoglobin',
    unit: 'g/dL',
    aliases: ['hemoglobin', 'haemoglobin', 'hb%', 'hb %', 'hgb', 'hb'],
    priority: 7,
    range: {low: 13.0, high: 17.5, femaleLow: 12.0, femaleHigh: 15.5},
    critical: {low: 7, high: 20, highInclusive: false},
    plausibilityMax: 35,
    text: {
      en: {
        name: 'Hemoglobin',
        indicates: 'The iron-rich protein in red blood cells that carries oxygen around your body.',
        highMeaning: 'Higher than the usual adult range; dehydration or other factors can sometimes raise it.',
        lowMeaning: 'Below the usual range, which can sometimes contribute to tiredness, pale skin, or shortness of breath.',
        whySeeDoctor: 'Only a doctor can check the cause of a change in hemoglobin and decide whether follow-up blood tests are needed.',
        lifestyleNote: 'A varied diet with leafy greens, lentils, and vitamin C supports healthy red blood cells.',
      },
      hi: {
        name: 'हीमोग्लोबिन',
        indicates: 'यह लाल रक्त कोशिकाओं में मौजूद प्रोटीन है जो पूरे शरीर में ऑक्सीजन पहुँचाता है।',
        highMeaning: 'सामान्य वयस्क सीमा से अधिक है; कभी-कभी पानी की कमी या अन्य कारणों से बढ़ सकता है।',
        lowMeaning: 'सामान्य सीमा से कम है, जिससे थकान, कमज़ोरी या साँस फूलने जैसा लग सकता है।',
        whySeeDoctor: 'हीमोग्लोबिन बदलने का सही कारण और आगे की जाँच की ज़रूरत केवल डॉक्टर ही बता सकते हैं।',
        lifestyleNote: 'हरी पत्तेदार सब्ज़ियाँ, दालें और विटामिन C से भरपूर आहार लाल रक्त कोशिकाओं में मदद करता है।',
      },
      mr: {
        name: 'हिमोग्लोबिन',
        indicates: 'हे लाल रक्तपेशींमधील प्रथिन आहे जे संपूर्ण शरीरात ऑक्सिजन वाहून नेते.',
        highMeaning: 'सामान्य प्रौढ मर्यादेपेक्षा जास्त आहे; कधीकधी पाण्याच्या कमतरतेमुळे ते वाढू शकते.',
        lowMeaning: 'सामान्य मर्यादेपेक्षा कमी आहे, ज्यामुळे थकवा किंवा दम लागणे जाणवू शकते.',
        whySeeDoctor: 'हिमोग्लोबिनमधील बदलाचे कारण आणि पुढील चाचण्यांची गरज फक्त डॉक्टरच ठरवू शकतात.',
        lifestyleNote: 'पालेभाज्या, डाळी आणि व्हिटॅमिन C युक्त संतुलित आहार रक्तपेशींसाठी चांगला असतो.',
      },
    },
  },
  {
    id: 'platelets',
    unit: '×10³/µL',
    aliases: ['platelet count', 'platelets', 'platelet', 'plt'],
    priority: 8,
    range: {low: 150, high: 450},
    critical: {low: 50, high: 1000, highInclusive: false},
    plausibilityMax: 3000,
    text: {
      en: {
        name: 'Platelets',
        indicates: 'Tiny blood cells that help your blood clot properly when you get a cut.',
        highMeaning: 'Above the usual range; infections or inflammation can sometimes raise platelets temporarily.',
        lowMeaning: 'Below the usual range, which may deserve closer review for easy bruising or bleeding.',
        whySeeDoctor: 'Your doctor reviews trends and any symptoms before deciding whether a repeat test is needed.',
        lifestyleNote: 'Staying hydrated and reporting unusual bruising or fever promptly helps your doctor care for you.',
      },
      hi: {
        name: 'प्लेटलेट्स',
        indicates: 'ये छोटी रक्त कोशिकाएँ हैं जो चोट लगने पर खून का थक्का जमाने में मदद करती हैं।',
        highMeaning: 'सामान्य सीमा से अधिक है; कभी-कभी संक्रमण या सूजन में अस्थायी रूप से बढ़ सकती हैं।',
        lowMeaning: 'सामान्य सीमा से कम है; असामान्य नील पड़ने या रक्तस्राव पर डॉक्टर से सलाह लेना ज़रूरी है।',
        whySeeDoctor: 'डॉक्टर पिछले ट्रेंड और लक्षणों को देखकर तय करते हैं कि दोबारा जाँच चाहिए या नहीं।',
        lifestyleNote: 'पर्याप्त पानी पिएँ और अचानक नील पड़ने या बुखार की जानकारी तुरंत डॉक्टर को दें।',
      },
      mr: {
        name: 'प्लेटलेट्स',
        indicates: 'या छोट्या रक्तपेशी जखम झाल्यावर रक्त गोठण्यास मदत करतात.',
        highMeaning: 'सामान्य मर्यादेपेक्षा जास्त आहे; संसर्ग किंवा सूजेमुळे तात्पुरते वाढू शकते.',
        lowMeaning: 'सामान्य मर्यादेपेक्षा कमी आहे; सहज निळे पडणे किंवा रक्तस्राव होत असल्यास तपासावे.',
        whySeeDoctor: 'तुमचे डॉक्टर आधीचे रिपोर्ट आणि लक्षणे पाहून पुढील चाचणी ठरवतात.',
        lifestyleNote: 'पुरेसे पाणी प्या आणि असामान्य रक्तस्राव किंवा ताप असल्यास डॉक्टरांना सांगा.',
      },
    },
  },
  {
    id: 'wbc',
    unit: '×10³/µL',
    aliases: ['white blood cell', 'white blood cells', 'total leucocyte count', 'total leukocyte count', 'wbc count', 'w.b.c', 'wbc', 'tlc'],
    priority: 9,
    range: {low: 4.0, high: 11.0},
    critical: {low: 2, high: 30, highInclusive: false},
    plausibilityMax: 200,
    text: {
      en: {
        name: 'WBC (White Blood Cells)',
        indicates: 'Measures the immune cells that help your body defend against infections.',
        highMeaning: 'Above usual range; often seen when the body is responding to an infection or stress.',
        lowMeaning: 'Below usual range; can happen during certain viral illnesses or other conditions.',
        whySeeDoctor: 'Your doctor evaluates WBC together with your symptoms and the differential count.',
        lifestyleNote: 'Rest, good hygiene, and sharing any recent fever or cold with your doctor help interpretation.',
      },
      hi: {
        name: 'WBC (श्वेत रक्त कोशिकाएँ)',
        indicates: 'यह शरीर की रोग प्रतिरोधक कोशिकाओं को मापता है जो संक्रमण से लड़ती हैं।',
        highMeaning: 'सामान्य सीमा से अधिक है; अक्सर संक्रमण या शरीर के तनाव की स्थिति में दिखता है।',
        lowMeaning: 'सामान्य सीमा से कम है; कुछ वायरल बीमारियों या अन्य स्थितियों में ऐसा हो सकता है।',
        whySeeDoctor: 'डॉक्टर इसे आपके लक्षणों और अन्य रक्त मानों के साथ मिलाकर समझते हैं।',
        lifestyleNote: 'आराम करें, स्वच्छता रखें और हाल के बुखार या ज़ुकाम की बात डॉक्टर को ज़रूर बताएँ।',
      },
      mr: {
        name: 'WBC (पांढऱ्या रक्तपेशी)',
        indicates: 'हे शरीरातील संसर्गाशी लढणाऱ्या रोगप्रतिकारक पेशींचे प्रमाण मोजते.',
        highMeaning: 'सामान्य मर्यादेपेक्षा जास्त आहे; संसर्ग किंवा ताणामध्ये असे दिसू शकते.',
        lowMeaning: 'सामान्य मर्यादेपेक्षा कमी आहे; काही व्हायरल आजारांत असे होऊ शकते.',
        whySeeDoctor: 'तुमचे डॉक्टर तुमची लक्षणे आणि इतर तपासण्यांसोबत याचा अर्थ लावतात.',
        lifestyleNote: 'विश्रांती घ्या, स्वच्छता पाळा आणि अलीकडील ताप किंवा सर्दीची माहिती डॉक्टरांना द्या.',
      },
    },
  },
  {
    id: 'creatinine',
    unit: 'mg/dL',
    aliases: ['serum creatinine', 's. creatinine', 's creatinine', 's. creat', 's creat', 'creatinine', 'creat'],
    priority: 10,
    range: {low: 0.7, high: 1.3, femaleLow: 0.6, femaleHigh: 1.1},
    critical: {high: 4, highInclusive: true},
    plausibilityMax: 30,
    text: {
      en: {
        name: 'Serum Creatinine',
        indicates: 'A natural waste product used to check how well your kidneys are filtering blood.',
        highMeaning: 'Higher than usual range; hydration, muscle mass, or kidney function can influence it.',
        lowMeaning: 'Slightly lower than usual; often linked to lower muscle mass.',
        whySeeDoctor: 'Your doctor evaluates creatinine alongside age, hydration, and estimated kidney filtration (eGFR).',
        lifestyleNote: 'Drinking adequate water (unless advised otherwise) supports everyday kidney health.',
      },
      hi: {
        name: 'सीरम क्रिएटिनिन',
        indicates: 'यह शरीर का एक अपशिष्ट पदार्थ है जिससे किडनी के काम करने की क्षमता का अनुमान लगाया जाता है।',
        highMeaning: 'सामान्य सीमा से अधिक है; पानी की कमी, मांसपेशी या किडनी कार्य से प्रभावित हो सकता है।',
        lowMeaning: 'सामान्य से थोड़ा कम है; अक्सर कम मांसपेशी वजन से जुड़ा होता है।',
        whySeeDoctor: 'डॉक्टर इसे उम्र, हाइड्रेशन और किडनी फ़िल्टर दर (eGFR) के साथ मिलाकर देखते हैं।',
        lifestyleNote: 'डॉक्टर की सलाह के अनुसार पर्याप्त पानी पीना किडनी स्वास्थ्य के लिए अच्छा है।',
      },
      mr: {
        name: 'सिरम क्रिएटिनिन',
        indicates: 'किडनी रक्त किती चांगले गाळते हे तपासण्यासाठी हे मोजले जाते.',
        highMeaning: 'सामान्य मर्यादेपेक्षा जास्त आहे; पाण्याची कमतरता किंवा किडनीच्या कार्याचा परिणाम होऊ शकतो.',
        lowMeaning: 'सामान्यापेक्षा थोडे कमी आहे; अनेकदा कमी स्नायू वजनाशी संबंधित असते.',
        whySeeDoctor: 'तुमचे डॉक्टर वय, पाणी पिण्याचे प्रमाण आणि eGFR सोबत याचा विचार करतात.',
        lifestyleNote: 'डॉक्टरांच्या सल्ल्यानुसार पुरेसे पाणी पिणे किडनीसाठी फायदेशीर आहे.',
      },
    },
  },
  {
    id: 'tsh',
    unit: 'mIU/L',
    aliases: ['thyroid stimulating hormone', 'serum tsh', 's. tsh', 'tsh ultra', 'tsh 3rd gen', 'tsh'],
    priority: 11,
    range: {low: 0.4, high: 4.0},
    critical: {high: 20, highInclusive: true},
    plausibilityMax: 200,
    text: {
      en: {
        name: 'TSH',
        indicates: 'A signal hormone that helps control how fast your thyroid gland works (energy and metabolism).',
        highMeaning: 'Above usual range, which can sometimes point toward an underactive thyroid.',
        lowMeaning: 'Below usual range, which can sometimes point toward an overactive thyroid.',
        whySeeDoctor: 'Your doctor typically checks TSH together with Free T4 and how you are feeling day to day.',
        lifestyleNote: 'Tracking changes in energy, sleep, weight, or temperature helps your appointment.',
      },
      hi: {
        name: 'TSH',
        indicates: 'यह हार्मोन आपकी थायरॉइड ग्रंथि के काम (ऊर्जा और मेटाबॉलिज़्म) को नियंत्रित करता है।',
        highMeaning: 'सामान्य सीमा से अधिक है, जो कभी-कभी धीमे थायरॉइड की ओर संकेत कर सकता है।',
        lowMeaning: 'सामान्य सीमा से कम है, जो कभी-कभी अधिक सक्रिय थायरॉइड की ओर संकेत कर सकता है।',
        whySeeDoctor: 'डॉक्टर आमतौर पर TSH को Free T4 और आपके लक्षणों के साथ देखते हैं।',
        lifestyleNote: 'ऊर्जा, नींद, वजन या ठंड/गर्मी में बदलाव नोट करके डॉक्टर को दिखाएँ।',
      },
      mr: {
        name: 'TSH',
        indicates: 'हा हार्मोन तुमच्या थायरॉइड ग्रंथीचे काम (ऊर्जा व चयापचय) नियंत्रित करतो.',
        highMeaning: 'सामान्य मर्यादेपेक्षा जास्त आहे, जे कधीकधी कमी कार्यरत थायरॉइड दर्शवू शकते.',
        lowMeaning: 'सामान्य मर्यादेपेक्षा कमी आहे, जे कधीकधी अतिसक्रिय थायरॉइड दर्शवू शकते.',
        whySeeDoctor: 'डॉक्टर सामान्यतः Free T4 आणि तुमच्या लक्षणांसोबत TSH तपासतात.',
        lifestyleNote: 'ऊर्जा, झोप किंवा वजनातील बदलांची नोंद ठेवल्यास डॉक्टरांना मदत होते.',
      },
    },
  },
  {
    id: 'vitamin_d',
    unit: 'ng/mL',
    aliases: ['vitamin d (25-oh)', '25-oh vitamin d', '25 hydroxy vitamin d', '25-hydroxy vitamin d', 'vitamin d3', 'vitamin d', 'vit d3', 'vit-d', 'vit d'],
    priority: 12,
    range: {low: 30, high: 100},
    critical: {low: 10},
    plausibilityMax: 300,
    text: {
      en: {
        name: 'Vitamin D (25-OH)',
        indicates: 'Helps your body absorb calcium and supports strong bones, muscles, and immunity.',
        highMeaning: 'Above usual range; rare unless high doses are taken over time.',
        lowMeaning: 'Below the usual level, which is very common with limited sunlight exposure.',
        whySeeDoctor: 'Ask your doctor whether a diet change, sunlight, or follow-up check makes sense for you.',
        lifestyleNote: 'Safe morning sunlight and vitamin D–rich foods support healthy bones over time.',
      },
      hi: {
        name: 'विटामिन D (25-OH)',
        indicates: 'यह कैल्शियम सोखने तथा मज़बूत हड्डियों, मांसपेशियों और प्रतिरक्षा में मदद करता है।',
        highMeaning: 'सामान्य सीमा से अधिक है; लंबे समय तक अधिक खुराक के बिना यह कम होता है।',
        lowMeaning: 'सामान्य स्तर से कम है, जो कम धूप लगने पर बहुत आम है।',
        whySeeDoctor: 'अपने डॉक्टर से पूछें कि आपके लिए आहार, धूप या अगली जाँच कैसी रहे।',
        lifestyleNote: 'सुबह की हल्की धूप और विटामिन D युक्त भोजन हड्डियों के लिए अच्छे होते हैं।',
      },
      mr: {
        name: 'व्हिटॅमिन D (25-OH)',
        indicates: 'हे कॅल्शियम शोषून घेण्यास तसेच मजबूत हाडे आणि प्रतिकारशक्तीसाठी मदत करते.',
        highMeaning: 'सामान्य मर्यादेपेक्षा जास्त आहे; जास्त प्रमाण घेतल्याशिवाय हे क्वचितच आढळते.',
        lowMeaning: 'सामान्य पातळीपेक्षा कमी आहे, जे कमी उन्हामुळे खूप सामान्य आहे.',
        whySeeDoctor: 'आहार, सूर्यप्रकाश किंवा पुढील तपासणीबद्दल तुमच्या डॉक्टरांना विचारा.',
        lifestyleNote: 'सकाळचे कोवळे ऊन आणि व्हिटॅमिन D युक्त आहार हाडांसाठी चांगला असतो.',
      },
    },
  },
];

export const BIOMARKER_BY_ID: Record<BiomarkerId, BiomarkerEntry> = BIOMARKER_LIST.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<BiomarkerId, BiomarkerEntry>,
);

export function getStandardRange(id: BiomarkerId, sex: Sex): {low: number | null; high: number | null} {
  const entry = BIOMARKER_BY_ID[id];
  if (sex === 'female') {
    return {
      low: entry.range.femaleLow !== undefined ? entry.range.femaleLow : entry.range.low,
      high: entry.range.femaleHigh !== undefined ? entry.range.femaleHigh : entry.range.high,
    };
  }
  return {low: entry.range.low, high: entry.range.high};
}

export function formatRangeLabel(low: number | null, high: number | null, unit: string): string {
  if (low !== null && high !== null) {
    const cleanHigh = Number.isInteger(high) ? String(high) : String(Math.ceil(high) - high < 0.01 ? `< ${Math.ceil(high)}` : high);
    if (cleanHigh.startsWith('<')) return `${low} – ${Math.ceil(high) - 1} ${unit}`;
    return `${low} – ${high} ${unit}`;
  }
  if (low !== null && high === null) {
    return `≥ ${low} ${unit}`;
  }
  if (low === null && high !== null) {
    const displayHigh = high % 1 >= 0.99 ? Math.round(high) : high;
    return `< ${displayHigh} ${unit}`;
  }
  return `— ${unit}`;
}

export interface FaqChip {
  id: string;
  question: Record<Language, string>;
  answer: Record<Language, string>;
}

export const OFFLINE_FAQ_CHIPS: FaqChip[] = [
  {
    id: 'faq_ranges',
    question: {
      en: 'Why do reference ranges differ?',
      hi: 'रेफ़रंस रेंज अलग क्यों होती हैं?',
      mr: 'संदर्भ श्रेणी वेगवेगळ्या का असतात?',
    },
    answer: {
      en: 'Different labs use different testing machines and populations. Ranges also vary by age and sex, so the range printed on your own report always takes priority.',
      hi: 'अलग-अलग लैब अलग मशीनों और मानकों का उपयोग करती हैं। उम्र और लिंग के अनुसार भी रेंज बदलती है, इसलिए आपकी रिपोर्ट की रेंज को प्राथमिकता दी जाती है।',
      mr: 'वेगवेगळ्या लॅबमध्ये उपकरणे आणि मानके वेगळी असतात. वय आणि लिंगानुसारही श्रेणी बदलते, म्हणून तुमच्या अहवालावरील श्रेणीला प्राधान्य असते.',
    },
  },
  {
    id: 'faq_hba1c',
    question: {
      en: 'Glucose vs HbA1c difference?',
      hi: 'ग्लूकोज़ और HbA1c में अंतर?',
      mr: 'ग्लुकोज आणि HbA1c मधील फरक?',
    },
    answer: {
      en: 'Fasting glucose is a single morning snapshot, while HbA1c reflects your average blood sugar across the past 2 to 3 months. Doctors usually look at both together.',
      hi: 'फास्टिंग ग्लूकोज़ केवल एक सुबह की रीडिंग है, जबकि HbA1c पिछले 2 से 3 महीनों की औसत शुगर दिखाता है। डॉक्टर अक्सर दोनों को साथ देखते हैं।',
      mr: 'फास्टिंग ग्लुकोज ही फक्त एका सकाळची नोंद आहे, तर HbA1c गेल्या 2 ते 3 महिन्यांची सरासरी साखर दर्शवते. डॉक्टर सहसा दोन्ही एकत्र पाहतात.',
    },
  },
  {
    id: 'faq_hb',
    question: {
      en: 'What does low Hemoglobin mean?',
      hi: 'कम हीमोग्लोबिन का क्या अर्थ है?',
      mr: 'कमी हिमोग्लोबिनचा अर्थ काय?',
    },
    answer: {
      en: 'Hemoglobin carries oxygen in your red blood cells. A low reading can sometimes be linked to tiredness and has many possible causes that only your doctor can evaluate.',
      hi: 'हीमोग्लोबिन खून में ऑक्सीजन ले जाता है। इसकी कमी से थकान हो सकती है और इसके कई कारण हो सकते हैं जिनकी जाँच केवल डॉक्टर कर सकते हैं।',
      mr: 'हिमोग्लोबिन रक्तामध्ये ऑक्सिजन वाहून नेते. ते कमी असल्यास थकवा जाणवू शकतो आणि त्याची अनेक कारणे असू शकतात जी फक्त डॉक्टर तपासू शकतात.',
    },
  },
  {
    id: 'faq_hdl_ldl',
    question: {
      en: 'Good vs bad cholesterol?',
      hi: 'अच्छा और खराब कोलेस्ट्रॉल?',
      mr: 'चांगले आणि वाईट कोलेस्टेरॉल?',
    },
    answer: {
      en: 'HDL ("good") helps clear excess cholesterol from blood vessels, while LDL ("bad") can slowly build up inside them. Your doctor checks the balance across your whole lipid panel.',
      hi: 'HDL ("अच्छा") अतिरिक्त कोलेस्ट्रॉल को बाहर निकालता है, जबकि LDL ("खराब") नलियों में जमा हो सकता है। डॉक्टर पूरी लिपिड रिपोर्ट का संतुलन देखते हैं।',
      mr: 'HDL ("चांगले") अतिरिक्त कोलेस्टेरॉल काढून टाकते, तर LDL ("वाईट") वाहिन्यांमध्ये साठू शकते. डॉक्टर संपूर्ण लिपिड रिपोर्ट पाहतात.',
    },
  },
  {
    id: 'faq_critical',
    question: {
      en: 'What should I do for Critical values?',
      hi: 'गंभीर (Critical) मान होने पर क्या करें?',
      mr: 'गंभीर (Critical) मूल्य असल्यास काय करावे?',
    },
    answer: {
      en: 'A Critical value is far outside the usual range. Please contact your doctor promptly—and if you feel unwell, seek urgent medical care or call your local emergency number.',
      hi: 'गंभीर मान सामान्य सीमा से बहुत बाहर होता है। कृपया तुरंत अपने डॉक्टर से संपर्क करें—और तबीयत खराब होने पर आपातकालीन सहायता लें।',
      mr: 'गंभीर मूल्य सामान्य मर्यादेपेक्षा खूप बाहेर असते. कृपया त्वरित तुमच्या डॉक्टरांशी संपर्क साधा आणि अस्वस्थ वाटल्यास आपत्कालीन मदत घ्या.',
    },
  },
  {
    id: 'faq_meds',
    question: {
      en: 'Should I change my medicines?',
      hi: 'क्या मुझे अपनी दवाएँ बदलनी चाहिए?',
      mr: 'मी माझी औषधे बदलावीत का?',
    },
    answer: {
      en: "I can't advise on that. Please ask your doctor or pharmacist before starting, stopping, or changing any medicine or dose.",
      hi: 'मैं इस बारे में सलाह नहीं दे सकता। कोई भी दवा शुरू करने, बंद करने या खुराक बदलने से पहले कृपया अपने डॉक्टर या फ़ार्मासिस्ट से पूछें।',
      mr: 'मी याबद्दल सल्ला देऊ शकत नाही. कोणतेही औषध सुरू, बंद किंवा बदलण्यापूर्वी कृपया तुमच्या डॉक्टर किंवा फार्मासिस्टला विचारा.',
    },
  },
];

export const OUT_OF_SCOPE_REPLY = "I can't advise on that. Please ask your doctor or pharmacist.";
export const SAFE_DOSAGE_REPLACEMENT = 'Please ask your doctor or pharmacist about your medicines.';
