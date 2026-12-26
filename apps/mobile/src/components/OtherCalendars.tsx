/**
 * The day in one other calendar, Nepal Sambat or Tibetan (.arch/0017), as
 * one line under the hero's facts, and only if the reader chose one. The line
 * is a button: it opens a sheet with the day in every other calendar, in full,
 * where the reader picks which the line shows, or none. The hero keeps one
 * line for it whatever is chosen, so nothing moves.
 */
import { dictionary, nepalSambatLine, tibetanLine, tibetanNames, type DayView, type Locale } from "@patro/core";
import { useState, useSyncExternalStore } from "react";
import { Modal, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { eventsFor } from "../data";
import { saveCalendar, savedCalendar, type OtherCalendar } from "../storage";
import { usePalette } from "../theme";

let chosen = savedCalendar();
const listeners = new Set<() => void>();
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

function choose(calendar: OtherCalendar | null): void {
  chosen = calendar;
  saveCalendar(calendar);
  for (const listener of listeners) listener();
}

function useChosen(): OtherCalendar | null {
  return useSyncExternalStore(
    subscribe,
    () => chosen,
    () => chosen,
  );
}

interface Props {
  view: DayView;
  lang: Locale;
}

export function OtherCalendars({ view, lang }: Props) {
  const p = usePalette();
  const t = dictionary[lang];
  const calendar = useChosen();
  const [open, setOpen] = useState(false);
  const insets = useSafeAreaInsets();
  const line =
    calendar === "ns"
      ? nepalSambatLine(view.event, lang)
      : calendar === "tibetan"
        ? tibetanLine(view.event, lang, true)
        : "";

  return (
    <>
      <Pressable
        onPress={() => setOpen(true)}
        hitSlop={8}
        accessibilityRole="button"
        accessibilityLabel={line ? `${line}. ${t.otherCalendars}` : t.otherCalendars}
        style={({ pressed }) => [styles.line, pressed && { opacity: 0.5 }]}
      >
        <Text
          style={[styles.lineText, { color: p.muted }]}
          numberOfLines={1}
          adjustsFontSizeToFit
          minimumFontScale={0.7}
        >
          {line || t.otherCalendars} ▾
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
        <Pressable style={styles.backdrop} onPress={() => setOpen(false)} accessibilityLabel={t.close} />
        <View
          style={[
            styles.sheet,
            {
              backgroundColor: p.paper,
              borderColor: p.rule,
              paddingBottom: 24 + insets.bottom,
            },
          ]}
        >
          <Text style={[styles.title, { color: p.ink }]} accessibilityRole="header">
            {t.otherCalendarsTitle}
          </Text>
          <Text style={[styles.hint, { color: p.muted }]}>{t.otherCalendarsHint}</Text>
          <Choice
            label={t.nepalSambatName}
            lines={[nepalSambatLine(view.event, lang)]}
            selected={calendar === "ns"}
            onPress={() => {
              choose("ns");
              setOpen(false);
            }}
          />
          <Choice
            label={t.tibetanName}
            lines={[tibetanLine(view.event, lang, true), tibetanNames(view.event, eventsFor(view.bs.year), lang)]}
            note={t.tibetanNote}
            selected={calendar === "tibetan"}
            onPress={() => {
              choose("tibetan");
              setOpen(false);
            }}
          />
          <Choice
            label={t.calendarNone}
            lines={[t.calendarNoneDetail]}
            selected={calendar === null}
            onPress={() => {
              choose(null);
              setOpen(false);
            }}
          />
        </View>
      </Modal>
    </>
  );
}

interface ChoiceProps {
  label: string;
  lines: string[];
  note?: string;
  selected: boolean;
  onPress: () => void;
}

/** One calendar in the sheet: its name, the day in it, and a radio mark. */
function Choice({ label, lines, note, selected, onPress }: ChoiceProps) {
  const p = usePalette();
  const shown = lines.filter(Boolean);
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="radio"
      accessibilityState={{ checked: selected }}
      accessibilityLabel={[label, ...shown, note].filter(Boolean).join(". ")}
      style={({ pressed }) => [styles.choice, { borderTopColor: p.rule }, pressed && { backgroundColor: p.rule }]}
    >
      <View style={[styles.radio, { borderColor: selected ? p.ink : p.muted }]}>
        {selected ? <View style={[styles.dot, { backgroundColor: p.ink }]} /> : null}
      </View>
      <View style={styles.choiceText}>
        <Text style={[styles.label, { color: p.ink }]}>{label}</Text>
        {shown.length ? (
          shown.map((line) => (
            <Text key={line} style={[styles.detail, { color: p.ink }]}>
              {line}
            </Text>
          ))
        ) : (
          <Text style={[styles.detail, { color: p.muted }]}>–</Text>
        )}
        {note ? <Text style={[styles.note, { color: p.muted }]}>{note}</Text> : null}
      </View>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  line: { alignSelf: "flex-start", marginTop: 6, maxWidth: "100%" },
  lineText: { fontSize: 14, lineHeight: 20 },
  backdrop: { flex: 1, backgroundColor: "rgba(0,0,0,0.4)" },
  sheet: {
    borderTopLeftRadius: 16,
    borderTopRightRadius: 16,
    borderWidth: StyleSheet.hairlineWidth,
    paddingHorizontal: 20,
    paddingTop: 20,
  },
  title: { fontSize: 20, fontWeight: "700" },
  hint: { fontSize: 14, marginTop: 4, marginBottom: 12 },
  choice: {
    flexDirection: "row",
    gap: 14,
    paddingVertical: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  radio: {
    width: 22,
    height: 22,
    borderRadius: 11,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 2,
  },
  dot: { width: 10, height: 10, borderRadius: 5 },
  choiceText: { flex: 1 },
  label: { fontSize: 17, fontWeight: "600" },
  detail: { fontSize: 15, lineHeight: 22, marginTop: 2 },
  note: { fontSize: 13, lineHeight: 18, marginTop: 4 },
});
