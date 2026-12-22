/**
 * The day, printed large: the BS numeral is the one bold element, as on the
 * web's hero. Red on a Saturday or a public holiday, and the reason is said
 * in words too, never by colour alone.
 */
import {
  formatADDate,
  holidayNote,
  numeral,
  weekdayName,
  weekdayOf,
  type DayView,
  type Locale,
} from "@patro/core";
import { StyleSheet, Text, View } from "react-native";
import { eventsFor, range } from "../data";
import { DISPLAY, usePalette } from "../theme";

interface Props {
  view: DayView;
  lang: Locale;
}

export function DayHero({ view, lang }: Props) {
  const p = usePalette();
  const weekday = weekdayOf(view.ad);
  const red = view.event.holiday === true || weekday === 6;
  const note = holidayNote(view.event, weekday, eventsFor(view.bs.year), lang);
  const month = (lang === "en" ? range.month_names.en : range.month_names.ne)[view.bs.month - 1];
  const label = `${month} ${numeral(view.bs.day, lang)}, ${numeral(view.bs.year, lang)}, ${weekdayName(weekday, lang)}`;

  return (
    <View style={styles.hero} accessible accessibilityRole="header" accessibilityLabel={[label, note, view.event.festival].filter(Boolean).join(". ")}>
      <Text style={[styles.numeral, { color: red ? p.sindoor : p.ink }]} allowFontScaling={false}>
        {numeral(view.bs.day, lang)}
      </Text>
      <View style={styles.details}>
        <Text style={[styles.month, { color: p.ink }]}>
          {month} {numeral(view.bs.year, lang)}
        </Text>
        <Text style={[styles.weekday, { color: p.muted }]}>{weekdayName(weekday, lang)}</Text>
        <View style={styles.facts}>
          {view.event.tithi ? <Text style={[styles.fact, { color: p.ink }]}>{view.event.tithi}</Text> : null}
          <Text style={[styles.fact, { color: p.ink }]}>{formatADDate(view.ad, lang)}</Text>
        </View>
        {note ? <Text style={[styles.note, { color: view.event.holiday ? p.sindoor : p.muted }]}>{note}</Text> : null}
        {view.event.festival ? <Text style={[styles.festival, { color: p.ink }]}>{view.event.festival}</Text> : null}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  hero: { flexDirection: "row", alignItems: "flex-end", gap: 16, paddingTop: 8 },
  numeral: { fontFamily: DISPLAY, fontSize: 150, lineHeight: 168, includeFontPadding: false },
  details: { flex: 1, paddingBottom: 18 },
  month: { fontSize: 22, fontWeight: "700" },
  weekday: { fontSize: 18, marginTop: 2 },
  facts: { flexDirection: "row", flexWrap: "wrap", columnGap: 16, rowGap: 2, marginTop: 12 },
  fact: { fontSize: 16 },
  note: { fontSize: 15, fontWeight: "700", marginTop: 10 },
  festival: { fontSize: 16, marginTop: 4, lineHeight: 24 },
});
