/**
 * /phone-numbers: Nepal's emergency and public-service numbers (.arch/0021).
 * Every number is copied from the page of the body that runs it, or of a
 * body that publishes it for the public, read on the date in `sources`.
 * A number that two official pages give differently, or that only an old
 * page gives, is left out rather than guessed. Change a number only with a
 * source read that day, and move its source's `checked` date.
 */

export type CategoryId = "emergency" | "helplines" | "hospitals" | "tourist" | "utilities" | "telecom" | "government";

export const categories: { id: CategoryId; ne: string; en: string; icon: string }[] = [
  { id: "emergency", ne: "आपत्कालीन", en: "Emergency", icon: "siren" },
  { id: "helplines", ne: "सहायता लाइन", en: "Helplines", icon: "heart" },
  { id: "hospitals", ne: "अस्पताल", en: "Hospitals", icon: "hospital" },
  { id: "tourist", ne: "पर्यटक प्रहरी", en: "Tourist Police", icon: "shield" },
  { id: "utilities", ne: "बिजुली र खानेपानी", en: "Electricity and water", icon: "bolt" },
  { id: "telecom", ne: "फोन र इन्टरनेट", en: "Phone and internet", icon: "phone" },
  { id: "government", ne: "सरकारी सेवा", en: "Government services", icon: "building" },
];

export interface Source {
  ne: string;
  en: string;
  url: string;
  /** The day this page was read for these numbers (YYYY-MM-DD). */
  checked: string;
}

export const sources = {
  police: { ne: "नेपाल प्रहरी", en: "Nepal Police", url: "https://nepalpolice.gov.np/tourist-police", checked: "2026-12-27" },
  ncell: { ne: "एनसेलको आपत्कालीन सेवा सूची", en: "Ncell's emergency services list", url: "https://www.ncell.com.np/en/individual/emergency-services-information", checked: "2026-12-27" },
  ncellCare: { ne: "एनसेल", en: "Ncell", url: "https://www.ncell.com.np/en/individual/contact-us", checked: "2026-12-27" },
  ntc: { ne: "नेपाल टेलिकम", en: "Nepal Telecom", url: "https://www.ntc.net.np/about-us/contact", checked: "2026-12-27" },
  gunaso: { ne: "प्रधानमन्त्री कार्यालय, हेलो सरकार", en: "Office of the Prime Minister, Hello Sarkar", url: "https://gunaso.opmcm.gov.np/en", checked: "2026-12-27" },
  nea: { ne: "नेपाल विद्युत प्राधिकरण", en: "Nepal Electricity Authority", url: "https://nea.org.np/faq", checked: "2026-12-27" },
  kukl: { ne: "काठमाडौं उपत्यका खानेपानी लिमिटेड", en: "Kathmandu Upatyaka Khanepani Limited", url: "https://kukl.org.np/e-services/e-service-support", checked: "2026-12-27" },
  bir: { ne: "वीर अस्पताल", en: "Bir Hospital", url: "https://www.birhospital.gov.np/en/contact", checked: "2026-12-27" },
  tuth: { ne: "त्रिवि शिक्षण अस्पताल", en: "TU Teaching Hospital", url: "https://www.tuth.org.np/contact", checked: "2026-12-27" },
  nph: { ne: "नेपाल प्रहरी अस्पताल", en: "Nepal Police Hospital", url: "https://nph.nepalpolice.gov.np/departments/emergency/", checked: "2026-12-27" },
  dfat: { ne: "अस्ट्रेलियाली दूतावासको अस्पताल सूची (मे २०२६)", en: "Australian Embassy's list of hospitals (May 2026)", url: "https://nepal.embassy.gov.au/files/kmdu/List%20of%20Hospitals%2020052026.pdf", checked: "2026-12-27" },
} satisfies Record<string, Source>;
export type SourceId = keyof typeof sources;

export interface PhoneNumber {
  /** As people dial it in Nepal: "100", "01-5321119", "9851289445". */
  n: string;
  /** What this one number is for, when an entry has more than one. */
  ne?: string;
  en?: string;
}

export interface Entry {
  id: string;
  cat: CategoryId;
  ne: string;
  en: string;
  /** One line on when to call, or where it is. */
  noteNe?: string;
  noteEn?: string;
  nums: PhoneNumber[];
  src: SourceId[];
}

const fromOther = { ne: "अर्को नेटवर्कबाट", en: "from other networks" };

export const entries: Entry[] = [
  // Emergency: the short codes work from any phone, free (Ncell's list).
  { id: "police", cat: "emergency", ne: "प्रहरी", en: "Police", noteNe: "अपराध, झगडा वा कुनै पनि आपत्", noteEn: "Crime, a fight, or any emergency", nums: [{ n: "100" }], src: ["police", "ncell"] },
  { id: "fire", cat: "emergency", ne: "दमकल", en: "Fire brigade", nums: [{ n: "101" }], src: ["ncell"] },
  { id: "ambulance", cat: "emergency", ne: "एम्बुलेन्स", en: "Ambulance", nums: [{ n: "102" }], src: ["ncell"] },
  { id: "traffic", cat: "emergency", ne: "ट्राफिक प्रहरी", en: "Traffic Police", noteNe: "सडक दुर्घटना र जाम", noteEn: "Road accidents and traffic", nums: [{ n: "103" }], src: ["police", "ncell"] },
  { id: "missing-child", cat: "emergency", ne: "हराएका बालबालिका", en: "Missing child", nums: [{ n: "104" }], src: ["ncell"] },
  { id: "disaster", cat: "emergency", ne: "विपद् हेल्पलाइन", en: "Disaster helpline", noteNe: "बाढी, पहिरो, भूकम्प", noteEn: "Flood, landslide, earthquake", nums: [{ n: "1234" }], src: ["ncell"] },
  { id: "apf", cat: "emergency", ne: "सशस्त्र प्रहरी बल", en: "Armed Police Force", nums: [{ n: "1114" }], src: ["ncell"] },
  { id: "army-rescue", cat: "emergency", ne: "नेपाली सेना, खोज, उद्धार र राहत", en: "Nepal Army search, rescue and relief", nums: [{ n: "1191" }], src: ["ncell"] },
  { id: "police-tollfree", cat: "emergency", ne: "नेपाल प्रहरीको टोल फ्री नम्बर", en: "Nepal Police toll-free number", nums: [{ n: "16600141516" }], src: ["police"] },
  { id: "police-hq", cat: "emergency", ne: "प्रहरी प्रधान कार्यालय, नक्साल", en: "Police Headquarters, Naxal", nums: [{ n: "01-5719900" }], src: ["police"] },

  // Helplines
  { id: "women", cat: "helplines", ne: "महिला हेल्पलाइन", en: "Women's helpline", noteNe: "हिंसा वा दुर्व्यवहार भोगेका महिलाका लागि", noteEn: "For women facing violence or abuse", nums: [{ n: "1145" }], src: ["ncell"] },
  { id: "child", cat: "helplines", ne: "बाल हेल्पलाइन", en: "Child helpline", noteNe: "जोखिममा परेका बालबालिकाका लागि", noteEn: "For children at risk", nums: [{ n: "1098" }], src: ["ncell"] },
  { id: "mental", cat: "helplines", ne: "मानसिक अस्पताल, लगनखेल", en: "Mental Hospital, Lagankhel", noteNe: "मानसिक स्वास्थ्य सहायता", noteEn: "Mental health support", nums: [{ n: "1166" }], src: ["ncell"] },
  { id: "vet", cat: "helplines", ne: "नेपाल पशुचिकित्सक संघ", en: "Nepal Veterinary Association", noteNe: "पशुपन्छीको उपचार", noteEn: "Help for animals", nums: [{ n: "1159" }], src: ["ncell"] },

  // Hospitals, each from its own page where it has one.
  { id: "bir", cat: "hospitals", ne: "वीर अस्पताल", en: "Bir Hospital", noteNe: "महाबौद्ध, काठमाडौं", noteEn: "Mahaboudha, Kathmandu", nums: [{ n: "01-5321119" }, { n: "01-5321988" }, { n: "01-5322865" }], src: ["bir"] },
  { id: "tuth", cat: "hospitals", ne: "त्रिवि शिक्षण अस्पताल", en: "TU Teaching Hospital", noteNe: "महाराजगन्ज, काठमाडौं", noteEn: "Maharajgunj, Kathmandu", nums: [{ n: "01-4512505" }], src: ["tuth", "dfat"] },
  { id: "nph", cat: "hospitals", ne: "नेपाल प्रहरी अस्पताल", en: "Nepal Police Hospital", noteNe: "महाराजगन्ज, काठमाडौं", noteEn: "Maharajgunj, Kathmandu", nums: [{ n: "01-5971940" }, { n: "01-5971941" }, { n: "01-5971945" }, { n: "01-4512530" }, { n: "01-5971944", ne: "रक्त सञ्चार केन्द्र", en: "blood bank" }], src: ["nph"] },
  { id: "trauma", cat: "hospitals", ne: "राष्ट्रिय ट्रमा सेन्टर", en: "National Trauma Centre", noteNe: "महाबौद्ध, काठमाडौं", noteEn: "Mahaboudha, Kathmandu", nums: [{ n: "01-5324928" }, { n: "01-5326863" }], src: ["dfat"] },
  { id: "patan", cat: "hospitals", ne: "पाटन अस्पताल", en: "Patan Hospital", noteNe: "लगनखेल, ललितपुर", noteEn: "Lagankhel, Lalitpur", nums: [{ n: "01-5422278" }, { n: "01-5422266" }], src: ["dfat"] },
  { id: "bharatpur", cat: "hospitals", ne: "भरतपुर अस्पताल", en: "Bharatpur Hospital", noteNe: "भरतपुर, चितवन", noteEn: "Bharatpur, Chitwan", nums: [{ n: "056-597003" }, { n: "9855092280" }], src: ["dfat"] },

  // Tourist Police (Nepal Police's page).
  { id: "tourist-hotline", cat: "tourist", ne: "पर्यटक प्रहरी हटलाइन", en: "Tourist Police hotline", noteNe: "टोल फ्री", noteEn: "Toll-free", nums: [{ n: "1144" }], src: ["police"] },
  { id: "tourist-hq", cat: "tourist", ne: "पर्यटक प्रहरी, भृकुटीमण्डप", en: "Tourist Police, Bhrikutimandap", noteNe: "मुख्य कार्यालय, काठमाडौं", noteEn: "Head office, Kathmandu", nums: [{ n: "01-5347041" }, { n: "9851289445" }], src: ["police"] },
  { id: "tourist-thamel", cat: "tourist", ne: "पर्यटक प्रहरी, ठमेल", en: "Tourist Police, Thamel", nums: [{ n: "9851289453" }], src: ["police"] },
  { id: "tourist-airport", cat: "tourist", ne: "पर्यटक प्रहरी, विमानस्थल", en: "Tourist Police, Airport", nums: [{ n: "9851289450" }], src: ["police"] },
  { id: "tourist-basantapur", cat: "tourist", ne: "पर्यटक प्रहरी, बसन्तपुर", en: "Tourist Police, Basantapur", nums: [{ n: "9851289454" }], src: ["police"] },
  { id: "tourist-pashupati", cat: "tourist", ne: "पर्यटक प्रहरी, पशुपति", en: "Tourist Police, Pashupati", nums: [{ n: "9851289446" }], src: ["police"] },
  { id: "tourist-bouddha", cat: "tourist", ne: "पर्यटक प्रहरी, बौद्ध", en: "Tourist Police, Bouddha", nums: [{ n: "9851289451" }], src: ["police"] },
  { id: "tourist-swoyambhu", cat: "tourist", ne: "पर्यटक प्रहरी, स्वयम्भू", en: "Tourist Police, Swoyambhu", nums: [{ n: "9851289452" }], src: ["police"] },
  { id: "tourist-patan", cat: "tourist", ne: "पर्यटक प्रहरी, पाटन", en: "Tourist Police, Patan", nums: [{ n: "9851289449" }], src: ["police"] },
  { id: "tourist-bhaktapur", cat: "tourist", ne: "पर्यटक प्रहरी, भक्तपुर", en: "Tourist Police, Bhaktapur", nums: [{ n: "9851289448" }], src: ["police"] },
  { id: "tourist-nagarkot", cat: "tourist", ne: "पर्यटक प्रहरी, नगरकोट", en: "Tourist Police, Nagarkot", nums: [{ n: "9851289447" }], src: ["police"] },
  { id: "tourist-pokhara", cat: "tourist", ne: "पर्यटक प्रहरी, पोखरा", en: "Tourist Police, Pokhara", nums: [{ n: "061-462761" }, { n: "9856082761" }], src: ["police"] },
  { id: "tourist-sauraha", cat: "tourist", ne: "पर्यटक प्रहरी, सौराहा", en: "Tourist Police, Sauraha", noteNe: "चितवन", noteEn: "Chitwan", nums: [{ n: "9844208699" }], src: ["police"] },
  { id: "tourist-lukla", cat: "tourist", ne: "पर्यटक प्रहरी, लुक्ला", en: "Tourist Police, Lukla", noteNe: "सोलुखुम्बु", noteEn: "Solukhumbu", nums: [{ n: "9852821304" }], src: ["police"] },
  { id: "tourist-kakarbhitta", cat: "tourist", ne: "पर्यटक प्रहरी, काँकडभिट्टा", en: "Tourist Police, Kakarbhitta", noteNe: "झापा", noteEn: "Jhapa", nums: [{ n: "023-566459" }], src: ["police"] },
  { id: "tourist-birgunj", cat: "tourist", ne: "पर्यटक प्रहरी, वीरगन्ज", en: "Tourist Police, Birgunj", noteNe: "पर्सा", noteEn: "Parsa", nums: [{ n: "051-417410" }], src: ["police"] },
  { id: "tourist-rara", cat: "tourist", ne: "अस्थायी पर्यटक प्रहरी चौकी, रारा", en: "Temporary Tourist Police post, Rara", noteNe: "मुगु", noteEn: "Mugu", nums: [{ n: "9858023958" }], src: ["police"] },

  // Electricity and water
  { id: "nea-outage", cat: "utilities", ne: "बत्ती गयो: विद्युत प्राधिकरण हटलाइन", en: "Power cut: NEA hotline", noteNe: "बत्ती गएको खबर गर्न", noteEn: "To report a power cut", nums: [{ n: "1150" }], src: ["nea"] },
  { id: "nea-office", cat: "utilities", ne: "नेपाल विद्युत प्राधिकरण, केन्द्रीय कार्यालय", en: "Nepal Electricity Authority, central office", noteNe: "दरबारमार्ग, काठमाडौं", noteEn: "Durbarmarg, Kathmandu", nums: [{ n: "01-4153051" }], src: ["nea"] },
  { id: "kukl", cat: "utilities", ne: "काठमाडौं उपत्यका खानेपानी लिमिटेड", en: "Kathmandu Upatyaka Khanepani Limited (KUKL)", noteNe: "उपत्यकाको खानेपानी", noteEn: "Water in Kathmandu Valley", nums: [{ n: "01-4117356" }, { n: "01-4117358" }], src: ["kukl"] },

  // Phone and internet
  { id: "ntc-mobile", cat: "telecom", ne: "नेपाल टेलिकम मोबाइल", en: "Nepal Telecom mobile", noteNe: "मोबाइल र रोमिङको जिज्ञासा वा उजुरी", noteEn: "Mobile and roaming questions or complaints", nums: [{ n: "1498", ne: "टेलिकमबाट निःशुल्क", en: "free from NT" }, { n: "01-5901498", ...fromOther }], src: ["ntc"] },
  { id: "ntc-fixed", cat: "telecom", ne: "नेपाल टेलिकम ल्यान्डलाइन र इन्टरनेट", en: "Nepal Telecom landline and internet", noteNe: "ल्यान्डलाइन, एडीएसएल र फाइबर", noteEn: "Landline, ADSL and fibre", nums: [{ n: "198", ne: "टेलिकमबाट निःशुल्क", en: "free from NT" }, { n: "01-5190198", ...fromOther }, { n: "197", ne: "नम्बर सोधपुछ", en: "number inquiry" }], src: ["ntc"] },
  { id: "ncell", cat: "telecom", ne: "एनसेल ग्राहक सेवा", en: "Ncell customer care", noteNe: "२४ घण्टा", noteEn: "24 hours", nums: [{ n: "9005", ne: "प्रिपेड", en: "prepaid" }, { n: "9007", ne: "प्रो र बिज", en: "Pro and Biz" }, { n: "9809005000", ...fromOther }], src: ["ncellCare"] },

  // Government services
  { id: "hello-sarkar", cat: "government", ne: "हेलो सरकार", en: "Hello Sarkar", noteNe: "सरकारी सेवाबारे गुनासो", noteEn: "Complaints about any government service", nums: [{ n: "1111" }, { n: "9851145045", ne: "एसएमएस, ह्वाट्सएप, भाइबर", en: "SMS, WhatsApp, Viber" }], src: ["gunaso"] },
  { id: "ciaa", cat: "government", ne: "अख्तियार दुरुपयोग अनुसन्धान आयोग", en: "CIAA (abuse of authority, corruption)", nums: [{ n: "107" }], src: ["ncell"] },
  { id: "moha", cat: "government", ne: "गृह मन्त्रालय", en: "Ministry of Home Affairs", nums: [{ n: "1112" }], src: ["ncell"] },
  { id: "nid", cat: "government", ne: "राष्ट्रिय परिचयपत्र तथा पञ्जीकरण विभाग", en: "Department of National ID and Civil Registration", nums: [{ n: "1147" }], src: ["ncell"] },
  { id: "weather", cat: "government", ne: "जल तथा मौसम विज्ञान विभाग", en: "Department of Hydrology and Meteorology", noteNe: "मौसम र आपत्कालीन सूचना", noteEn: "Weather and emergency information", nums: [{ n: "1155" }], src: ["ncell"] },
];

/** The tel: link for a number as dialled in Nepal: short codes as they are, others with +977. */
export function telHref(n: string): string {
  const d = n.replace(/\D/g, "");
  if (d.length <= 4) return `tel:${d}`;
  if (d.startsWith("1660")) return `tel:${d}`; // toll-free, dialled whole inside Nepal
  if (/^9[78]\d{8}$/.test(d)) return `tel:+977${d}`;
  return `tel:+977${d.replace(/^0/, "")}`;
}

/** What the search box matches: names and notes in both languages, and the digits with no dashes. */
export function searchKey(e: Entry, catNe: string, catEn: string): string {
  return normalize([e.ne, e.en, e.noteNe, e.noteEn, catNe, catEn, ...e.nums.flatMap((x) => [x.n, x.n.replace(/\D/g, ""), x.ne, x.en])].filter(Boolean).join(" "));
}

/** Lower case, Devanagari digits as 0-9, dashes and spaces dropped from runs of digits. */
export function normalize(s: string): string {
  return s
    .toLowerCase()
    .replace(/[०-९]/g, (d) => String("०१२३४५६७८९".indexOf(d)))
    .replace(/(\d)[-\s]+(?=\d)/g, "$1");
}

export function matches(key: string, query: string): boolean {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  return words.every((w) => key.includes(w));
}

/** The newest day any source was read: the page's "last checked". */
export const lastChecked = Object.values(sources as Record<string, Source>).map((s) => s.checked).sort().at(-1)!;
