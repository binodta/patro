/**
 * A kundali as HTML. Loaded, with Astronomy Engine, when the form is first
 * used. Everything written here is our own text and numbers; nothing the
 * reader typed is put into the page.
 */
import { formatADDate, formatBSDate, isProvisional, toBS, weekdayName, weekdayOf, type RangeFile } from "@patro/core";
import { GRAHAS, kundali, navamsaOf, nakshatraOf, padaOf, signOf, type Birth, type Fact } from "../../lib/kundali/chart.ts";
import { dayAt } from "../../lib/kundali/clock.ts";
import { diamond } from "../../lib/kundali/diamond.ts";
import { words } from "../../lib/kundali/words.ts";
import { digits } from "../../lib/format.ts";
import type { Locale } from "../../lib/site.ts";

const text = {
  en: {
    lagna: "Lagna", rashi: "Rashi (Moon sign)", nakshatra: "Nakshatra", pada: "pada",
    fact: { lagna: "the lagna is", rashi: "the rashi is", nakshatra: "the nakshatra is", pada: "the pada is" },
    earlier: "If the birth was {n} minutes earlier, ", later: "If the birth was {n} minutes later, ",
    earlier1: "If the birth was 1 minute earlier, ", later1: "If the birth was 1 minute later, ",
    chart: "Rashi chart", navamsa: "Navamsa chart", navamsaNote: "The navamsa lagna changes about every 13 minutes, so this chart needs an exact birth time.",
    legend: "The numbers are signs: 1 is Mesh, 12 is Meen. The top middle house is the lagna.",
    positions: "Positions", graha: "Graha", sign: "Sign", degree: "Degree", house: "House",
    dasha: "Vimshottari dasha", from: "From", to: "To", birth: "Birth", provisional: "provisional",
    trial: "Trial version: not yet checked by a jyotishi.",
    other: "Many apps differ",
    same: "Apps that take the Moon from modern astronomy give the same rashi, nakshatra and pada.",
    differs: "Apps that take the Moon from modern astronomy give rashi {r}, nakshatra {n}, pada {p}.",
    sunDiffers: " They put the Sun in {s}.",
    shiftLater: " Their dasha dates are about {m} later.", shiftEarlier: " Their dasha dates are about {m} earlier.", shiftNone: " Their dasha dates are within a month.",
    otherDasha: " Their first dasha is {d}.",
    months: (n: number) => (n === 1 ? "1 month" : `${n} months`),
    weekday: "Born on {d}, before sunrise. A china counts the day from sunrise, so there it is {p}.",
  },
  ne: {
    lagna: "लग्न", rashi: "राशि", nakshatra: "नक्षत्र", pada: "पाउ",
    fact: { lagna: "लग्न", rashi: "राशि", nakshatra: "नक्षत्र", pada: "पाउ" },
    earlier: "जन्म {n} मिनेट अघि भएको भए ", later: "जन्म {n} मिनेट पछि भएको भए ",
    earlier1: "जन्म १ मिनेट अघि भएको भए ", later1: "जन्म १ मिनेट पछि भएको भए ",
    chart: "राशि कुण्डली", navamsa: "नवांश कुण्डली", navamsaNote: "नवांश लग्न करिब १३ मिनेटमै बदलिन्छ, त्यसैले यसलाई ठ्याक्कै जन्म समय चाहिन्छ।",
    legend: "अङ्कले राशि जनाउँछ: १ मेष, १२ मीन। माथि बीचको घर लग्न हो।",
    positions: "ग्रहको स्थिति", graha: "ग्रह", sign: "राशि", degree: "अंश", house: "भाव",
    dasha: "विंशोत्तरी दशा", from: "देखि", to: "सम्म", birth: "जन्म", provisional: "अनुमानित",
    trial: "परीक्षण संस्करण: ज्योतिषीले अझै जाँचेका छैनन्।",
    other: "धेरै एपमा फरक",
    same: "आधुनिक गणितबाट चन्द्रमा निकाल्ने एपमा पनि राशि, नक्षत्र र पाउ यही हुन्छ।",
    differs: "आधुनिक गणितबाट चन्द्रमा निकाल्ने एपमा राशि {r}, नक्षत्र {n}, पाउ {p} देखिन्छ।",
    sunDiffers: " त्यहाँ सूर्य {s} राशिमा पर्छ।",
    shiftLater: " त्यहाँ दशाका मिति करिब {m} पछि पर्छन्।", shiftEarlier: " त्यहाँ दशाका मिति करिब {m} अघि पर्छन्।", shiftNone: " दशाका मितिको फरक एक महिनाभित्र छ।",
    otherDasha: " त्यहाँ पहिलो दशा {d} हो।",
    months: (n: number) => `${n} महिना`,
    weekday: "जन्म {d}, सूर्योदयअघि। चिनामा दिन सूर्योदयबाट गनिन्छ, त्यसैले त्यहाँ {p} हुन्छ।",
  },
} satisfies Record<Locale, unknown>;

/** The result's HTML, or null when the birth is still to come. */
export function render(birth: Birth, range: RangeFile, lang: Locale): string | null {
  const k = kundali(birth);
  if (k.utc > Date.now()) return null;
  const t = text[lang];
  const w = words[lang];
  const num = (n: number | string) => digits(String(n), lang);
  const date = (utc: number) => {
    const ad = dayAt(utc);
    const bs = toBS(range, ad);
    if (!bs) return formatADDate(ad, lang);
    // A BS year not yet published says so (.arch/0001).
    return formatBSDate(range, bs, lang) + (isProvisional(range, bs.year) ? ` (${t.provisional})` : "");
  };
  // Cut, not rounded, so 29° 59′ 59″ never reads as the next sign's 30°.
  const degree = (lon: number) => {
    const minutes = Math.floor((lon % 30) * 60);
    return num(`${Math.floor(minutes / 60)}° ${String(minutes % 60).padStart(2, "0")}′`);
  };
  const name: Record<Fact, (v: number) => string> = {
    lagna: (v) => w.signs[v],
    rashi: (v) => w.signs[v],
    nakshatra: (v) => w.nakshatras[v],
    pada: (v) => num(v),
  };

  const close = k.close.map((c) => {
    const n = Math.abs(c.minutes);
    const when = c.minutes < 0 ? (n === 1 ? t.earlier1 : t.earlier) : n === 1 ? t.later1 : t.later;
    const is = `${t.fact[c.fact]} ${name[c.fact](c.value)}`;
    return `<p class="warn">${when.replace("{n}", num(n))}${is}${lang === "ne" ? " हुन्थ्यो।" : "."}</p>`;
  });

  const { moon, sun } = k.modern;
  const sameMoon = signOf(moon) === k.facts.rashi && nakshatraOf(moon) === k.facts.nakshatra && padaOf(moon) === k.facts.pada;
  let other = sameMoon ? t.same : t.differs.replace("{r}", w.signs[signOf(moon)]).replace("{n}", w.nakshatras[nakshatraOf(moon)]).replace("{p}", num(padaOf(moon)));
  if (signOf(sun) !== signOf(k.at.sun)) other += t.sunDiffers.replace("{s}", w.signs[signOf(sun)]);
  if (k.modern.dashas[0].lord !== k.dashas[0].lord) other += t.otherDasha.replace("{d}", w.grahas[k.modern.dashas[0].lord]);
  else {
    const months = Math.round((k.modern.dashas[0].to - k.dashas[0].to) / (30.44 * 86_400_000));
    other += months === 0 ? t.shiftNone : (months > 0 ? t.shiftLater : t.shiftEarlier).replace("{m}", num(t.months(Math.abs(months))));
  }

  const names = GRAHAS.map((g) => w.short[g]);
  const chart = (title: string, sign: (lon: number) => number) =>
    `<figure><figcaption>${title}</figcaption>${diamond(sign(k.lagna), GRAHAS.map((g) => sign(k.at[g])), names, (n) => num(n), title)}</figure>`;
  const row = (label: string, lon: number) =>
    `<tr><th scope="row">${label}</th><td>${w.signs[signOf(lon)]}</td><td class="deg">${degree(lon)}</td><td>${num(((signOf(lon) - k.facts.lagna + 12) % 12) + 1)}</td></tr>`;
  const weekday = weekdayOf(birth.ad);
  const day = k.beforeSunrise ? `<p>${t.weekday.replace("{d}", weekdayName(weekday, lang)).replace("{p}", weekdayName((weekday + 6) % 7, lang))}</p>` : "";

  return `
<p class="warn">${t.trial}</p>
<dl class="facts">
<div><dt>${t.lagna}</dt><dd>${w.signs[k.facts.lagna]}</dd></div>
<div><dt>${t.rashi}</dt><dd>${w.signs[k.facts.rashi]}</dd></div>
<div><dt>${t.nakshatra}</dt><dd>${w.nakshatras[k.facts.nakshatra]}, ${t.pada} ${num(k.facts.pada)}</dd></div>
</dl>
${close.join("")}${day}
<div class="charts">${chart(t.chart, signOf)}${chart(t.navamsa, navamsaOf)}</div>
<p class="note">${t.legend} ${t.navamsaNote}</p>
<h2>${t.positions}</h2>
<table><thead><tr><th scope="col">${t.graha}</th><th scope="col">${t.sign}</th><th scope="col">${t.degree}</th><th scope="col">${t.house}</th></tr></thead>
<tbody>${row(t.lagna, k.lagna)}${GRAHAS.map((g) => row(w.grahas[g], k.at[g])).join("")}</tbody></table>
<h2>${t.dasha}</h2>
<table><thead><tr><th scope="col">${t.graha}</th><th scope="col">${t.from}</th><th scope="col">${t.to}</th></tr></thead>
<tbody>${k.dashas.map((d, i) => `<tr><th scope="row">${w.grahas[d.lord]}</th><td>${i ? date(d.from) : t.birth}</td><td>${date(d.to)}</td></tr>`).join("")}</tbody></table>
<h2>${t.other}</h2>
<p>${other}</p>`;
}
