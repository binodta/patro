/** Every festival from today to the end of the bundled data, by BS month, like the web's /festivals. */
import { dictionary, numeral, upcomingFestivals, type BSDate, type Locale, type UpcomingFestival } from "@patro/core";
import { useMemo } from "react";
import { SectionList, StyleSheet, Text, View } from "react-native";
import { FestivalRow } from "../components/FestivalRow";
import { eventsFor, range } from "../data";
import { usePalette } from "../theme";

interface Props {
  lang: Locale;
  todayAD: string;
  onOpen: (date: BSDate) => void;
}

export function FestivalsScreen({ lang, todayAD, onOpen }: Props) {
  const p = usePalette();
  const t = dictionary[lang];
  const sections = useMemo(() => {
    const out: { title: string; data: UpcomingFestival[] }[] = [];
    const names = lang === "en" ? range.month_names.en : range.month_names.ne;
    for (const item of upcomingFestivals(range, eventsFor, todayAD, Infinity)) {
      const title = `${names[item.bs.month - 1]} ${numeral(item.bs.year, lang)}`;
      if (out.at(-1)?.title === title) out.at(-1)!.data.push(item);
      else out.push({ title, data: [item] });
    }
    return out;
  }, [lang, todayAD]);
  const lastYear = sections.at(-1)?.data.at(-1)?.bs.year;

  return (
    <SectionList
      sections={sections}
      keyExtractor={(item) => item.ad}
      contentContainerStyle={styles.page}
      stickySectionHeadersEnabled={false}
      ListHeaderComponent={
        <View style={styles.intro}>
          <Text style={[styles.title, { color: p.ink }]} accessibilityRole="header">
            {t.festivalsTitle}
          </Text>
          <Text style={[styles.body, { color: p.ink }]}>{t.festivalsIntro}</Text>
        </View>
      }
      renderSectionHeader={({ section }) => (
        <Text style={[styles.month, { color: p.ink }]} accessibilityRole="header">
          {section.title}
        </Text>
      )}
      renderItem={({ item }) => <FestivalRow item={item} lang={lang} onPress={() => onOpen(item.bs)} />}
      ListFooterComponent={
        lastYear ? <Text style={[styles.body, styles.end, { color: p.muted }]}>{t.festivalsEnd(numeral(lastYear, lang))}</Text> : undefined
      }
    />
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingBottom: 32, width: "100%", maxWidth: 640, alignSelf: "center" },
  intro: { paddingTop: 8 },
  title: { fontSize: 28, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 24, marginTop: 6 },
  month: { fontSize: 20, fontWeight: "700", marginTop: 28, marginBottom: 6 },
  end: { marginTop: 28 },
});
