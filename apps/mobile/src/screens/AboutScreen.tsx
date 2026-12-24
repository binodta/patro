/**
 * About पात्रो: what the app is, where its days come from, the privacy
 * policy and the website, and the app's version (from app.json, through
 * scripts/bundle-data.mjs) with the calendar data in use.
 */
import { dictionary, type Locale } from "@patro/core";
import { Linking, Pressable, ScrollView, StyleSheet, Text, View } from "react-native";
import { dataVersion } from "../data";
import { appVersion, versionCode } from "../generated/app";
import { usePalette } from "../theme";

interface Props {
  lang: Locale;
}

const copy = {
  ne: {
    title: "पात्रोको बारेमा",
    intro:
      "पात्रो छिटो र विज्ञापनरहित नेपाली क्यालेन्डर हो: आजको मिति, तिथि, चाडपर्व, सार्वजनिक बिदा र मिति परिवर्तक, होम स्क्रिनको विजेटसहित। यो इन्टरनेटबिना पनि चल्छ।",
    points: [
      "विज्ञापन, खाता र ट्र्याकिङ छैन।",
      "तिथि र चाडपर्व नेपाल पञ्चाङ्ग निर्णायक समितिले प्रकाशित गरेअनुसार, नबदली राखिएका छन्।",
      "सार्वजनिक बिदा नेपाल सरकारको सूचीअनुसार छन्।",
      "आज भनेको सधैँ नेपालको आज हो, विदेशमा पनि।",
    ],
    more: "थप",
    privacy: "गोपनीयता नीति",
    website: "वेबसाइट: 400bc.com",
    version: "एप संस्करण",
    data: "पात्रोको डेटा",
  },
  en: {
    title: "About Patro",
    intro:
      "Patro is a fast, ad-free Nepali calendar: today's date, tithi, festivals, public holidays and a date converter, with a home-screen widget. It works without the internet.",
    points: [
      "No ads, no account and no tracking.",
      "Tithi and festivals are as the Nepal Panchanga Nirnayak Samiti publishes them, unchanged.",
      "Public holidays follow the Government of Nepal's list.",
      "Today is always Nepal's today, abroad too.",
    ],
    more: "More",
    privacy: "Privacy policy",
    website: "Website: 400bc.com",
    version: "App version",
    data: "Calendar data",
  },
} satisfies Record<Locale, unknown>;

export function AboutScreen({ lang }: Props) {
  const p = usePalette();
  const c = copy[lang];
  const links = [
    { label: c.privacy, url: lang === "en" ? "https://400bc.com/privacy/en" : "https://400bc.com/privacy" },
    { label: c.website, url: lang === "en" ? "https://400bc.com/calendar/en" : "https://400bc.com/calendar" },
  ];
  const build = versionCode === null ? appVersion : `${appVersion} (${versionCode})`;

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <Text style={[styles.title, { color: p.ink }]} accessibilityRole="header">
        {c.title}
      </Text>
      <Text style={[styles.body, { color: p.ink }]}>{c.intro}</Text>
      <View style={styles.points}>
        {c.points.map((point) => (
          <View key={point} style={styles.point}>
            <View style={[styles.dot, { backgroundColor: p.sindoor }]} />
            <Text style={[styles.body, styles.pointText, { color: p.ink }]}>{point}</Text>
          </View>
        ))}
      </View>
      <Text style={[styles.body, { color: p.muted }]}>{dictionary[lang].credit}</Text>

      <Text style={[styles.heading, { color: p.ink }]} accessibilityRole="header">
        {c.more}
      </Text>
      {links.map(({ label, url }) => (
        <Pressable
          key={url}
          onPress={() => Linking.openURL(url)}
          style={[styles.link, { borderColor: p.rule }]}
          accessibilityRole="link"
          accessibilityHint={url}
        >
          <Text style={[styles.linkText, { color: p.ink }]}>{label}</Text>
          <Text style={[styles.arrow, { color: p.muted }]} aria-hidden>
            ›
          </Text>
        </Pressable>
      ))}

      <View style={[styles.facts, { borderColor: p.rule }]}>
        <Text style={[styles.fact, { color: p.muted }]}>
          {c.version}: <Text style={{ color: p.ink }}>{build}</Text>
        </Text>
        <Text style={[styles.fact, { color: p.muted }]}>
          {c.data}: <Text style={{ color: p.ink }}>{dataVersion.slice(0, 7)}</Text>
        </Text>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32 },
  title: { fontSize: 28, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 24, marginTop: 6 },
  points: { marginTop: 12, marginBottom: 8, gap: 4 },
  point: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 15 },
  pointText: { flex: 1 },
  heading: { fontSize: 20, fontWeight: "700", marginTop: 28, marginBottom: 4 },
  link: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  linkText: { fontSize: 17, textDecorationLine: "underline" },
  arrow: { fontSize: 22 },
  facts: { marginTop: 28, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 4 },
  fact: { fontSize: 15 },
});
