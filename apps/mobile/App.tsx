/**
 * patro's app shell: the पात्रो masthead with the language switch (followed
 * by the widget) and the light/dark switch, both kept on the device, four tabs (today, festivals,
 * convert, about), and the shared state between them: the live Nepal day, the day
 * shown in the hero and the month in the grid. It also starts the daily
 * data-update check (src/update.ts).
 */
import { dictionary, toBS, type BSDate, type Locale } from "@patro/core";
import { useFonts } from "expo-font";
import { StatusBar } from "expo-status-bar";
import { useEffect, useState } from "react";
import { Alert, AppState, Linking, Pressable, StyleSheet, Text, View } from "react-native";
import { SafeAreaProvider, SafeAreaView } from "react-native-safe-area-context";
import { reloadWidget } from "./modules/patro-widget";
import { range, useNepalToday } from "./src/data";
import { addEvents, readIcsFrom } from "./src/events";
import { AboutScreen } from "./src/screens/AboutScreen";
import { ConvertScreen } from "./src/screens/ConvertScreen";
import { FestivalsScreen } from "./src/screens/FestivalsScreen";
import { TodayScreen } from "./src/screens/TodayScreen";
import { saveLang, savedLang, savedNotification } from "./src/storage";
import { DISPLAY, usePalette, useTheme } from "./src/theme";
import { checkForUpdate } from "./src/update";

type Tab = "today" | "festivals" | "convert" | "about";

export default function App() {
  const [fontsLoaded] = useFonts({ [DISPLAY]: require("./assets/fonts/PatroDisplay.ttf") });
  const p = usePalette();
  const { theme, switchTheme } = useTheme();
  const todayAD = useNepalToday();
  const today = toBS(range, todayAD) as BSDate;
  const [lang, setLang] = useState<Locale>(savedLang);
  const [tab, setTab] = useState<Tab>("today");
  const [selected, setSelected] = useState<BSDate>(today);
  const [shown, setShown] = useState({ year: today.year, month: today.month });

  // When the Nepal day turns over, follow it, unless the reader is looking
  // at another day on purpose.
  const [lastToday, setLastToday] = useState(todayAD);
  useEffect(() => {
    if (todayAD === lastToday) return;
    const was = toBS(range, lastToday) as BSDate;
    if (selected.year === was.year && selected.month === was.month && selected.day === was.day) {
      setSelected(today);
      setShown({ year: today.year, month: today.month });
    }
    setLastToday(todayAD);
  }, [todayAD]);

  // An .ics file opened with the app (Open with पात्रो, from Files, Gmail or
  // WhatsApp): its events, added only after the reader says so (.arch/0024).
  useEffect(() => {
    const opened = async (url: string | null | undefined) => {
      if (!url || !/^(content|file):\/\//.test(url)) return;
      const found = await readIcsFrom(url);
      const en = savedLang() === "en";
      if (!found) {
        Alert.alert(en ? "No events could be read from this file." : "यो फाइलबाट कुनै कार्यक्रम पढ्न सकिएन।");
        return;
      }
      Alert.alert(
        en ? `Add ${found.length} events?` : `${found.length} कार्यक्रम थप्ने?`,
        en ? "They are kept on this phone only." : "यी यही फोनमा मात्र राखिन्छन्।",
        [
          { text: en ? "Not now" : "अहिले होइन", style: "cancel" },
          { text: en ? "Add" : "थप्नुहोस्", onPress: () => void addEvents(found) },
        ],
      );
      setTab("today");
    };
    Linking.getInitialURL().then(opened).catch(() => {});
    const sub = Linking.addEventListener("url", ({ url }) => void opened(url));
    return () => sub.remove();
  }, []);

  // New festival data, at most daily: at launch and on coming back to the app.
  // Opening the app also posts the notification-bar date again, if it is on:
  // some phones' battery savers clear an app's notifications when they stop it.
  useEffect(() => {
    const opened = () => {
      checkForUpdate();
      if (savedNotification()) reloadWidget();
    };
    opened();
    const sub = AppState.addEventListener("change", (state) => state === "active" && opened());
    return () => sub.remove();
  }, []);

  const switchLang = () => {
    const next = lang === "ne" ? "en" : "ne";
    setLang(next);
    saveLang(next);
    reloadWidget();
  };

  const open = (date: BSDate) => {
    setSelected(date);
    setShown({ year: date.year, month: date.month });
    setTab("today");
  };

  if (!fontsLoaded) return <View style={{ flex: 1, backgroundColor: p.paper }} />;
  const t = dictionary[lang];
  const tabs: { key: Tab; label: string }[] = [
    { key: "today", label: t.today },
    { key: "festivals", label: t.navFestivals },
    { key: "convert", label: t.convertTitle },
    { key: "about", label: lang === "en" ? "About" : "बारेमा" },
  ];

  return (
    <SafeAreaProvider>
      <StatusBar style={theme === "dark" ? "light" : "dark"} />
      <SafeAreaView style={[styles.app, { backgroundColor: p.paper }]} edges={["top", "bottom"]}>
        <View style={styles.masthead}>
          <Pressable onPress={() => open(today)} accessibilityRole="button" accessibilityLabel="पात्रो" accessibilityLanguage="ne">
            <Text style={[styles.wordmark, { color: p.sindoor }]} allowFontScaling={false}>
              पात्रो
            </Text>
          </Pressable>
          <View style={styles.switches}>
            <Pressable
              onPress={switchLang}
              hitSlop={10}
              accessibilityRole="button"
              accessibilityLanguage={lang === "ne" ? "en" : "ne"}
            >
              <Text style={[styles.switch, { color: p.ink }]}>{t.switchLang}</Text>
            </Pressable>
            <Pressable
              onPress={switchTheme}
              style={styles.themeSwitch}
              accessibilityRole="switch"
              accessibilityLabel={t.darkTheme}
              accessibilityState={{ checked: theme === "dark" }}
            >
              <View style={[styles.disc, { borderColor: p.ink }]}>
                <View style={[styles.halfDisc, { backgroundColor: p.ink }]} />
              </View>
            </Pressable>
          </View>
        </View>
        <View style={styles.body}>
          {tab === "today" ? (
            <TodayScreen
              lang={lang}
              todayAD={todayAD}
              today={today}
              selected={selected}
              shown={shown}
              onSelect={(d) => {
                setSelected(d);
                setShown({ year: d.year, month: d.month });
              }}
              onShow={setShown}
            />
          ) : tab === "festivals" ? (
            <FestivalsScreen lang={lang} todayAD={todayAD} onOpen={open} />
          ) : tab === "convert" ? (
            <ConvertScreen lang={lang} today={today} todayAD={todayAD} onOpen={open} />
          ) : (
            <AboutScreen lang={lang} />
          )}
        </View>
        <View style={[styles.tabs, { borderColor: p.rule }]} accessibilityRole="tablist">
          {tabs.map(({ key, label }) => {
            const on = tab === key;
            return (
              <Pressable
                key={key}
                onPress={() => setTab(key)}
                style={styles.tab}
                accessibilityRole="tab"
                accessibilityState={{ selected: on }}
              >
                <Text style={[styles.tabText, { color: on ? p.ink : p.muted, fontWeight: on ? "700" : "400" }]} numberOfLines={1}>
                  {label}
                </Text>
                <View style={[styles.tabMark, { backgroundColor: on ? p.sindoor : "transparent" }]} />
              </Pressable>
            );
          })}
        </View>
      </SafeAreaView>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  app: { flex: 1 },
  masthead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    paddingHorizontal: 20,
    paddingVertical: 8,
  },
  wordmark: { fontFamily: DISPLAY, fontSize: 30, includeFontPadding: false },
  switch: { fontSize: 16, textDecorationLine: "underline" },
  switches: { flexDirection: "row", alignItems: "center", gap: 8 },
  // 44 to touch; pulled right so the disc lines up with the page's edge.
  themeSwitch: { width: 44, height: 44, marginRight: -12, alignItems: "center", justifyContent: "center" },
  disc: { width: 20, height: 20, borderRadius: 10, borderWidth: 2, overflow: "hidden" },
  halfDisc: { position: "absolute", top: 0, bottom: 0, right: 0, width: "50%" },
  body: { flex: 1 },
  tabs: { flexDirection: "row", borderTopWidth: StyleSheet.hairlineWidth },
  tab: { flex: 1, minHeight: 56, alignItems: "center", justifyContent: "center", paddingHorizontal: 4 },
  tabText: { fontSize: 15 },
  tabMark: { position: "absolute", bottom: 8, width: 20, height: 3, borderRadius: 2 },
});
