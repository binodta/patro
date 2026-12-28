/**
 * The day, printed large: the BS numeral is the one bold element, as on the
 * web's hero. Red on a Saturday or a public holiday, and the reason is said
 * in words too, never by colour alone. Under the AD date, the day in another
 * calendar if the reader chose one (OtherCalendars, .arch/0017), and the
 * day's sunrise and sunset for the reader's city (SunTimes, .arch/0026).
 */
import {
  isRedDay,
  formatADDate,
  holidayNote,
  numeral,
  weekdayName,
  weekdayOf,
  type DayView,
  type Locale,
} from "@patro/core";
import type React from "react";
import { StyleSheet, Text, View, useWindowDimensions, type TextProps } from "react-native";
import { eventsFor, range } from "../data";
import { DISPLAY, usePalette } from "../theme";
import { OtherCalendars } from "./OtherCalendars";
import { SunTimes } from "./SunTimes";

interface Props {
  view: DayView;
  lang: Locale;
}

export function DayHero({ view, lang }: Props) {
  const p = usePalette();
  const { fontScale } = useWindowDimensions();
  const weekday = weekdayOf(view.ad);
  const red = isRedDay(view.event, weekday);
  const note = holidayNote(view.event, weekday, eventsFor(view.bs.year), lang);
  const month = (lang === "en" ? range.month_names.en : range.month_names.ne)[view.bs.month - 1];
  const label = `${month} ${numeral(view.bs.day, lang)}, ${numeral(view.bs.year, lang)}, ${weekdayName(weekday, lang)}`;

  return (
    <View>
      <View style={styles.hero}>
        {/* Read as part of the header's label beside it. */}
        <Text
          style={[styles.numeral, { color: red ? p.sindoor : p.ink }]}
          allowFontScaling={false}
          numberOfLines={1}
          importantForAccessibility="no-hide-descendants"
          accessibilityElementsHidden
        >
          {numeral(view.bs.day, lang)}
        </Text>
        <View style={styles.details}>
          {/* One header for the date; the other-calendar button after it is
              its own element, so a screen reader can reach it. */}
          <View
            accessible
            accessibilityRole="header"
            accessibilityLabel={`${label}. ${view.event.tithi ?? ""}. ${formatADDate(view.ad, lang)}`}
          >
            <Line style={[styles.month, { color: p.ink }]}>
              {month} {numeral(view.bs.year, lang)}
            </Line>
            <Line style={[styles.weekday, { color: p.muted }]}>{weekdayName(weekday, lang)}</Line>
            <Line style={[styles.fact, styles.facts, { color: p.ink }]}>{view.event.tithi ?? " "}</Line>
            <Line style={[styles.fact, { color: p.ink }]}>{formatADDate(view.ad, lang)}</Line>
          </View>
          <OtherCalendars view={view} lang={lang} />
          <SunTimes view={view} lang={lang} />
        </View>
      </View>
      {/* The same height whatever the day holds, so the month below never
          moves when another day is picked: two lines for the holiday note and
          the festival together, whose text shrinks to fit rather than wrap
          further or be cut. */}
      <View style={{ height: DAY_TEXT * fontScale }}>
        {note || view.event.festival ? (
          <Text
            style={[styles.festival, { color: p.ink }]}
            numberOfLines={2}
            adjustsFontSizeToFit
            minimumFontScale={0.5}
          >
            {note ? (
              <Text style={[styles.note, { color: view.event.holiday ? p.sindoor : p.muted }]}>{note}</Text>
            ) : null}
            {note && view.event.festival ? "  ·  " : ""}
            {view.event.festival ?? ""}
          </Text>
        ) : null}
      </View>
    </View>
  );
}

/** One line that shrinks to fit the column rather than wrap onto a second. */
function Line({ style, children }: { style: TextProps["style"]; children: React.ReactNode }) {
  return (
    <Text style={style} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.6}>
      {children}
    </Text>
  );
}

// 1.3 em, not the measured 1.25: Android's layout wraps text that only just
// fits, and २७ at exactly its advance width broke onto two lines.
const NUMERAL_WIDTH = Math.ceil(150 * 1.3);

/** The note and festival's two lines, at font scale 1. */
const FESTIVAL_LINE = 24;
const DAY_TEXT = 2 * FESTIVAL_LINE;

const styles = StyleSheet.create({
  hero: {
    flexDirection: "row",
    alignItems: "flex-end",
    gap: 12,
    paddingTop: 8,
    marginBottom: 4,
  },
  // As wide as the widest day, so the column beside it starts at the same
  // place on the 5th as on the 27th: 1.25 em is २७ (and 24 in Latin digits)
  // in Eczar ExtraBold, measured from the font's advance widths.
  numeral: {
    fontFamily: DISPLAY,
    fontSize: 150,
    lineHeight: 168,
    includeFontPadding: false,
    width: NUMERAL_WIDTH,
    textAlign: "center",
  },
  details: { flex: 1, paddingBottom: 12 },
  month: { fontSize: 22, fontWeight: "700" },
  weekday: { fontSize: 18, marginTop: 2 },
  facts: { marginTop: 12 },
  fact: { fontSize: 16, lineHeight: 22 },
  note: { fontWeight: "700" },
  festival: { fontSize: 16, lineHeight: FESTIVAL_LINE },
});
