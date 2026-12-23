/**
 * BS ↔ AD, answering as the reader types. The checks are @patro/core's
 * convertBSInput and convertADInput, the same ones the web's converter uses.
 */
import {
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

type Answer = { text: string; bs: BSDate } | { error: string };

export function ConvertScreen({ lang, today, todayAD, onOpen }: Props) {
  const p = usePalette();
  const t = dictionary[lang];
  const names = lang === "en" ? range.month_names.en : range.month_names.ne;
  const [bsYear, setBsYear] = useState(numeral(today.year, lang));
  const [bsMonth, setBsMonth] = useState(today.month);
  const [bsDay, setBsDay] = useState(numeral(today.day, lang));
  const [adYear, setAdYear] = useState(todayAD.slice(0, 4));
  const [adMonth, setAdMonth] = useState(String(Number(todayAD.slice(5, 7))));
  const [adDay, setAdDay] = useState(String(Number(todayAD.slice(8, 10))));
  const outOfRange = t.outOfRange(numeral(range.first_year, lang), numeral(range.last_year, lang));

  const bsAnswer = ((): Answer => {
    const r = convertBSInput(range, bsYear, bsMonth, bsDay);
    if (r.ok) return { text: `${formatADDate(r.ad, lang)}, ${weekdayName(weekdayOf(r.ad), lang)}`, bs: r.bs };
    if (r.error === "day-too-large") return { error: t.dayTooLarge(names[bsMonth - 1], numeral(r.days, lang)) };
    return { error: r.error === "out-of-range" ? outOfRange : t.notANumber };
  })();

  const adAnswer = ((): Answer => {
    const [y, m, d] = [adYear, adMonth, adDay].map((v) => toASCIIDigits(v.trim()));
    if (![y, m, d].every((v) => /^\d+$/.test(v))) return { error: t.notANumber };
    const iso = `${y.padStart(4, "0")}-${m.padStart(2, "0")}-${d.padStart(2, "0")}`;
    // A day like 2026-02-30 does not exist: Date would roll it into March.
    if (new Date(`${iso}T00:00:00Z`).toISOString().slice(0, 10) !== iso) return { error: t.notANumber };
    const r = convertADInput(range, iso);
    if (!r.ok) return { error: outOfRange };
    return { text: `${formatBSDate(range, r.bs, lang)}, ${weekdayName(weekdayOf(iso), lang)}`, bs: r.bs };
  })();

  return (
    <ScrollView contentContainerStyle={styles.page} keyboardShouldPersistTaps="handled">
      <Text style={[styles.title, { color: p.ink }]} accessibilityRole="header">
        {t.convertTitle}
      </Text>

      <Text style={[styles.legend, { color: p.muted }]}>{t.bsToAd}</Text>
      <View style={styles.fields}>
        <Field label={t.year} value={bsYear} onChange={setBsYear} width={92} p={p} />
        <Field label={t.day} value={bsDay} onChange={setBsDay} width={64} p={p} />
      </View>
      <Text style={[styles.label, { color: p.muted }]}>{t.month}</Text>
      <View style={styles.months}>
        {names.map((name, i) => {
          const on = bsMonth === i + 1;
          return (
            <Pressable
              key={name}
              onPress={() => setBsMonth(i + 1)}
              style={[styles.month, { borderColor: on ? p.ink : p.rule, backgroundColor: on ? p.ink : "transparent" }]}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
            >
              <Text style={{ color: on ? p.paper : p.ink, fontSize: 15 }}>{name}</Text>
            </Pressable>
          );
        })}
      </View>
      <AnswerView answer={bsAnswer} p={p} openLabel={t.openDay} provisional={t.provisional} onOpen={onOpen} />

      <Text style={[styles.legend, styles.second, { color: p.muted }]}>{t.adToBs}</Text>
      <View style={styles.fields}>
        <Field label={t.year} value={adYear} onChange={setAdYear} width={92} p={p} />
        <Field label={t.month} value={adMonth} onChange={setAdMonth} width={64} p={p} />
        <Field label={t.day} value={adDay} onChange={setAdDay} width={64} p={p} />
      </View>
      <AnswerView answer={adAnswer} p={p} openLabel={t.openDay} provisional={t.provisional} onOpen={onOpen} />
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

function AnswerView(props: { answer: Answer; p: Palette; openLabel: string; provisional: string; onOpen: (date: BSDate) => void }) {
  const { answer, p, openLabel, provisional, onOpen } = props;
  return (
    <View style={styles.answer} accessibilityLiveRegion="polite">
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
  page: { paddingHorizontal: 20, paddingBottom: 40 },
  title: { fontSize: 28, fontWeight: "700", paddingTop: 8 },
  legend: { fontSize: 16, marginTop: 20 },
  second: { marginTop: 36 },
  fields: { flexDirection: "row", gap: 16, marginTop: 8 },
  label: { fontSize: 13, marginTop: 8 },
  input: { fontSize: 22, borderBottomWidth: 2, paddingVertical: 6, minHeight: 48 },
  months: { flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 6 },
  month: { borderWidth: 1, borderRadius: 999, paddingHorizontal: 14, minHeight: 40, justifyContent: "center" },
  answer: { minHeight: 64, marginTop: 16 },
  answerText: { fontSize: 20, fontWeight: "700" },
  link: { fontSize: 15, marginTop: 6, textDecorationLine: "underline" },
});
