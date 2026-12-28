/**
 * BS ↔ AD, answering as the reader types. One direction at a time, chosen at
 * the top; both ask year, month and day in that order, the month by name, and
 * the answer is a card that names its calendar. The checks are @patro/core's
 * convertBSInput and convertADInput, the same ones the web's converter uses.
 */
import {
  adMonthName,
  convertADInput,
  convertBSInput,
  dictionary,
  formatADDate,
  formatBSDate,
  isProvisional,
  numeral,
  toASCIIDigits,
  weekdayName,
  weekdayOf,
  type BSDate,
  type Locale,
} from "@patro/core";
import { useState } from "react";
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { range } from "../data";
import { usePalette, type Palette } from "../theme";

interface Props {
  lang: Locale;
  today: BSDate;
  todayAD: string;
  onOpen: (date: BSDate) => void;
}

type Mode = "bs" | "ad";
type Answer = { text: string; bs: BSDate } | { error: string };

const copy = {
  ne: { bsDate: "बि.सं. मिति", adDate: "ई.सं. मिति", reset: "आजको मिति राख्नुहोस्" },
  en: { bsDate: "BS date", adDate: "AD date", reset: "Back to today" },
} satisfies Record<Locale, unknown>;

export function ConvertScreen({ lang, today, todayAD, onOpen }: Props) {
  const p = usePalette();
  const t = dictionary[lang];
  const c = copy[lang];
  const bsNames = lang === "en" ? range.month_names.en : range.month_names.ne;
  const adNames = Array.from({ length: 12 }, (_, i) => adMonthName(i + 1, lang));
  const [mode, setMode] = useState<Mode>("bs");
  const [bsYear, setBsYear] = useState(numeral(today.year, lang));
  const [bsMonth, setBsMonth] = useState(today.month);
  const [bsDay, setBsDay] = useState(numeral(today.day, lang));
  const [adYear, setAdYear] = useState(numeral(Number(todayAD.slice(0, 4)), lang));
  const [adMonth, setAdMonth] = useState(Number(todayAD.slice(5, 7)));
  const [adDay, setAdDay] = useState(numeral(Number(todayAD.slice(8, 10)), lang));
  const outOfRange = t.outOfRange(numeral(range.first_year, lang), numeral(range.last_year, lang));

  const reset = () => {
    setBsYear(numeral(today.year, lang));
    setBsMonth(today.month);
    setBsDay(numeral(today.day, lang));
    setAdYear(numeral(Number(todayAD.slice(0, 4)), lang));
    setAdMonth(Number(todayAD.slice(5, 7)));
    setAdDay(numeral(Number(todayAD.slice(8, 10)), lang));
  };

  const bsAnswer = ((): Answer => {
    const r = convertBSInput(range, bsYear, bsMonth, bsDay);
    if (r.ok) return { text: `${formatADDate(r.ad, lang)}, ${weekdayName(weekdayOf(r.ad), lang)}`, bs: r.bs };
    if (r.error === "day-too-large") return { error: t.dayTooLarge(bsNames[bsMonth - 1], numeral(r.days, lang)) };
    return { error: r.error === "out-of-range" ? outOfRange : t.notANumber };
  })();

  const adAnswer = ((): Answer => {
    const [y, d] = [adYear, adDay].map((v) => toASCIIDigits(v.trim()));
    if (![y, d].every((v) => /^\d+$/.test(v))) return { error: t.notANumber };
    const iso = `${y.padStart(4, "0")}-${String(adMonth).padStart(2, "0")}-${d.padStart(2, "0")}`;
    // A day like 2026-02-30 does not exist: Date would roll it into March.
    if (new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) !== iso) {
      const days = new Date(Date.UTC(Number(y), adMonth, 0)).getUTCDate();
      return Number(d) > days ? { error: t.dayTooLarge(adNames[adMonth - 1], numeral(days, lang)) } : { error: t.notANumber };
    }
    const r = convertADInput(range, iso);
    if (!r.ok) return { error: outOfRange };
    return { text: `${formatBSDate(range, r.bs, lang)}, ${weekdayName(weekdayOf(iso), lang)}`, bs: r.bs };
  })();

  const bs = mode === "bs";
  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text style={[styles.title, { color: p.ink }]} accessibilityRole="header">
        {t.convertTitle}
      </Text>

      <View style={[styles.modes, { borderColor: p.ink }]} accessibilityRole="tablist">
        {(["bs", "ad"] as const).map((m) => {
          const on = mode === m;
          return (
            <Pressable
              key={m}
              onPress={() => setMode(m)}
              style={[styles.mode, on && { backgroundColor: p.ink }]}
              accessibilityRole="tab"
              accessibilityState={{ selected: on }}
            >
              <Text style={[styles.modeText, { color: on ? p.paper : p.ink }]} numberOfLines={1}>
                {m === "bs" ? t.bsToAd : t.adToBs}
              </Text>
            </Pressable>
          );
        })}
      </View>

      <Text style={[styles.legend, { color: p.muted }]}>{bs ? c.bsDate : c.adDate}</Text>
      <Field label={t.year} value={bs ? bsYear : adYear} onChange={bs ? setBsYear : setAdYear} width={110} p={p} />
      <Text style={[styles.label, { color: p.muted }]}>{t.month}</Text>
      <View style={styles.months} accessibilityRole="radiogroup">
        {(bs ? bsNames : adNames).map((name, i) => {
          const on = (bs ? bsMonth : adMonth) === i + 1;
          return (
            <Pressable
              key={name}
              onPress={() => (bs ? setBsMonth : setAdMonth)(i + 1)}
              style={[styles.month, { borderColor: on ? p.ink : p.rule, backgroundColor: on ? p.ink : "transparent" }]}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
            >
              <Text style={{ color: on ? p.paper : p.ink, fontSize: 15 }}>{name}</Text>
            </Pressable>
          );
        })}
      </View>
      <Field label={t.day} value={bs ? bsDay : adDay} onChange={bs ? setBsDay : setAdDay} width={80} p={p} />

      <AnswerView
        label={bs ? c.adDate : c.bsDate}
        answer={bs ? bsAnswer : adAnswer}
        p={p}
        openLabel={t.openDay}
        provisional={t.provisional}
        onOpen={onOpen}
      />
      <Pressable onPress={reset} hitSlop={8} accessibilityRole="button" style={styles.reset}>
        <Text style={[styles.link, { color: p.muted }]}>{c.reset}</Text>
      </Pressable>
    </ScrollView>
  );
}

function Field(props: { label: string; value: string; onChange: (v: string) => void; width: number; p: Palette }) {
  const { label, value, onChange, width, p } = props;
  return (
    <View style={{ width }}>
      <Text style={[styles.label, { color: p.muted }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        inputMode="numeric"
        accessibilityLabel={label}
        style={[styles.input, { color: p.ink, borderColor: p.ink }]}
      />
    </View>
  );
}

function AnswerView(props: { label: string; answer: Answer; p: Palette; openLabel: string; provisional: string; onOpen: (date: BSDate) => void }) {
  const { label, answer, p, openLabel, provisional, onOpen } = props;
  return (
    <View style={[styles.answer, { borderColor: p.rule }]} accessibilityLiveRegion="polite">
      <Text style={[styles.answerLabel, { color: p.muted }]}>{label}</Text>
      {"error" in answer ? (
        <Text style={[styles.answerText, { color: p.sindoor, fontWeight: "400" }]}>{answer.error}</Text>
      ) : (
        <>
          <Text style={[styles.answerText, { color: p.ink }]}>{answer.text}</Text>
          {isProvisional(range, answer.bs.year) ? <Text style={[styles.label, { color: p.muted }]}>{provisional}</Text> : null}
          <Pressable onPress={() => onOpen(answer.bs)} hitSlop={8} accessibilityRole="button">
            <Text style={[styles.link, { color: p.ink }]}>{openLabel}</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingBottom: 40, width: "100%", maxWidth: 640, alignSelf: "center" },
  title: { fontSize: 28, fontWeight: "700", paddingTop: 8 },
  modes: { flexDirection: "row", borderWidth: 1.5, borderRadius: 999, marginTop: 16, overflow: "hidden" },
  mode: { flex: 1, minHeight: 44, alignItems: "center", justifyContent: "center", paddingHorizontal: 8 },
  modeText: { fontSize: 15, fontWeight: "600" },
  legend: { fontSize: 16, fontWeight: "600", marginTop: 20 },
  label: { fontSize: 13, marginTop: 8 },
  input: { fontSize: 22, borderBottomWidth: 2, paddingVertical: 6, minHeight: 48 },
  months: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  month: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, minHeight: 40, justifyContent: "center" },
  answer: { minHeight: 96, marginTop: 24, padding: 16, borderWidth: 1, borderRadius: 12 },
  answerLabel: { fontSize: 13, marginBottom: 4 },
  reset: { alignSelf: "flex-start", marginTop: 12 },
  answerText: { fontSize: 20, fontWeight: "700" },
  link: { fontSize: 15, marginTop: 6, textDecorationLine: "underline" },
});
