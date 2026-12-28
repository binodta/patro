/**
 * The app opens on today, as the web does: the day large, its month below,
 * the month's festivals and holidays under the grid, and the next festivals. Tapping a day, or a festival, shows that day in the
 * hero; "back to today" returns.
 */
import { dictionary, eventsByDay, monthInfo, upcomingFestivals, type BSDate, type Locale, type MonthInfo } from "@patro/core";
import { useMemo, useRef } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View, type ScrollViewInstance } from "react-native";
import { HeroShuttle } from "../components/HeroShuttle";
import { FestivalRow } from "../components/FestivalRow";
import { MonthFestivals } from "../components/MonthFestivals";
import { MonthGrid } from "../components/MonthGrid";
import { MyEvents } from "../components/MyEvents";
import { useMyEvents } from "../events";
import { eventsFor, range } from "../data";
import { dayView } from "../view";
import { usePalette } from "../theme";

interface Props {
  lang: Locale;
  todayAD: string;
  today: BSDate;
  selected: BSDate;
  /** The month the grid shows: { year, month }. */
  shown: { year: number; month: number };
  onSelect: (date: BSDate) => void;
  onShow: (month: { year: number; month: number }) => void;
}

export function TodayScreen({ lang, todayAD, today, selected, shown, onSelect, onShow }: Props) {
  const p = usePalette();
  const t = dictionary[lang];
  const view = dayView(selected);
  const info = monthInfo(range, shown.year, shown.month) as MonthInfo;
  const upcoming = useMemo(() => upcomingFestivals(range, eventsFor, todayAD, 8), [todayAD]);
  const neighbour = (delta: number) => {
    const index = shown.year * 12 + (shown.month - 1) + delta;
    const next = { year: Math.floor(index / 12), month: (index % 12) + 1 };
    return monthInfo(range, next.year, next.month) ? () => onShow(next) : null;
  };
  const isToday = selected.year === today.year && selected.month === today.month && selected.day === today.day;
  const showsToday = isToday && shown.year === today.year && shown.month === today.month;
  const page = useRef<ScrollViewInstance>(null);
  const mineAll = useMyEvents();
  // The AD days of the shown month that have the reader's own events.
  const mine = useMemo(() => {
    const last = new Date(Date.parse(info.startAD) + (info.days - 1) * 86_400_000).toISOString().slice(0, 10);
    return new Set(eventsByDay(mineAll, info.startAD, last).keys());
  }, [mineAll, info.startAD, info.days]);

  return (
    <ScrollView ref={page} contentContainerStyle={styles.page}>
      {view ? <HeroShuttle view={view} lang={lang} /> : null}
      <MonthGrid
        info={info}
        lang={lang}
        today={today}
        selected={selected}
        onSelect={onSelect}
        onPrev={neighbour(-1)}
        onNext={neighbour(1)}
        onToday={showsToday ? null : () => onSelect(today)}
        mine={mine}
      />
      <MonthFestivals
        info={info}
        lang={lang}
        selected={selected}
        onPress={(date) => {
          // The day shows in the hero, so the page goes up to it.
          onSelect(date);
          page.current?.scrollTo({ y: 0, animated: true });
        }}
      />
      <MyEvents
        info={info}
        lang={lang}
        today={today}
        selected={selected}
        onPress={(date) => {
          onSelect(date);
          page.current?.scrollTo({ y: 0, animated: true });
        }}
      />
      {upcoming.length > 0 ? (
        <View style={styles.upcoming}>
          <Text style={[styles.heading, { color: p.ink }]} accessibilityRole="header">
            {t.upcoming}
          </Text>
          {upcoming.map((item) => (
            <FestivalRow
              key={item.ad}
              item={item}
              lang={lang}
              onPress={() => {
                // The day shows in the hero, so the page goes up to it.
                onSelect(item.bs);
                page.current?.scrollTo({ y: 0, animated: true });
              }}
            />
          ))}
        </View>
      ) : null}
      {/* Google Play requires the policy to be linked inside the app too. */}
      <Pressable
        onPress={() => Linking.openURL(`https://400bc.com/privacy${lang === "en" ? "/en" : ""}`)}
        style={styles.privacy}
        accessibilityRole="link"
      >
        <Text style={[styles.link, { color: p.muted }]}>{t.navPrivacy}</Text>
      </Pressable>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingBottom: 32, width: "100%", maxWidth: 640, alignSelf: "center" },
  link: { fontSize: 15, textDecorationLine: "underline" },
  upcoming: { marginTop: 32 },
  privacy: { alignSelf: "flex-start", minHeight: 48, justifyContent: "center", marginTop: 24 },
  heading: { fontSize: 22, fontWeight: "700", marginBottom: 8 },
});
