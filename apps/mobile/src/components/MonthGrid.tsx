/**
 * A BS month as a printed patro board: seven columns, the BS day large with
 * the AD day small in the corner, Saturdays and holidays in red. Tapping a
 * day shows it in the hero above. Mirrors the web's MonthGrid.
 */
import {
  adMonthName,
  dictionary,
  eventFor,
  numeral,
  toAD,
  weekdayName,
  type BSDate,
  type Locale,
  type MonthInfo,
} from "@patro/core";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { eventsFor, range } from "../data";
import { usePalette } from "../theme";

interface Props {
  info: MonthInfo;
  lang: Locale;
  today: BSDate;
  selected: BSDate;
  onSelect: (date: BSDate) => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
}

const same = (a: BSDate, b: BSDate) => a.year === b.year && a.month === b.month && a.day === b.day;

export function MonthGrid({ info, lang, today, selected, onSelect, onPrev, onNext }: Props) {
  const p = usePalette();
  const t = dictionary[lang];
  const events = eventsFor(info.year);
  const name = `${lang === "en" ? info.nameEn : info.nameNe} ${numeral(info.year, lang)}`;
  const leading = info.firstWeekday;
  const trailing = (7 - ((leading + info.days) % 7)) % 7;

  const cells = Array.from({ length: info.days }, (_, i) => {
    const date = { year: info.year, month: info.month, day: i + 1 };
    const ad = toAD(range, date) as string;
    const weekday = (leading + i) % 7;
    const event = eventFor(events, date);
    const red = event.holiday === true || weekday === 6;
    const adDay = Number(ad.slice(8, 10));
    // Name the AD month where it turns over, so the corner numbers can be read.
    const adLabel = i === 0 || adDay === 1 ? `${adMonthName(Number(ad.slice(5, 7)), lang, true)} ${numeral(adDay, lang)}` : numeral(adDay, lang);
    const isToday = same(date, today);
    const isSelected = same(date, selected);
    return (
      <Pressable
        key={i}
        onPress={() => onSelect(date)}
        style={[
          styles.cell,
          { borderColor: p.rule },
          isSelected && { backgroundColor: p.rule },
          isToday && { borderColor: p.ink, borderWidth: 2 },
        ]}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        accessibilityLabel={`${numeral(date.day, lang)}, ${weekdayName(weekday, lang)}${red ? `, ${t.redDay}` : ""}${event.festival ? `, ${event.festival}` : ""}`}
      >
        <Text style={[styles.bs, { color: red ? p.sindoor : p.ink }]}>{numeral(date.day, lang)}</Text>
        <Text style={[styles.ad, { color: p.muted }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {adLabel}
        </Text>
        {event.festival ? <View style={[styles.dot, { backgroundColor: red ? p.sindoor : p.muted }]} /> : null}
      </Pressable>
    );
  });

  return (
    <View>
      <View style={styles.bar}>
        <Text style={[styles.title, { color: p.ink }]} accessibilityRole="header">
          {name}
        </Text>
        <View style={styles.nav}>
          <NavButton back hint={t.prevMonth} onPress={onPrev} color={p.ink} />
          <NavButton hint={t.nextMonth} onPress={onNext} color={p.ink} />
        </View>
      </View>
      {info.provisional ? <Text style={[styles.provisional, { color: p.muted }]}>{t.provisional}</Text> : null}
      <View style={[styles.grid, { borderColor: p.rule }]}>
        {[0, 1, 2, 3, 4, 5, 6].map((d) => (
          <Text key={`h${d}`} style={[styles.head, { color: d === 6 ? p.sindoor : p.muted, borderColor: p.rule }]} importantForAccessibility="no">
            {weekdayName(d, lang, true)}
          </Text>
        ))}
        {Array.from({ length: leading }, (_, i) => (
          <View key={`l${i}`} style={[styles.cell, { borderColor: p.rule }]} />
        ))}
        {cells}
        {Array.from({ length: trailing }, (_, i) => (
          <View key={`t${i}`} style={[styles.cell, { borderColor: p.rule }]} />
        ))}
      </View>
    </View>
  );
}

/**
 * A chevron drawn from two borders, not "←"/"→": Android draws arrow
 * characters from whichever font the phone has, at sizes and heights that
 * differ from one arrow to the other.
 */
function NavButton({ back = false, hint, onPress, color }: { back?: boolean; hint: string; onPress: (() => void) | null; color: string }) {
  return (
    <Pressable
      onPress={onPress ?? undefined}
      disabled={!onPress}
      hitSlop={8}
      style={[styles.navButton, !onPress && { opacity: 0.3 }]}
      accessibilityRole="button"
      accessibilityLabel={hint}
    >
      <View style={[styles.chevron, { borderColor: color, transform: [{ translateX: back ? 2 : -2 }, { rotate: back ? "-135deg" : "45deg" }] }]} />
    </Pressable>
  );
}

const CELL = `${100 / 7}%` as const;

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10 },
  title: { fontSize: 22, fontWeight: "700" },
  nav: { flexDirection: "row", gap: 4 },
  navButton: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  chevron: { width: 12, height: 12, borderTopWidth: 2.5, borderRightWidth: 2.5 },
  provisional: { fontSize: 13, marginBottom: 8 },
  grid: { flexDirection: "row", flexWrap: "wrap", borderTopWidth: StyleSheet.hairlineWidth, borderLeftWidth: StyleSheet.hairlineWidth },
  head: {
    width: CELL,
    paddingVertical: 6,
    paddingHorizontal: 4,
    fontSize: 12,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cell: {
    width: CELL,
    minHeight: 58,
    padding: 4,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bs: { fontSize: 19, fontWeight: "700" },
  ad: { fontSize: 10, marginTop: 1 },
  dot: { position: "absolute", right: 5, bottom: 5, width: 5, height: 5, borderRadius: 3 },
});
