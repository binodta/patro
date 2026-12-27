/**
 * The subject areas Loksewa's pages group topics, units and modes under, each
 * with an icon and a hue, so a subject reads the same wherever it is shown:
 * on the hub's cards, an exam's units, a topic and a question (.arch/0010).
 *
 * Icons are line drawings on a 24-unit square in the text's own colour, the
 * home page's style (.arch/0007), held once per page as a <symbol> in
 * Kit.astro's sprite. They are decoration: the words beside each say what it
 * is. A hue is an HSL hue; the page sets saturation and lightness per theme.
 */
import type { Localized } from "../quiz/quiz.ts";

export interface Area {
  id: string;
  name: Localized;
  hue: number;
}

/** In the order the hub shows them: the general papers first, then the job papers. */
export const areas: Area[] = [
  { id: "governance", name: { ne: "संविधान र शासन", en: "Constitution and governance" }, hue: 215 },
  { id: "law", name: { ne: "ऐन र नियम", en: "Acts and rules" }, hue: 240 },
  { id: "history", name: { ne: "इतिहास", en: "History" }, hue: 28 },
  { id: "geo", name: { ne: "भूगोल", en: "Geography" }, hue: 185 },
  { id: "society", name: { ne: "समाज र संस्कृति", en: "Society and culture" }, hue: 320 },
  { id: "economy", name: { ne: "अर्थतन्त्र", en: "Economy" }, hue: 145 },
  { id: "current", name: { ne: "समसामयिक", en: "Current affairs" }, hue: 4 },
  { id: "world", name: { ne: "विश्व", en: "The world" }, hue: 200 },
  { id: "environment", name: { ne: "वातावरण", en: "Environment" }, hue: 95 },
  { id: "science", name: { ne: "विज्ञान र प्रविधि", en: "Science and technology" }, hue: 265 },
  { id: "health", name: { ne: "स्वास्थ्य", en: "Health" }, hue: 350 },
  { id: "skills", name: { ne: "कार्यालय सीप र तार्किकता", en: "Office skills and reasoning" }, hue: 280 },
  { id: "english", name: { ne: "अङ्ग्रेजी भाषा", en: "English language" }, hue: 170 },
  { id: "management", name: { ne: "व्यवस्थापन", en: "Management" }, hue: 42 },
  { id: "nursing", name: { ne: "नर्सिङ", en: "Nursing" }, hue: 340 },
  { id: "engineering", name: { ne: "इन्जिनियरिङ", en: "Engineering" }, hue: 25 },
];

const byId = new Map(areas.map((a) => [a.id, a]));
/** A topic's area: the first part of its id ("geo/solar" is geography). */
export const areaOf = (topic: string): Area => {
  const a = byId.get(topic.split("/")[0]);
  if (!a) throw new Error(`loksewa: no area for topic "${topic}" (lib/loksewa/areas.ts)`);
  return a;
};

const book = '<path d="M4 19.5A2.5 2.5 0 0 1 6.5 17H20V3H6.5A2.5 2.5 0 0 0 4 5.5z"/><path d="M4 19.5A2.5 2.5 0 0 0 6.5 22H20v-5"/>';

export const icons: Record<string, string> = {
  // The tool's own, as on the home page.
  loksewa: '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.5h6V4M9 13l2 2 4-4"/>',
  exam: '<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c3 2 9 2 12 0v-5M22 9v5"/>',
  // Areas.
  governance: '<path d="M3 21h18M5 21V10M9.5 21V10M14.5 21V10M19 21V10M2 10l10-6 10 6z"/>',
  law: book + '<path d="M9 8h7M9 12h5"/>',
  history: '<path d="M6 2h12M6 22h12M7 2c0 5 10 5 10 10S7 17 7 22M17 2c0 5-10 5-10 10s10 5 10 10"/>',
  geo: '<path d="M9 4L3 6v14l6-2 6 2 6-2V4l-6 2z"/><path d="M9 4v14M15 6v14"/>',
  society: '<circle cx="9" cy="8" r="3"/><path d="M3 20a6 6 0 0 1 12 0"/><circle cx="17" cy="9" r="2.5"/><path d="M16 14.5a5 5 0 0 1 6 5"/>',
  economy: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/>',
  current: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M7 8h10M7 12h10M7 16h6"/>',
  world: '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>',
  environment: '<path d="M5 21c0-9 5-15 15-16-1 10-7 15-15 16z"/><path d="M5 21l8-8"/>',
  science: '<path d="M9 3h6M10 3v6L4.5 19A1.5 1.5 0 0 0 6 21h12a1.5 1.5 0 0 0 1.5-2L14 9V3"/><path d="M7 15h10"/>',
  health: '<path d="M20.8 8.6a5 5 0 0 0-8.8-3.2 5 5 0 0 0-8.8 3.2c0 5.4 8.8 11.4 8.8 11.4s8.8-6 8.8-11.4z"/><path d="M12 9v5M9.5 11.5h5"/>',
  skills: '<path d="M9 18h6M10 22h4M12 2a7 7 0 0 0-4 12.7V17h8v-2.3A7 7 0 0 0 12 2z"/>',
  english: '<path d="M4 19l5-14 5 14M6 14h6"/><path d="M15 15.5a2.5 2.5 0 1 0 5 0v-3a2.5 2.5 0 1 0-5 0M20 19v-6.5"/>',
  management: '<rect x="3" y="7" width="18" height="13" rx="2"/><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2M3 13h18"/>',
  nursing: '<path d="M6 3v6a6 6 0 0 0 12 0V3"/><path d="M12 15v2a4 4 0 0 0 8 0v-2"/><circle cx="20" cy="13" r="2"/>',
  engineering: '<circle cx="12" cy="12" r="3"/><path d="M12 2v3M12 19v3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M2 12h3M19 12h3M4.9 19.1L7 17M17 7l2.1-2.1"/>',
  // The ways to practise.
  daily: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/>',
  mock: '<circle cx="12" cy="13" r="8"/><path d="M12 9v4l2.5 2M9 2h6"/>',
  quick: '<path d="M13 2L4 14h7l-1 8 9-12h-7z"/>',
  mistakes: '<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5M12 8v4l3 2"/>',
  read: book,
  // Small marks.
  arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  cross: '<path d="M6 6l12 12M18 6L6 18"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  syllabus: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6M8 13h8M8 17h5"/>',
};

for (const a of areas) if (!icons[a.id]) throw new Error(`loksewa: no icon for area "${a.id}"`);
