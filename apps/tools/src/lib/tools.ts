/**
 * The home page's cards, in order: what most readers come for first (today's
 * rates, then the photo and PDF jobs that online forms ask for, then exams).
 * `hue` tints the group's icons (an HSL hue; the page sets lightness per theme).
 */
export const groups = [
  { id: "prices", ne: "आजको भाउ", en: "Today's prices", hue: 42 },
  { id: "files", ne: "फोटो र PDF", en: "Photos and PDF", hue: 185 },
  { id: "exams", ne: "परीक्षा र पढाइ", en: "Exams and study", hue: 320 },
  { id: "writing", ne: "नेपाली लेखाइ", en: "Nepali writing", hue: 265 },
  { id: "money", ne: "पैसा र कर", en: "Money and tax", hue: 145 },
  { id: "home", ne: "घरजग्गा र सवारी", en: "Land, home and vehicles", hue: 215 },
  { id: "daily", ne: "दैनिक जीवन", en: "Everyday life", hue: 95 },
] as const;
export type GroupId = (typeof groups)[number]["id"];

/**
 * Every tool on 400bc.com but the calendar, in the order the home page lists
 * them. The header, the footer, the home page and the sitemap read this.
 */
export interface Tool {
  slug: string;
  /** Its card on the home page; a tool page's footer lists the same group. */
  group: GroupId;
  ne: string;
  en: string;
  /** One line on what it does. */
  neNote: string;
  enNote: string;
}

export const tools: Tool[] = [
  { slug: "gold", group: "prices", ne: "सुन चाँदीको भाउ", en: "Gold and silver price", neNote: "आजको दर, तोला र १० ग्राममा", enNote: "Today's rate, per tola and 10 grams" },
  { slug: "forex", group: "prices", ne: "विदेशी मुद्रा दर", en: "Exchange rates", neNote: "नेपाल राष्ट्र बैंकको आजको दर", enNote: "Nepal Rastra Bank's rates today" },
  { slug: "fuel", group: "prices", ne: "पेट्रोल डिजेलको भाउ", en: "Fuel prices", neNote: "नेपाल आयल निगमको खुद्रा मूल्य", enNote: "Nepal Oil Corporation's retail prices" },
  { slug: "tax", group: "money", ne: "आयकर गणना", en: "Income tax", neNote: "आर्थिक वर्ष २०८३/८४ को दरमा", enNote: "At the 2083/84 rates" },
  { slug: "salary", group: "money", ne: "हातमा आउने तलब", en: "Take-home salary", neNote: "एसएसएफ, सञ्चय कोष, सीआईटी र कर कटाएर", enNote: "After SSF, provident fund, CIT and tax" },
  { slug: "emi", group: "money", ne: "ऋणको किस्ता (EMI)", en: "Loan EMI", neNote: "मासिक किस्ता र कुल ब्याज", enNote: "Monthly instalment and total interest" },
  { slug: "vat", group: "money", ne: "भ्याट गणना", en: "VAT calculator", neNote: "१३% भ्याट जोड्नुहोस् वा घटाउनुहोस्", enNote: "Add or remove 13% VAT" },
  { slug: "fd", group: "money", ne: "मुद्दती निक्षेपको ब्याज", en: "Fixed deposit interest", neNote: "कर कट्टीपछिको ब्याज र जम्मा रकम", enNote: "Interest after tax, and the maturity amount" },
  { slug: "remit", group: "money", ne: "रेमिट्यान्स क्याल्कुलेटर", en: "Remittance calculator", neNote: "कतार, युएई, मलेसिया, कोरियाबाट पठाउँदा", enNote: "From Qatar, UAE, Malaysia, Korea and more" },
  { slug: "share", group: "money", ne: "सेयर गणना", en: "Share calculator", neNote: "कमिसन, सेबोन शुल्क, डिपी र पुँजीगत लाभ कर", enNote: "Commission, SEBON fee, DP charge and capital gains tax" },
  { slug: "ipo", group: "money", ne: "बोनस, हकप्रद र आईपीओ", en: "Bonus, right and IPO", neNote: "बुक क्लोजरपछिको मूल्य र आईपीओ पर्ने सम्भावना", enNote: "Price after book closure, and IPO allotment chance" },
  { slug: "preeti", group: "writing", ne: "प्रीति देखि युनिकोड", en: "Preeti to Unicode", neNote: "पुरानो फन्टको पाठ युनिकोडमा", enNote: "Old Preeti-font text into Unicode" },
  { slug: "unicode-to-preeti", group: "writing", ne: "युनिकोडबाट प्रीति", en: "Unicode to Preeti", neNote: "युनिकोड पाठ प्रीति फन्टमा, छपाइका लागि", enNote: "Unicode text into the Preeti font, for print" },
  { slug: "unicode", group: "writing", ne: "नेपाली युनिकोड टाइपिङ", en: "Nepali Unicode typing", neNote: "रोमनमा लेख्नुहोस्, देवनागरीमा पाउनुहोस्", enNote: "Type in Roman letters, get Devanagari" },
  { slug: "words", group: "writing", ne: "अङ्कलाई अक्षरमा", en: "Amount in words", neNote: "चेक र बिलका लागि, लाख र करोडमा", enNote: "For cheques and bills, in lakh and crore" },
  { slug: "nepali-date-words", group: "writing", ne: "मिति अक्षरमा", en: "Date in words", neNote: "वि.सं. मिति शब्दमा", enNote: "A BS date written in words" },
  { slug: "nepali-numbers", group: "writing", ne: "नेपाली अङ्क", en: "Nepali numbers", neNote: "१२३ ↔ 123", enNote: "१२३ ↔ 123" },
  { slug: "romanize", group: "writing", ne: "नेपालीबाट रोमन", en: "Nepali to Roman", neNote: "नाम अंग्रेजी अक्षरमा", enNote: "Names in English letters" },
  { slug: "photo", group: "files", ne: "फोटो रिसाइज", en: "Photo resizer", neNote: "लोक सेवा र अनलाइन फारमका लागि", enNote: "For Lok Sewa and online forms" },
  { slug: "pdf", group: "files", ne: "फोटोबाट PDF", en: "Image to PDF", neNote: "स्क्यानलाई ५०० KB भन्दा सानो PDF मा", enNote: "Scans into one PDF under 500 KB" },
  { slug: "compress", group: "files", ne: "फोटो सानो बनाउनुहोस्", en: "Image compressor", neNote: "KB घटाउनुहोस्, १०८०p मा", enNote: "Fewer KB, at 1080p" },
  { slug: "pdf-form", group: "files", ne: "PDF फारम भर्नुहोस्", en: "PDF form filler", neNote: "फारम भर्नुहोस्, सही र मिति थप्नुहोस्", enNote: "Fill forms, add a signature and a date" },
  { slug: "clipper", group: "files", ne: "P2P क्लिपर", en: "P2P Clipper", neNote: "फोन र कम्प्युटरबीच पाठ र फाइल सिधै पठाउनुहोस्", enNote: "Send text and files straight between your devices" },
  { slug: "loksewa", group: "exams", ne: "लोक सेवा तयारी", en: "Loksewa practice", neNote: "पाठ्यक्रमअनुसार प्रश्न, कारण र स्रोतसहित", enNote: "Questions by syllabus, with reasons and sources" },
  { slug: "license", group: "exams", ne: "लाइसेन्स परीक्षा", en: "Licence test", neNote: "विभागका ५०० प्रश्न, नमुना परीक्षा", enNote: "DoTM's 500 questions, mock test" },
  { slug: "gpa", group: "exams", ne: "जीपीए गणना", en: "GPA calculator", neNote: "एसईई र एनईबीको ग्रेड र जीपीए", enNote: "SEE and NEB grades and GPA" },
  { slug: "cgpa", group: "exams", ne: "सीजीपीए गणना", en: "CGPA calculator", neNote: "टीयू, केयू, पीयूका सेमेस्टरबाट", enNote: "From TU, KU and PU semesters" },
  { slug: "land", group: "home", ne: "जग्गा नाप", en: "Land area", neNote: "रोपनी, आना, बिघा, कट्ठा, वर्ग फिट", enNote: "Ropani, aana, bigha, kattha, square feet" },
  { slug: "nea", group: "home", ne: "बिजुली बिल", en: "Electricity bill", neNote: "युनिट र एम्पियरअनुसार", enNote: "By units and meter amperes" },
  { slug: "vehicle-tax", group: "home", ne: "सवारी साधन कर", en: "Vehicle tax", neNote: "सातै प्रदेश, सीसी र विद्युतीय", enNote: "All seven provinces, by cc and EV" },
  { slug: "bus-fare", group: "home", ne: "बस भाडा", en: "Bus fare", neNote: "अन्तरप्रदेश मार्ग, नर्मल र डिलक्स", enNote: "Inter-province routes, normal and deluxe" },
  { slug: "fuel-cost", group: "home", ne: "यात्राको इन्धन खर्च", en: "Trip fuel cost", neNote: "दूरी र माइलेजबाट आजको भाउमा", enNote: "From distance and mileage, at today's price" },
  { slug: "time", group: "daily", ne: "नेपाल र विदेशको समय", en: "Nepal time abroad", neNote: "खाडी, मलेसिया, कोरिया, जापान, अस्ट्रेलिया, अमेरिका", enNote: "Gulf, Malaysia, Korea, Japan, Australia, US" },
  { slug: "units", group: "daily", ne: "तोला, धार्नी, पाथी", en: "Tola, dharni, pathi", neNote: "पुराना नापतौल ग्राम र लिटरमा", enNote: "Old weights and measures in grams and litres" },
  { slug: "bmi", group: "daily", ne: "बीएमआई", en: "BMI calculator", neNote: "किलो र फिट-इन्चमा", enNote: "In kg, and feet and inches" },
  { slug: "ics", group: "daily", ne: "कार्यक्रम क्यालेन्डरमा", en: "Events to your calendar", neNote: "वि.सं. मितिका बिदा र कार्यक्रम गुगल, आउटलुक र फोनमा", enNote: "BS dates and office holidays to Google, Outlook and your phone" },
  { slug: "phone-numbers", group: "daily", ne: "उपयोगी फोन नम्बर", en: "Useful phone numbers", neNote: "प्रहरी, एम्बुलेन्स, दमकल, अस्पताल र सेवा", enNote: "Police, ambulance, fire, hospitals and services" },
  { slug: "alerts", group: "daily", ne: "विपद् सूचना", en: "Disaster alerts", neNote: "बाढी, वर्षा र सडकका चेतावनी, विपद् पोर्टलबाट", enNote: "Flood, rain and road warnings, from BIPAD" },
  { slug: "saait", group: "daily", ne: "विवाह र व्रतबन्ध साइत", en: "Wedding and bratabandha saait", neNote: "यस वर्षका शुभ दिन, पात्रोबाट", enNote: "This year's auspicious days, from the calendar" },
  { slug: "kundali", group: "daily", ne: "जन्मकुण्डली", en: "Kundali", neNote: "लग्न, राशि, नक्षत्र र दशा (परीक्षण)", enNote: "Lagna, rashi, nakshatra and dasha (trial)" },
];

/** The privacy policy: a page in the tools' frame, not a tool, so not in the list. */
export const privacyPage: Tool = { slug: "privacy", group: "daily", ne: "गोपनीयता", en: "Privacy", neNote: "", enNote: "" };

/** About 400bc.com and its installed app (.arch/0022): a page in the tools' frame, not a tool. */
export const aboutPage: Tool = { slug: "about", group: "daily", ne: "बारेमा", en: "About", neNote: "", enNote: "" };

/** Widgets for other sites to paste (.arch/0019): a page in the tools' frame, not a tool. */
export const widgetsPage: Tool = { slug: "widgets", group: "daily", ne: "वेबसाइटका लागि विजेट", en: "Widgets for your website", neNote: "", enNote: "" };

export const toolBySlug = (slug: string) => tools.find((t) => t.slug === slug) as Tool;

/**
 * Tools that people often need next, across groups (.arch/0006): a row under
 * each tool, beside the footer's list of its own group. Every slug is a tool
 * above; the build fails on one that is not.
 */
export const related: Record<string, string[]> = {
  gold: ["forex", "emi"],
  ics: ["nepali-date-words", "time"],
  forex: ["remit", "gold"],
  fuel: ["fuel-cost", "vehicle-tax"],
  tax: ["salary", "fd"],
  salary: ["tax", "emi"],
  emi: ["fd", "land"],
  fd: ["tax", "emi"],
  remit: ["forex", "time"],
  share: ["ipo", "tax"],
  ipo: ["share", "fd"],
  preeti: ["unicode-to-preeti", "unicode"],
  "unicode-to-preeti": ["preeti", "unicode"],
  unicode: ["preeti", "romanize"],
  romanize: ["unicode", "preeti"],
  words: ["nepali-numbers", "nepali-date-words"],
  photo: ["compress", "pdf"],
  pdf: ["photo", "pdf-form"],
  compress: ["photo", "pdf"],
  "pdf-form": ["pdf", "unicode"],
  clipper: ["compress", "pdf"],
  loksewa: ["license", "gpa"],
  license: ["loksewa", "vehicle-tax"],
  land: ["emi", "vehicle-tax"],
  "vehicle-tax": ["fuel", "license"],
  "fuel-cost": ["fuel", "bus-fare"],
  "bus-fare": ["fuel-cost", "time"],
  kundali: ["nepali-date-words", "time"],
  saait: ["kundali", "nepali-date-words"],
  alerts: ["phone-numbers", "bus-fare"],
  "phone-numbers": ["alerts", "time"],
};
for (const [slug, next] of Object.entries(related)) {
  for (const s of [slug, ...next]) if (!tools.some((t) => t.slug === s)) throw new Error(`related: no tool "${s}"`);
}
