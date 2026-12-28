/**
 * A BS month as a printed patro board: seven columns, the BS day large with
 * the AD day small in the corner, Saturdays and holidays in red. Tapping a
 * day shows it in the hero above. Mirrors the web's MonthGrid.
 *
 * It never changes size: every month has six week rows, and the "today"
 * button keeps its place in the bar whether it shows or not, so nothing on
 * the screen moves when the month or the day changes.
 *
 * The month changes with the arrows or a swipe across the weeks. The weeks
 * follow the finger, a short flick is enough, and where there is no month to
 * go to they drag stiffly and spring back. The old month leaves the way the
 * finger went and the new one comes in after it (only a fade with
 * reduce-motion on). A pressed day shows as selected at once, before the
 * finger lifts; choosing a day is not animated here, as it happens often.
 */
import {
  isRedDay,
  redWeekdays,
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
import { useRef } from "react";
import { Animated, PanResponder, Pressable, StyleSheet, Text, View, useWindowDimensions } from "react-native";
import { eventsFor, range } from "../data";
import { EASE_OUT, useReduceMotion } from "../motion";
import { usePalette } from "../theme";

interface Props {
  info: MonthInfo;
  lang: Locale;
  today: BSDate;
  selected: BSDate;
  onSelect: (date: BSDate) => void;
  onPrev: (() => void) | null;
  onNext: (() => void) | null;
  /** Back to today, or null when today is already the day and month shown. */
  onToday: (() => void) | null;
  /** AD days with the reader's own events (.arch/0024), marked under the numbers. */
  mine?: Set<string>;
}

const same = (a: BSDate, b: BSDate) => a.year === b.year && a.month === b.month && a.day === b.day;

/** Six rows hold any month: 32 days starting on a Saturday need all six. */
const ROWS = 6;
/** How far, in points, the new month travels in. */
const SHIFT = 36;
const OUT_MS = 110;
const IN_MS = 220;

export function MonthGrid({ info, lang, today, selected, onSelect, onPrev, onNext, onToday, mine }: Props) {
  const p = usePalette();
  const t = dictionary[lang];
  const reduce = useReduceMotion();
  const { width } = useWindowDimensions();
  const pager = usePager({ onPrev, onNext, reduce, width });
  const events = eventsFor(info.year);
  const name = `${lang === "en" ? info.nameEn : info.nameNe} ${numeral(info.year, lang)}`;
  const leading = info.firstWeekday;
  const trailing = ROWS * 7 - leading - info.days;
  const redHeads = redWeekdays(info, events);

  const cells = Array.from({ length: info.days }, (_, i) => {
    const date = { year: info.year, month: info.month, day: i + 1 };
    const ad = toAD(range, date) as string;
    const weekday = (leading + i) % 7;
    const event = eventFor(events, date);
    const red = isRedDay(event, weekday);
    const adDay = Number(ad.slice(8, 10));
    // Name the AD month where it turns over, so the corner numbers can be read.
    const adLabel = i === 0 || adDay === 1 ? `${adMonthName(Number(ad.slice(5, 7)), lang, true)} ${numeral(adDay, lang)}` : numeral(adDay, lang);
    const isToday = same(date, today);
    const isSelected = same(date, selected);
    return (
      <Pressable
        key={i}
        onPress={() => onSelect(date)}
        style={({ pressed }) => [styles.cell, { borderColor: p.rule }, (isSelected || pressed) && { backgroundColor: p.rule }]}
        accessibilityRole="button"
        accessibilityState={{ selected: isSelected }}
        accessibilityLabel={`${numeral(date.day, lang)}, ${weekdayName(weekday, lang)}${red ? `, ${t.redDay}` : ""}${event.festival ? `, ${event.festival}` : ""}${mine?.has(ad) ? (lang === "en" ? ", your event" : ", तपाईंको कार्यक्रम") : ""}`}
      >
        <Text style={[styles.bs, { color: red ? p.sindoor : p.ink }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {numeral(date.day, lang)}
        </Text>
        <Text style={[styles.ad, { color: p.muted }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
          {adLabel}
        </Text>
        {event.festival ? <View style={[styles.dot, { backgroundColor: red ? p.sindoor : p.muted }]} /> : null}
        {mine?.has(ad) ? <View style={[styles.mine, { backgroundColor: p.ink }]} /> : null}
        {/* Today's ring is drawn over the cell, as the web's inset shadow: a
            thicker border would push this cell's numbers out of line. */}
        {isToday ? <View pointerEvents="none" style={[styles.ring, { borderColor: p.ink }]} /> : null}
      </Pressable>
    );
  });

  // Explicit week rows of flex: 1 cells, not one wrapping row of 100/7 %
  // widths: on some phones Yoga's pixel rounding made seven such cells wider
  // than the row, and Saturday wrapped onto the next line.
  const blank = (key: string) => <View key={key} style={[styles.cell, { borderColor: p.rule }]} />;
  const board = [
    ...Array.from({ length: leading }, (_, i) => blank(`l${i}`)),
    ...cells,
    ...Array.from({ length: trailing }, (_, i) => blank(`t${i}`)),
  ];
  const weeks = Array.from({ length: ROWS }, (_, w) => board.slice(w * 7, w * 7 + 7));

  return (
    <View>
      <View style={styles.bar}>
        <Animated.Text style={[styles.title, { color: p.ink, opacity: pager.opacity }]} accessibilityRole="header" numberOfLines={1}>
          {name}
        </Animated.Text>
        <View style={styles.nav}>
          <Pressable
            onPress={onToday ?? undefined}
            disabled={!onToday}
            hitSlop={6}
            style={({ pressed }) => [styles.todayButton, { borderColor: p.ink, opacity: onToday ? (pressed ? 0.6 : 1) : 0 }]}
            importantForAccessibility={onToday ? "auto" : "no-hide-descendants"}
            accessibilityElementsHidden={!onToday}
            accessibilityRole="button"
            accessibilityLabel={t.backToToday}
          >
            <Text style={[styles.todayText, { color: p.ink }]} numberOfLines={1}>
              {t.today}
            </Text>
          </Pressable>
          <NavButton back hint={t.prevMonth} onPress={onPrev && (() => pager.go(-1))} color={p.ink} />
          <NavButton hint={t.nextMonth} onPress={onNext && (() => pager.go(1))} color={p.ink} />
        </View>
      </View>
      {info.provisional ? <Text style={[styles.provisional, { color: p.muted }]}>{t.provisional}</Text> : null}
      <View style={[styles.row, styles.headRow, { borderColor: p.rule }]}>
        {[0, 1, 2, 3, 4, 5, 6].map((d) => (
          <Text
            key={`h${d}`}
            style={[styles.head, { color: redHeads[d] ? p.sindoor : p.muted, borderColor: p.rule }]}
            numberOfLines={1}
            adjustsFontSizeToFit
            minimumFontScale={0.7}
            importantForAccessibility="no"
          >
            {weekdayName(d, lang, true)}
          </Text>
        ))}
      </View>
      {/* The weeks slide inside this window, so a leaving month is clipped at
          the board's edges rather than drawn over the page. */}
      <View style={styles.window} {...pager.handlers}>
        <Animated.View style={[styles.weeks, { borderColor: p.rule, opacity: pager.opacity, transform: [{ translateX: pager.x }] }]}>
          {weeks.map((week, w) => (
            <View key={`w${w}`} style={styles.row}>
              {week}
            </View>
          ))}
        </Animated.View>
      </View>
    </View>
  );
}

/**
 * The month's motion: the arrows' go(±1) and the swipe. The month changes
 * once the old one has left (OUT_MS), then the new one comes in (IN_MS).
 * While one is leaving, another arrow press is ignored: the month it would
 * step from has not been drawn yet.
 */
function usePager(props: { onPrev: (() => void) | null; onNext: (() => void) | null; reduce: boolean; width: number }) {
  const live = useRef(props);
  live.current = props;
  const x = useRef(new Animated.Value(0)).current;
  const opacity = useRef(new Animated.Value(1)).current;
  const leaving = useRef(false);

  const timing = (value: Animated.Value, toValue: number, duration: number) =>
    Animated.timing(value, { toValue, duration, easing: EASE_OUT, useNativeDriver: true });

  const settle = () => Animated.parallel([timing(x, 0, 200), timing(opacity, 1, 200)]).start();

  /** +1 for the next month, -1 for the previous; from is where a swipe left the weeks. */
  const go = (dir: 1 | -1, from = 0) => {
    const { onPrev, onNext, reduce } = live.current;
    const change = dir === 1 ? onNext : onPrev;
    if (!change) return settle();
    if (leaving.current) return;
    leaving.current = true;
    const shift = reduce ? 0 : SHIFT;
    x.stopAnimation();
    opacity.stopAnimation();
    Animated.parallel([timing(x, reduce ? from : from - dir * shift, OUT_MS), timing(opacity, 0, OUT_MS)]).start(() => {
      leaving.current = false;
      change();
      x.setValue(dir * shift);
      Animated.parallel([timing(x, 0, IN_MS), timing(opacity, 1, IN_MS)]).start();
    });
  };

  const handlers = useRef(
    PanResponder.create({
      // Only a sideways drag is a swipe: a tap still reaches the day, and an
      // up-and-down drag still scrolls the page.
      onMoveShouldSetPanResponderCapture: (_, g) => Math.abs(g.dx) > 12 && Math.abs(g.dx) > Math.abs(g.dy) * 1.5,
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        x.stopAnimation();
        opacity.stopAnimation();
      },
      onPanResponderMove: (_, g) => {
        const { onPrev, onNext, width } = live.current;
        const can = g.dx < 0 ? onNext : onPrev;
        // Where there is no month to go to, the weeks drag stiffly.
        const dx = can ? g.dx : g.dx * 0.25;
        x.setValue(dx);
        opacity.setValue(can ? 1 - Math.min(Math.abs(dx) / width, 0.6) : 1);
      },
      onPanResponderRelease: (_, g) => {
        const far = Math.abs(g.dx) > live.current.width * 0.25;
        const flick = Math.abs(g.vx) > 0.3 && Math.sign(g.vx) === Math.sign(g.dx);
        if (far || flick) go(g.dx < 0 ? 1 : -1, g.dx);
        else settle();
      },
      onPanResponderTerminate: settle,
    }),
  ).current.panHandlers;

  return { x, opacity, go, handlers };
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
      style={({ pressed }) => [styles.navButton, !onPress ? { opacity: 0.3 } : pressed && { opacity: 0.5 }]}
      accessibilityRole="button"
      accessibilityLabel={hint}
    >
      <View style={[styles.chevron, { borderColor: color, transform: [{ translateX: back ? 2 : -2 }, { rotate: back ? "-135deg" : "45deg" }] }]} />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  bar: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", marginBottom: 10, gap: 8 },
  title: { flexShrink: 1, fontSize: 22, fontWeight: "700" },
  nav: { flexDirection: "row", alignItems: "center", gap: 4 },
  todayButton: { minHeight: 32, paddingHorizontal: 12, justifyContent: "center", borderRadius: 16, borderWidth: 1.5, marginRight: 4 },
  todayText: { fontSize: 14, fontWeight: "600" },
  navButton: { minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center" },
  chevron: { width: 12, height: 12, borderTopWidth: 2.5, borderRightWidth: 2.5 },
  provisional: { fontSize: 13, marginBottom: 8 },
  row: { flexDirection: "row" },
  headRow: { borderTopWidth: StyleSheet.hairlineWidth, borderLeftWidth: StyleSheet.hairlineWidth },
  window: { overflow: "hidden" },
  weeks: { borderLeftWidth: StyleSheet.hairlineWidth },
  head: {
    flex: 1,
    flexBasis: 0,
    paddingVertical: 6,
    paddingHorizontal: 4,
    fontSize: 12,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  cell: {
    flex: 1,
    flexBasis: 0,
    minHeight: 58,
    padding: 4,
    borderRightWidth: StyleSheet.hairlineWidth,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  bs: { fontSize: 19, fontWeight: "700" },
  ad: { fontSize: 10, marginTop: 1 },
  ring: { position: "absolute", top: 0, left: 0, right: 0, bottom: 0, borderWidth: 2 },
  dot: { position: "absolute", right: 5, bottom: 5, width: 5, height: 5, borderRadius: 3 },
  mine: { position: "absolute", left: 4, bottom: 4, width: 12, height: 3, borderRadius: 2 },
});
