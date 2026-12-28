/**
 * Sunrise and sunset on the shown day, for the reader's city (.arch/0026):
 * one line under the hero's facts, worked out on the phone. The line is a
 * button that opens the list of cities; the pick is kept in settings.json,
 * where the widget reads it too, and the widget redraws.
 */
import { CITIES, sunLine, sunTimes, type City, type DayView, type Locale } from "@patro/core";
import { useMemo, useState, useSyncExternalStore } from "react";
import { FlatList, Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { reloadWidget } from "../../modules/patro-widget";
import { saveCity, savedCity } from "../storage";
import { usePalette } from "../theme";

let chosen = savedCity();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function choose(city: City): void {
  if (city.id === chosen.id) return;
  chosen = city;
  saveCity(city);
  reloadWidget();
  for (const listener of listeners) listener();
}

const useCity = () =>
  useSyncExternalStore(
    subscribe,
    () => chosen,
    () => chosen,
  );

interface Props {
  view: DayView;
  lang: Locale;
}

export function SunTimes({ view, lang }: Props) {
  const p = usePalette();
  const city = useCity();
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const en = lang === "en";
  const line = useMemo(() => sunLine(sunTimes(view.ad, city.lat, city.lon), lang), [view.ad, city, lang]);
  const title = en ? "City for sunrise and sunset" : "सूर्योदय र सूर्यास्तका लागि सहर";

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={`${line}, ${city[lang]}. ${title}`}
        style={({ pressed }) => [styles.line, pressed && { opacity: 0.5 }]}
      >
        <Text style={[styles.lineText, { color: p.muted }]} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.7}>
          {line} · {city[lang]} ▾
        </Text>
      </Pressable>
      <Modal
        visible={open}
        transparent
        animationType="fade"
        onRequestClose={() => setOpen(false)}
        statusBarTranslucent
        navigationBarTranslucent
      >
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel={en ? "Close" : "बन्द गर्नुहोस्"} />
        <View style={[styles.sheet, { backgroundColor: p.paper, borderColor: p.rule, paddingBottom: 16 + insets.bottom }]}>
          <Text style={[styles.title, { color: p.ink }]} accessibilityRole="header">
            {title}
          </Text>
          <Text style={[styles.hint, { color: p.muted }]}>
            {en ? "Worked out on your phone; no location is used or sent." : "तपाईंकै फोनमा हिसाब हुन्छ; तपाईंको लोकेसन लिइँदैन, कतै पठाइँदैन।"}
          </Text>
          <FlatList
            data={CITIES}
            keyExtractor={(c) => c.id}
            style={styles.list}
            renderItem={({ item }) => {
              const selected = item.id === city.id;
              return (
                <Pressable
                  onPress={() => {
                    choose(item);
                    setOpen(false);
                  }}
                  accessibilityRole="radio"
                  accessibilityState={{ checked: selected }}
                  accessibilityLabel={item[lang]}
                  style={({ pressed }) => [styles.choice, { borderTopColor: p.rule }, pressed && { backgroundColor: p.rule }]}
                >
                  <View style={[styles.radio, { borderColor: selected ? p.ink : p.muted }]}>
                    {selected ? <View style={[styles.dot, { backgroundColor: p.ink }]} /> : null}
                  </View>
                  <Text style={[styles.label, { color: p.ink }]}>{item[lang]}</Text>
                </Pressable>
              );
            }}
          />
        </View>
      </Modal>
    </>
  );
}

const styles = StyleSheet.create({
  line: { alignSelf: "flex-start", marginTop: 6, maxWidth: "100%" },
  lineText: { fontSize: 14, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    maxHeight: "75%",
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: { fontSize: 20, fontWeight: "700" },
  hint: { fontSize: 14, marginTop: 4, marginBottom: 12 },
  list: { flexGrow: 0 },
  choice: { flexDirection: "row", alignItems: "center", gap: 14, paddingVertical: 12, borderTopWidth: StyleSheet.hairlineWidth },
  radio: { width: 22, height: 22, borderRadius: 11, borderWidth: 2, alignItems: "center", justifyContent: "center" },
  dot: { width: 10, height: 10, borderRadius: 5 },
  label: { fontSize: 17 },
});
