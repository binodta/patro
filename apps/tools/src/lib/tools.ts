/**
 * Every tool on 400bc.com but the calendar, in the order the home page lists
 * them. The header, the footer, the home page and the sitemap read this.
 */
export interface Tool {
  slug: string;
  ne: string;
  en: string;
  /** One line on what it does. */
  neNote: string;
  enNote: string;
}

export const tools: Tool[] = [
  { slug: "land", ne: "जग्गा नाप", en: "Land area", neNote: "रोपनी, आना, बिघा, कट्ठा, वर्ग फिट", enNote: "Ropani, aana, bigha, kattha, square feet" },
  { slug: "preeti", ne: "प्रीति देखि युनिकोड", en: "Preeti to Unicode", neNote: "पुरानो फन्टको पाठ युनिकोडमा", enNote: "Old Preeti-font text into Unicode" },
  { slug: "unicode", ne: "नेपाली युनिकोड टाइपिङ", en: "Nepali Unicode typing", neNote: "रोमनमा लेख्नुहोस्, देवनागरीमा पाउनुहोस्", enNote: "Type in Roman letters, get Devanagari" },
  { slug: "words", ne: "अङ्कलाई अक्षरमा", en: "Amount in words", neNote: "चेक र बिलका लागि, लाख र करोडमा", enNote: "For cheques and bills, in lakh and crore" },
  { slug: "gold", ne: "सुन चाँदीको भाउ", en: "Gold and silver price", neNote: "आजको दर, तोला र १० ग्राममा", enNote: "Today's rate, per tola and 10 grams" },
  { slug: "forex", ne: "विदेशी मुद्रा दर", en: "Exchange rates", neNote: "नेपाल राष्ट्र बैंकको आजको दर", enNote: "Nepal Rastra Bank's rates today" },
  { slug: "fuel", ne: "पेट्रोल डिजेलको भाउ", en: "Fuel prices", neNote: "नेपाल आयल निगमको खुद्रा मूल्य", enNote: "Nepal Oil Corporation's retail prices" },
  { slug: "tax", ne: "आयकर गणना", en: "Income tax", neNote: "आर्थिक वर्ष २०८३/८४ को दरमा", enNote: "At the 2083/84 rates" },
  { slug: "emi", ne: "ऋणको किस्ता (EMI)", en: "Loan EMI", neNote: "मासिक किस्ता र कुल ब्याज", enNote: "Monthly instalment and total interest" },
  { slug: "units", ne: "तोला, धार्नी, पाथी", en: "Tola, dharni, pathi", neNote: "पुराना नापतौल ग्राम र लिटरमा", enNote: "Old weights and measures in grams and litres" },
  { slug: "photo", ne: "फोटो रिसाइज", en: "Photo resizer", neNote: "लोक सेवा र अनलाइन फारमका लागि", enNote: "For Lok Sewa and online forms" },
  { slug: "pdf", ne: "फोटोबाट PDF", en: "Image to PDF", neNote: "स्क्यानलाई ५०० KB भन्दा सानो PDF मा", enNote: "Scans into one PDF under 500 KB" },
  { slug: "compress", ne: "फोटो सानो बनाउनुहोस्", en: "Image compressor", neNote: "KB घटाउनुहोस्, १०८०p मा", enNote: "Fewer KB, at 1080p" },
  { slug: "pdf-form", ne: "PDF फारम भर्नुहोस्", en: "PDF form filler", neNote: "फारम भर्नुहोस्, सही र मिति थप्नुहोस्", enNote: "Fill forms, add a signature and a date" },
];

export const toolBySlug = (slug: string) => tools.find((t) => t.slug === slug) as Tool;
