/** The names a kundali is written in, and its sentences, in both languages. */
import type { Locale } from "../site.ts";
import type { Graha } from "./chart.ts";

interface Words {
  signs: string[];
  nakshatras: string[];
  grahas: Record<Graha, string>;
  /** For the chart's small boxes. */
  short: Record<Graha, string>;
}

export const words: Record<Locale, Words> = {
  ne: {
    signs: ["मेष", "वृष", "मिथुन", "कर्कट", "सिंह", "कन्या", "तुला", "वृश्चिक", "धनु", "मकर", "कुम्भ", "मीन"],
    nakshatras: [
      "अश्विनी", "भरणी", "कृत्तिका", "रोहिणी", "मृगशिरा", "आर्द्रा", "पुनर्वसु", "पुष्य", "आश्लेषा",
      "मघा", "पूर्वाफाल्गुनी", "उत्तराफाल्गुनी", "हस्त", "चित्रा", "स्वाती", "विशाखा", "अनुराधा", "ज्येष्ठा",
      "मूल", "पूर्वाषाढा", "उत्तराषाढा", "श्रवण", "धनिष्ठा", "शतभिषा", "पूर्वाभाद्रपदा", "उत्तराभाद्रपदा", "रेवती",
    ],
    grahas: { sun: "सूर्य", moon: "चन्द्र", mars: "मङ्गल", mercury: "बुध", jupiter: "बृहस्पति", venus: "शुक्र", saturn: "शनि", rahu: "राहु", ketu: "केतु" },
    short: { sun: "सू", moon: "चं", mars: "मं", mercury: "बु", jupiter: "बृ", venus: "शु", saturn: "श", rahu: "रा", ketu: "के" },
  },
  en: {
    signs: ["Mesh", "Vrish", "Mithun", "Karkat", "Simha", "Kanya", "Tula", "Vrishchik", "Dhanu", "Makar", "Kumbha", "Meen"],
    nakshatras: [
      "Ashwini", "Bharani", "Krittika", "Rohini", "Mrigashira", "Ardra", "Punarvasu", "Pushya", "Ashlesha",
      "Magha", "Purva Phalguni", "Uttara Phalguni", "Hasta", "Chitra", "Swati", "Vishakha", "Anuradha", "Jyeshtha",
      "Mula", "Purva Ashadha", "Uttara Ashadha", "Shravana", "Dhanishtha", "Shatabhisha", "Purva Bhadrapada", "Uttara Bhadrapada", "Revati",
    ],
    grahas: { sun: "Sun (Surya)", moon: "Moon (Chandra)", mars: "Mars (Mangal)", mercury: "Mercury (Budha)", jupiter: "Jupiter (Brihaspati)", venus: "Venus (Shukra)", saturn: "Saturn (Shani)", rahu: "Rahu", ketu: "Ketu" },
    short: { sun: "Su", moon: "Mo", mars: "Ma", mercury: "Me", jupiter: "Ju", venus: "Ve", saturn: "Sa", rahu: "Ra", ketu: "Ke" },
  },
};
