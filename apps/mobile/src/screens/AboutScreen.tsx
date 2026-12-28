/**
 * About पात्रो: the mascot, what the app is, where its days come from, the
 * notification-bar switch (Android), 400bc.com and a
 * few of its free tools, our sister app KharchaPana, the privacy policy, and the app's version (from
 * app.json, through scripts/bundle-data.mjs) with the calendar data in use.
 */
import { dictionary, type Locale } from "@patro/core";
import { useEffect, useRef, useState } from "react";
import { Linking, Pressable, ScrollView, StyleSheet, Switch, Text, View, type GestureResponderEvent } from "react-native";
import { Yeti, type YetiHandle } from "../components/Yeti";
import { dataVersion } from "../data";
import { notificationAvailable, notificationOn, setNotification } from "../notification";
import { appVersion, tools, versionCode } from "../generated/app";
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
    site: "400bc.com मा थप निःशुल्क औजार",
    siteIntro: "पात्रो 400bc.com को हिस्सा हो: नेपालका लागि दैनिक औजार, विज्ञापन र दर्ताबिना।",
    allTools: "सबै औजार हेर्नुहोस्",
    sister: "खर्चपाना",
    sisterNote: "नेपालका लागि निःशुल्क खर्च र बजेटको हिसाब: खर्च लेख्नुहोस्, बिल बाँड्नुहोस्, बजेट बनाउनुहोस्।",
    sisterOpen: "kharchapana.com खोल्नुहोस्",
    notification: "सूचना पट्टीमा आजको मिति",
    notificationNote: "फोनको माथिल्लो पट्टीमा आजको गते, र तल तान्दा मिति, अङ्ग्रेजी मिति र तिथि। आवाज आउँदैन।",
    notificationDenied: "सूचनाको अनुमति छैन। फोनको सेटिङमा पात्रोलाई सूचना दिन दिनुहोस्।",
    openSettings: "सेटिङ खोल्नुहोस्",
    more: "थप",
    privacy: "गोपनीयता नीति",
    website: "पात्रो वेबसाइटमा",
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
    site: "More free tools on 400bc.com",
    siteIntro: "Patro is part of 400bc.com: everyday tools for Nepal, with no ads or sign-up.",
    allTools: "See all tools",
    sister: "KharchaPana",
    sisterNote: "The free expense tracker for Nepal: track your spending, split bills and set budgets.",
    sisterOpen: "Open kharchapana.com",
    notification: "Today's date in the notification bar",
    notificationNote: "Today's BS day in your phone's status bar; pull down for the date, the AD date and the tithi. It makes no sound.",
    notificationDenied: "Notifications are not allowed. Allow Patro to send notifications in your phone's settings.",
    openSettings: "Open settings",
    more: "More",
    privacy: "Privacy policy",
    website: "Patro on the web",
    version: "App version",
    data: "Calendar data",
  },
} satisfies Record<Locale, unknown>;

/**
 * The tools shown here, most asked for first: the photo and PDF tools lead,
 * as the ones most used in Nepal for online forms. Every one is in
 * apps/tools' list.
 */
const FEATURED = ["compress", "pdf", "photo", "pdf-form", "gold", "forex", "fuel", "preeti", "unicode", "land", "tax", "loksewa", "license", "kundali"];
const featured = FEATURED.map((slug) => {
  const tool = tools.find((t) => t.slug === slug);
  if (!tool) throw new Error(`About: no tool "${slug}" on 400bc.com`);
  return tool;
});

export function AboutScreen({ lang }: Props) {
  const p = usePalette();
  const c = copy[lang];
  const yeti = useRef<YetiHandle>(null);
  const follow = ({ nativeEvent: { touches } }: GestureResponderEvent) => yeti.current?.look(touches[0].pageX, touches[0].pageY);
  const links = [
    { label: c.privacy, url: lang === "en" ? "https://400bc.com/privacy/en" : "https://400bc.com/privacy" },
    { label: c.website, url: lang === "en" ? "https://400bc.com/calendar/en" : "https://400bc.com/calendar" },
  ];
  const [notify, setNotify] = useState(false);
  const [denied, setDenied] = useState(false);
  useEffect(() => {
    if (notificationAvailable) notificationOn().then(setNotify);
  }, []);
  const toggleNotify = async (on: boolean) => {
    const done = await setNotification(on);
    setDenied(!done);
    setNotify(on && done);
  };
  const build = versionCode === null ? appVersion : `${appVersion} (${versionCode})`;

  return (
    <ScrollView
      contentContainerStyle={styles.page}
      onTouchStart={follow}
      onTouchMove={follow}
    >
      <Yeti lang={lang} ref={yeti} />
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

      {notificationAvailable ? (
        <View style={[styles.setting, { borderColor: p.rule }]}>
          <View style={styles.settingText}>
            <Text style={[styles.settingName, { color: p.ink }]}>{c.notification}</Text>
            <Text style={[styles.toolNote, { color: p.muted }]}>{c.notificationNote}</Text>
          </View>
          <Switch
            value={notify}
            onValueChange={toggleNotify}
            trackColor={{ true: p.sindoor, false: p.rule }}
            thumbColor={p.paper}
            accessibilityLabel={c.notification}
          />
        </View>
      ) : null}
      {denied ? (
        <Text style={[styles.body, { color: p.sindoor }]}>
          {c.notificationDenied}{" "}
          <Text style={styles.linkText} onPress={() => Linking.openSettings()} accessibilityRole="link">
            {c.openSettings}
          </Text>
        </Text>
      ) : null}

      <Text style={[styles.heading, { color: p.ink }]} accessibilityRole="header">
        {c.site}
      </Text>
      <Text style={[styles.body, { color: p.ink }]}>{c.siteIntro}</Text>
      <View style={styles.tools}>
        {featured.map((tool) => (
          <Pressable
            key={tool.slug}
            onPress={() => Linking.openURL(`https://400bc.com/${tool.slug}${lang === "en" ? "/en" : ""}`)}
            style={[styles.tool, { borderColor: p.rule }]}
            accessibilityRole="link"
          >
            <Text style={[styles.toolName, { color: p.ink }]}>{lang === "en" ? tool.en : tool.ne}</Text>
            <Text style={[styles.toolNote, { color: p.muted }]}>{lang === "en" ? tool.enNote : tool.neNote}</Text>
          </Pressable>
        ))}
      </View>
      <Pressable
        onPress={() => Linking.openURL(lang === "en" ? "https://400bc.com/en" : "https://400bc.com/")}
        style={[styles.link, { borderColor: p.rule }]}
        accessibilityRole="link"
      >
        <Text style={[styles.linkText, { color: p.sindoor }]}>{c.allTools}</Text>
        <Text style={[styles.arrow, { color: p.muted }]} aria-hidden>
          ›
        </Text>
      </Pressable>

      {/* Our sister app: spending, the one money job 400bc.com leaves to it. */}
      <Pressable
        onPress={() => Linking.openURL(lang === "en" ? "https://kharchapana.com/" : "https://kharchapana.com/ne/")}
        style={[styles.card, { borderColor: p.rule }]}
        accessibilityRole="link"
      >
        <Text style={[styles.cardTitle, { color: p.ink }]}>{c.sister}</Text>
        <Text style={[styles.body, { color: p.ink }]}>{c.sisterNote}</Text>
        <Text style={[styles.cardAction, { color: p.sindoor }]}>{c.sisterOpen} ›</Text>
      </Pressable>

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
  page: { paddingHorizontal: 20, paddingTop: 8, paddingBottom: 32, width: "100%", maxWidth: 640, alignSelf: "center" },
  title: { fontSize: 28, fontWeight: "700" },
  body: { fontSize: 16, lineHeight: 24, marginTop: 6 },
  points: { marginTop: 12, marginBottom: 8, gap: 4 },
  point: { flexDirection: "row", alignItems: "flex-start", gap: 10 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 15 },
  pointText: { flex: 1 },
  heading: { fontSize: 20, fontWeight: "700", marginTop: 28, marginBottom: 4 },
  tools: { marginTop: 8 },
  card: { marginTop: 24, padding: 16, borderWidth: 1, borderRadius: 12 },
  cardTitle: { fontSize: 18, fontWeight: "700" },
  cardAction: { fontSize: 16, fontWeight: "600", marginTop: 10 },
  tool: { paddingVertical: 10, borderBottomWidth: StyleSheet.hairlineWidth },
  toolName: { fontSize: 17, fontWeight: "600" },
  toolNote: { fontSize: 14, lineHeight: 20, marginTop: 2 },
  link: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    minHeight: 52,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  linkText: { fontSize: 17, textDecorationLine: "underline" },
  arrow: { fontSize: 22 },
  setting: { flexDirection: "row", alignItems: "center", gap: 16, marginTop: 24, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth, borderBottomWidth: StyleSheet.hairlineWidth },
  settingText: { flex: 1 },
  settingName: { fontSize: 17, fontWeight: "600" },
  facts: { marginTop: 28, paddingTop: 12, borderTopWidth: StyleSheet.hairlineWidth, gap: 4 },
  fact: { fontSize: 15 },
});
