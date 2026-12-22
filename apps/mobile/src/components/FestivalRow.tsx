/** One upcoming festival: the countdown, its name, and its date. Red when it is a holiday. */
import { dictionary, formatBSDate, numeral, type Locale, type UpcomingFestival } from "@patro/core";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { range } from "../data";
import { usePalette } from "../theme";

interface Props {
  item: UpcomingFestival;
  lang: Locale;
  onPress: () => void;
}

export function FestivalRow({ item, lang, onPress }: Props) {
  const p = usePalette();
  const t = dictionary[lang];
  const when = item.inDays === 0 ? t.today : item.inDays === 1 ? t.tomorrow : t.inDays(numeral(item.inDays, lang));
  const color = item.event.holiday ? p.sindoor : p.ink;
  const scope = item.event.holiday_scope ? t.holidayScope[item.event.holiday_scope] : null;
  return (
    <Pressable onPress={onPress} style={[styles.row, { borderColor: p.rule }]} accessibilityRole="button">
      <Text style={[styles.when, { color }]}>{when}</Text>
      <View style={styles.what}>
        <Text style={[styles.name, { color }]}>{item.event.festival}</Text>
        <Text style={[styles.date, { color: p.muted }]}>{formatBSDate(range, item.bs, lang)}</Text>
        {scope ? <Text style={[styles.date, { color: p.muted }]}>{scope}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: "row", gap: 12, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth },
  when: { width: 92, fontSize: 15, fontWeight: "700" },
  what: { flex: 1 },
  name: { fontSize: 16, lineHeight: 23 },
  date: { fontSize: 13, marginTop: 2 },
});
