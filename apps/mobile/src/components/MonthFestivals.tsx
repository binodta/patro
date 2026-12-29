/**
 * The month's festivals and holidays, listed under its grid, so the reader
 * sees them all at once instead of tapping each dotted day or opening the
 * Festivals tab. Each row is the day (BS numeral and weekday), the festival as
 * the source printed it, and what kind of day off it is, if any. A public
 * holiday is red, as on the grid, and says so in words too. Tapping a row
 * shows the day in the hero. Mirrors the web's MonthFestivals.astro.
 */
import {
  dictionary,
  formatADDate,
  holidayNote,
  monthFestivals,
  numeral,
  weekdayName,
  type BSDate,
  type Locale,
  type MonthInfo,
} from "@patro/core";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { eventsComing, eventsFor, range } from "../data";
import { usePalette } from "../theme";

interface Props {
  info: MonthInfo;
  lang: Locale;
  selected: BSDate;
  onPress: (date: BSDate) => void;
}

export function MonthFestivals({ info, lang, selected, onPress }: Props) {
  const p = usePalette();
  const t = dictionary[lang];
  const events = eventsFor(info.year);
  const items = monthFestivals(range, eventsFor, info.year, info.month);
  const name = lang === "en" ? info.nameEn : info.nameNe;

  return (
    <View style={styles.section}>
      <Text style={[styles.heading, { color: p.ink }]} accessibilityRole="header">
        {t.monthFestivals(name)}
      </Text>
      {!events ? <Text style={[styles.empty, { color: p.muted }]}>{t.noEvents(numeral(info.year, lang), eventsComing(info.year))}</Text> : null}
      {items.map((item) => {
        const note = holidayNote(item.event, item.weekday, events, lang);
        const holiday = note === t.holiday;
        const color = holiday ? p.sindoor : p.ink;
        const isSelected = item.bs.month === selected.month && item.bs.day === selected.day && item.bs.year === selected.year;
        return (
          <Pressable
            key={item.ad}
            onPress={() => onPress(item.bs)}
            style={({ pressed }) => [styles.row, { borderColor: p.rule }, (isSelected || pressed) && { backgroundColor: p.rule }]}
            accessibilityRole="button"
            accessibilityState={{ selected: isSelected }}
            accessibilityLabel={`${numeral(item.bs.day, lang)} ${name}, ${weekdayName(item.weekday, lang)}. ${item.event.festival}${note ? `. ${note}` : ""}`}
          >
            <View style={styles.when}>
              <Text style={[styles.day, { color }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
                {numeral(item.bs.day, lang)}
              </Text>
              <Text style={[styles.weekday, { color: p.muted }]} numberOfLines={1}>
                {weekdayName(item.weekday, lang, true)}
              </Text>
            </View>
            <View style={styles.what}>
              <Text style={[styles.name, { color }]}>{item.event.festival}</Text>
              <Text style={[styles.detail, { color: p.muted }]}>
                {note ? <Text style={holiday ? { color: p.sindoor, fontWeight: "700" } : undefined}>{`${note}  ·  `}</Text> : null}
                {formatADDate(item.ad, lang)}
              </Text>
            </View>
          </Pressable>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 28 },
  heading: { fontSize: 20, fontWeight: "700", marginBottom: 8 },
  empty: { fontSize: 15, lineHeight: 22 },
  row: { flexDirection: "row", gap: 12, paddingVertical: 10, paddingHorizontal: 4, borderTopWidth: StyleSheet.hairlineWidth },
  when: { width: 52, alignItems: "flex-start" },
  day: { fontSize: 22, fontWeight: "700", lineHeight: 26 },
  weekday: { fontSize: 13 },
  what: { flex: 1, justifyContent: "center" },
  name: { fontSize: 16, lineHeight: 23 },
  detail: { fontSize: 13, lineHeight: 19, marginTop: 2 },
});
