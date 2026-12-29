/**
 * The reader's own events under the month's festivals (.arch/0024): a large
 * Speak button first, since speaking is the quick way to add one, then Add,
 * the month's events (tap one to change it), Share, and the leave counter.
 * The form is a sheet over the screen. Everything stays on the phone
 * (src/events.ts); a reminder the day before is posted by the widget's
 * receiver (Reminders.kt).
 */
import {
  eventFor,
  eventsByDay,
  findTypedBS,
  formatADDate,
  formatBSDate,
  isProvisional,
  isRedDay,
  leaveDaysUsed,
  mergeEvents,
  monthInfo,
  numeral,
  parseTypedBS,
  toAD,
  toBS,
  weekdayName,
  weekdayOf,
  type BSDate,
  type Locale,
  type MonthInfo,
  type MyEvent,
} from "@patro/core";
import { useMemo, useState } from "react";
import { Modal, PermissionsAndroid, Platform, Pressable, ScrollView, StyleSheet, Switch, Text, TextInput, View } from "react-native";
import { eventsFor, range } from "../data";
import { canSpeak, importEvents, listen, savedLeave, saveLeave, setMyEvents, shareEvents, useMyEvents } from "../events";
import { usePalette, type Palette } from "../theme";

const words = {
  en: {
    mine: "Your events",
    speak: "Speak an event",
    speakHint: "Say what it is and when, like “board meeting Poush 15”.",
    add: "+ Add",
    share: "Share",
    import: "Import .ics or .csv",
    none: "No events this month.",
    what: "What",
    date: "Date (BS)",
    last: "Last day (BS)",
    multi: "More than one day",
    timed: "At a set time",
    from: "From (HH:MM)",
    to: "To (HH:MM)",
    yearly: "Every year on this BS date (birthdays)",
    leave: "Leave (counts against my leave days)",
    remind: "Remind me the day before, at 8 AM",
    note: "Note",
    save: "Save",
    cancel: "Cancel",
    remove: "Remove",
    needTitle: "Write or say what it is.",
    badDate: "This date is not in the calendar.",
    heardNothing: "Nothing was heard. Try again, or type it.",
    noVoice: "This phone has no speech input. Type it instead.",
    check: "Check what was heard, then Save.",
    leaveDays: "Leave days a year",
    leaveUsed: (u: string, n: string) => `${u} of ${n} leave days used this year`,
    leaveTaken: (u: string) => `${u} leave days taken this year`,
    every: "every year",
    provisional: "Provisional date: this year's calendar is not published yet.",
  },
  ne: {
    mine: "तपाईंका कार्यक्रम",
    speak: "बोलेर थप्नुहोस्",
    speakHint: "के र कहिले भन्नुहोस्, जस्तै “पुष १५ गते बैठक”।",
    add: "+ थप्नुहोस्",
    share: "सेयर",
    import: ".ics वा .csv ल्याउनुहोस्",
    none: "यो महिना कुनै कार्यक्रम छैन।",
    what: "के",
    date: "मिति (वि.सं.)",
    last: "अन्तिम दिन (वि.सं.)",
    multi: "एक दिनभन्दा बढी",
    timed: "तोकिएको समयमा",
    from: "देखि (घण्टा:मिनेट)",
    to: "सम्म (घण्टा:मिनेट)",
    yearly: "हरेक वर्ष यही वि.सं. मितिमा (जन्मदिन)",
    leave: "छुट्टी (मेरो वार्षिक छुट्टीबाट घट्छ)",
    remind: "अघिल्लो दिन बिहान ८ बजे सम्झाउनुहोस्",
    note: "टिप्पणी",
    save: "सेभ गर्नुहोस्",
    cancel: "रद्द गर्नुहोस्",
    remove: "हटाउनुहोस्",
    needTitle: "कार्यक्रम के हो लेख्नुहोस् वा भन्नुहोस्।",
    badDate: "यो मिति पात्रोमा छैन।",
    heardNothing: "केही सुनिएन। फेरि प्रयास गर्नुहोस्, वा लेख्नुहोस्।",
    noVoice: "यो फोनमा बोली पहिचान छैन। लेखेर थप्नुहोस्।",
    check: "सुनिएको जाँचेर सेभ गर्नुहोस्।",
    leaveDays: "वार्षिक छुट्टी (दिन)",
    leaveUsed: (u: string, n: string) => `यो वर्ष ${n} मध्ये ${u} दिन छुट्टी लिइयो`,
    leaveTaken: (u: string) => `यो वर्ष ${u} दिन छुट्टी लिइयो`,
    every: "हरेक वर्ष",
    provisional: "अनुमानित मिति: यो वर्षको पात्रो अझै प्रकाशित भएको छैन।",
  },
};

const YEARS = 10;
const pad = (n: number) => String(n).padStart(2, "0");
const toDigits = (s: string, lang: Locale) => (lang === "ne" ? s.replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]) : s);
const bsText = (bs: BSDate, lang: Locale) => toDigits(`${bs.year}/${pad(bs.month)}/${pad(bs.day)}`, lang);
const ascii = (s: string) => s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
const names = [range.month_names.ne, range.month_names.en];
const uid = () => `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}@400bc.com`;

interface Props {
  info: MonthInfo;
  lang: Locale;
  today: BSDate;
  selected: BSDate;
  onPress: (date: BSDate) => void;
}

interface Draft {
  /** The event or series being changed, if any. */
  editing?: { uid: string; series?: string };
  title: string;
  start: string;
  multi: boolean;
  end: string;
  timed: boolean;
  time: string;
  endTime: string;
  yearly: boolean;
  leave: boolean;
  remind: boolean;
  note: string;
}

export function MyEvents({ info, lang, today, selected, onPress }: Props) {
  const p = usePalette();
  const w = words[lang];
  const events = useMyEvents();
  const [draft, setDraft] = useState<Draft | null>(null);
  const [message, setMessage] = useState("");
  const [leave, setLeave] = useState(savedLeave);

  const first = info.startAD;
  const last = toAD(range, { year: info.year, month: info.month, day: info.days }) as string;
  const rows = useMemo(() => {
    const out: MyEvent[] = [];
    const seen = new Set<string>();
    for (const [, list] of eventsByDay(events, first, last)) for (const e of list) if (!seen.has(e.uid)) (seen.add(e.uid), out.push(e));
    return out.sort((a, b) => a.start.localeCompare(b.start));
  }, [events, first, last]);

  const leaveLine = useMemo(() => {
    if (!leave && !events.some((e) => e.leave)) return "";
    const startMonth = leave?.startMonth ?? 1;
    const y0 = today.month >= startMonth ? today.year : today.year - 1;
    const from = toAD(range, { year: y0, month: startMonth, day: 1 });
    const next = toAD(range, { year: y0 + 1, month: startMonth, day: 1 });
    if (!from || !next) return "";
    const to = new Date(Date.parse(next) - 86_400_000).toISOString().slice(0, 10);
    const off = (ad: string) => {
      const bs = toBS(range, ad);
      return !!bs && isRedDay(eventFor(eventsFor(bs.year), bs), weekdayOf(ad));
    };
    const used = numeral(leaveDaysUsed(events, from, to, off), lang);
    return leave ? w.leaveUsed(used, toDigits(String(leave.days), lang)) : w.leaveTaken(used);
  }, [events, leave, today, lang]);

  const blank = (start: BSDate): Draft => ({
    title: "",
    start: bsText(start, lang),
    multi: false,
    end: "",
    timed: false,
    time: "10:00",
    endTime: "11:00",
    yearly: false,
    leave: false,
    remind: true,
    note: "",
  });

  const speak = async () => {
    setMessage("");
    const text = await listen(lang);
    if (text === null) return setMessage(w.noVoice);
    if (!text) return setMessage(w.heardNothing);
    const found = findTypedBS(text, names, today.year);
    const d = blank(selected);
    d.title = (found?.rest || text).slice(0, 200);
    if (found) d.start = bsText(found.date, lang);
    setDraft(d);
    setMessage(w.check);
  };

  const edit = (tapped: MyEvent) => {
    // A series is changed from its first year, so no earlier year is lost.
    const e = tapped.series ? events.filter((x) => x.series === tapped.series).sort((a, b) => a.start.localeCompare(b.start))[0] : tapped;
    const sb = toBS(range, e.start);
    const eb = toBS(range, e.end);
    setMessage("");
    setDraft({
      editing: { uid: e.uid, series: e.series },
      title: e.title,
      start: sb ? bsText(sb, lang) : "",
      multi: e.end !== e.start,
      end: eb && e.end !== e.start ? bsText(eb, lang) : "",
      timed: !!e.time,
      time: e.time ?? "10:00",
      endTime: e.endTime ?? "11:00",
      yearly: !!e.series,
      leave: !!e.leave,
      remind: !!e.remind,
      note: (e.description ?? "").replace(w.provisional, "").trim(),
    });
  };

  const typed = (s: string) => {
    const bs = parseTypedBS(s, names, today.year);
    if (!bs) return null;
    const ad = toAD(range, bs);
    return ad ? { bs, ad } : null;
  };

  const save = async (d: Draft) => {
    const title = d.title.trim();
    if (!title) return setMessage(w.needTitle);
    const s = typed(d.start);
    if (!s) return setMessage(w.badDate);
    const e2 = d.multi && d.end.trim() ? typed(d.end) : s;
    if (!e2 || e2.ad < s.ad) return setMessage(w.badDate);
    const days = Math.min(366, Math.round((Date.parse(e2.ad) - Date.parse(s.ad)) / 86_400_000));
    const base: Omit<MyEvent, "uid" | "start" | "end"> = { title };
    const time = ascii(d.time);
    if (d.timed && /^([01]\d|2[0-3]):[0-5]\d$/.test(time)) {
      base.time = time;
      const et = ascii(d.endTime);
      if (/^([01]\d|2[0-3]):[0-5]\d$/.test(et)) base.endTime = et;
    }
    if (d.note.trim()) base.description = d.note.trim();
    if (d.leave) base.leave = true;
    if (d.remind) base.remind = true;
    const made: MyEvent[] = [];
    const withNote = (y: number, ev: MyEvent) => (isProvisional(range, y) ? { ...ev, description: [ev.description, w.provisional].filter(Boolean).join("\n") } : ev);
    if (d.yearly) {
      const series = d.editing?.series ?? uid();
      for (let y = s.bs.year; y < s.bs.year + YEARS && y <= range.last_year; y++) {
        const m = monthInfo(range, y, s.bs.month);
        if (!m) break;
        const startAD = toAD(range, { year: y, month: s.bs.month, day: Math.min(s.bs.day, m.days) }) as string;
        const endAD = new Date(Date.parse(startAD) + days * 86_400_000).toISOString().slice(0, 10);
        made.push(withNote(y, { ...base, uid: `${y}-${series}`, start: startAD, end: endAD, series }));
      }
    } else made.push(withNote(s.bs.year, { ...base, uid: d.editing && !d.editing.series ? d.editing.uid : uid(), start: s.ad, end: e2.ad }));
    const was = d.editing;
    const kept = was ? events.filter((x) => (was.series ? x.series !== was.series : x.uid !== was.uid)) : events;
    // A reminder needs the phone's permission to notify; asked only now.
    if (d.remind) await setNotificationPermission();
    setMyEvents(mergeEvents(kept, made).events);
    setDraft(null);
    setMessage("");
    onPress(s.bs);
  };

  const remove = (d: Draft) => {
    const was = d.editing;
    if (was) setMyEvents(events.filter((x) => (was.series ? x.series !== was.series : x.uid !== was.uid)));
    setDraft(null);
  };

  const when = (e: MyEvent) => {
    const sb = toBS(range, e.start);
    let s = sb ? `${formatBSDate(range, sb, lang)}, ${weekdayName(weekdayOf(e.start), lang, true)}` : formatADDate(e.start, lang);
    if (e.end !== e.start) {
      const eb = toBS(range, e.end);
      if (eb) s += ` → ${formatBSDate(range, eb, lang)}`;
    }
    if (e.time) s += ` · ${toDigits(e.time, lang)}`;
    if (e.series) s += ` · ${w.every}`;
    return s;
  };

  return (
    <View style={styles.section}>
      <Text style={[styles.heading, { color: p.ink }]} accessibilityRole="header">
        {w.mine}
      </Text>
      {canSpeak ? (
        <Pressable
          onPress={speak}
          style={({ pressed }) => [styles.mic, { backgroundColor: pressed ? p.sindoor : p.ink }]}
          accessibilityRole="button"
          accessibilityHint={w.speakHint}
        >
          <Mic color={p.paper} />
          <Text style={[styles.micText, { color: p.paper }]}>{w.speak}</Text>
        </Pressable>
      ) : null}
      {canSpeak ? <Text style={[styles.hint, { color: p.muted }]}>{w.speakHint}</Text> : null}
      {message && !draft ? <Text style={[styles.hint, { color: p.ink }]}>{message}</Text> : null}
      <View style={styles.buttons}>
        <Quiet p={p} label={w.add} onPress={() => (setMessage(""), setDraft(blank(selected)))} />
        {rows.length ? <Quiet p={p} label={w.share} onPress={() => void shareEvents(rows, lang)} /> : null}
        <Quiet p={p} label={w.import} onPress={() => void importEvents(lang)} />
      </View>
      {rows.length === 0 ? <Text style={[styles.hint, { color: p.muted }]}>{w.none}</Text> : null}
      {rows.map((e) => (
        <Pressable
          key={e.uid}
          onPress={() => edit(e)}
          style={({ pressed }) => [styles.row, { borderColor: p.rule }, pressed && { backgroundColor: p.rule }]}
          accessibilityRole="button"
        >
          <Text style={[styles.name, { color: p.ink }]}>{e.title}</Text>
          <Text style={[styles.detail, { color: p.muted }]}>{when(e)}</Text>
        </Pressable>
      ))}
      {leaveLine ? <Text style={[styles.leave, { color: p.ink }]}>{leaveLine}</Text> : null}
      <View style={styles.leaveSet}>
        <Text style={[styles.detail, { color: p.muted }]}>{w.leaveDays}</Text>
        <TextInput
          style={[styles.input, styles.small, { color: p.ink, borderColor: p.rule }]}
          keyboardType="numeric"
          defaultValue={leave ? toDigits(String(leave.days), lang) : ""}
          onEndEditing={(ev) => {
            const days = Number(ascii(ev.nativeEvent.text));
            const next = days > 0 && days <= 366 ? { days, startMonth: leave?.startMonth ?? 1 } : null;
            saveLeave(next);
            setLeave(next);
          }}
        />
      </View>
      <Sheet draft={draft} p={p} lang={lang} message={message} onChange={setDraft} onSave={save} onRemove={remove} onClose={() => setDraft(null)} typed={typed} />
    </View>
  );
}

/** Android 13 and later ask before an app may notify; asked only when a reminder is turned on. */
async function setNotificationPermission() {
  if (Platform.OS !== "android" || Platform.Version < 33) return;
  const permission = PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS;
  if (!(await PermissionsAndroid.check(permission))) await PermissionsAndroid.request(permission);
}

function Quiet({ p, label, onPress }: { p: Palette; label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} style={({ pressed }) => [styles.quiet, { borderColor: p.rule }, pressed && { backgroundColor: p.rule }]} accessibilityRole="button">
      <Text style={[styles.quietText, { color: p.ink }]}>{label}</Text>
    </Pressable>
  );
}

/** A plain microphone, drawn with views so no icon font or SVG library loads. */
function Mic({ color }: { color: string }) {
  return (
    <View style={{ width: 18, height: 24, alignItems: "center" }} accessibilityElementsHidden importantForAccessibility="no">
      <View style={{ width: 10, height: 15, borderRadius: 5, borderWidth: 2, borderColor: color }} />
      <View style={{ width: 16, height: 8, borderBottomLeftRadius: 8, borderBottomRightRadius: 8, borderWidth: 2, borderTopWidth: 0, borderColor: color, marginTop: -4 }} />
      <View style={{ width: 2, height: 3, backgroundColor: color }} />
    </View>
  );
}

function Sheet({
  draft,
  p,
  lang,
  message,
  onChange,
  onSave,
  onRemove,
  onClose,
  typed,
}: {
  draft: Draft | null;
  p: Palette;
  lang: Locale;
  message: string;
  onChange: (d: Draft) => void;
  onSave: (d: Draft) => void;
  onRemove: (d: Draft) => void;
  onClose: () => void;
  typed: (s: string) => { bs: BSDate; ad: string } | null;
}) {
  const w = words[lang];
  if (!draft) return null;
  const set = <K extends keyof Draft>(k: K, v: Draft[K]) => onChange({ ...draft, [k]: v });
  const hint = (s: string) => {
    const v = typed(s);
    return v ? `${formatBSDate(range, v.bs, lang)}, ${weekdayName(weekdayOf(v.ad), lang)} · ${formatADDate(v.ad, lang)}` : s.trim() ? w.badDate : "";
  };
  const input = [styles.input, { color: p.ink, borderColor: p.rule }];
  const check = (label: string, k: "multi" | "timed" | "yearly" | "leave" | "remind") => (
    <View style={styles.check}>
      <Text style={[styles.checkText, { color: p.ink }]}>{label}</Text>
      <Switch value={draft[k]} onValueChange={(v) => set(k, v)} accessibilityLabel={label} />
    </View>
  );
  return (
    <Modal visible animationType="slide" transparent onRequestClose={onClose}>
      <View style={styles.backdrop}>
        <ScrollView style={[styles.sheet, { backgroundColor: p.paper }]} contentContainerStyle={styles.sheetBody} keyboardShouldPersistTaps="handled">
          {message ? <Text style={[styles.hint, { color: p.ink }]}>{message}</Text> : null}
          <Text style={[styles.label, { color: p.muted }]}>{w.what}</Text>
          <TextInput style={input} value={draft.title} onChangeText={(v) => set("title", v)} maxLength={200} autoFocus={!draft.title} />
          <Text style={[styles.label, { color: p.muted }]}>{w.date}</Text>
          <TextInput style={input} value={draft.start} onChangeText={(v) => set("start", v)} />
          <Text style={[styles.hint, { color: p.muted }]}>{hint(draft.start)}</Text>
          {check(w.multi, "multi")}
          {draft.multi ? (
            <>
              <Text style={[styles.label, { color: p.muted }]}>{w.last}</Text>
              <TextInput style={input} value={draft.end} onChangeText={(v) => set("end", v)} />
              <Text style={[styles.hint, { color: p.muted }]}>{hint(draft.end)}</Text>
            </>
          ) : null}
          {check(w.timed, "timed")}
          {draft.timed ? (
            <View style={styles.times}>
              <View style={styles.flex}>
                <Text style={[styles.label, { color: p.muted }]}>{w.from}</Text>
                <TextInput style={input} value={draft.time} onChangeText={(v) => set("time", v)} keyboardType="numbers-and-punctuation" />
              </View>
              <View style={styles.flex}>
                <Text style={[styles.label, { color: p.muted }]}>{w.to}</Text>
                <TextInput style={input} value={draft.endTime} onChangeText={(v) => set("endTime", v)} keyboardType="numbers-and-punctuation" />
              </View>
            </View>
          ) : null}
          {check(w.yearly, "yearly")}
          {check(w.leave, "leave")}
          {check(w.remind, "remind")}
          <Text style={[styles.label, { color: p.muted }]}>{w.note}</Text>
          <TextInput style={input} value={draft.note} onChangeText={(v) => set("note", v)} maxLength={500} />
          <View style={styles.buttons}>
            <Pressable onPress={() => onSave(draft)} style={[styles.primary, { backgroundColor: p.ink }]} accessibilityRole="button">
              <Text style={[styles.quietText, { color: p.paper }]}>{w.save}</Text>
            </Pressable>
            <Quiet p={p} label={w.cancel} onPress={onClose} />
            {draft.editing ? <Quiet p={p} label={w.remove} onPress={() => onRemove(draft)} /> : null}
          </View>
        </ScrollView>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  section: { marginTop: 28 },
  heading: { fontSize: 20, fontWeight: "700", marginBottom: 10 },
  mic: { flexDirection: "row", alignItems: "center", justifyContent: "center", gap: 10, minHeight: 56, borderRadius: 28, paddingHorizontal: 24 },
  micText: { fontSize: 18, fontWeight: "700" },
  hint: { fontSize: 14, lineHeight: 20, marginTop: 6 },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 12 },
  quiet: { minHeight: 44, paddingHorizontal: 18, borderRadius: 22, borderWidth: 1, justifyContent: "center" },
  primary: { minHeight: 44, paddingHorizontal: 22, borderRadius: 22, justifyContent: "center" },
  quietText: { fontSize: 16, fontWeight: "600" },
  row: { paddingVertical: 10, paddingHorizontal: 4, borderTopWidth: StyleSheet.hairlineWidth, marginTop: 4 },
  name: { fontSize: 16, lineHeight: 23, fontWeight: "600" },
  detail: { fontSize: 13, lineHeight: 19 },
  leave: { fontSize: 15, fontWeight: "700", marginTop: 14 },
  leaveSet: { flexDirection: "row", alignItems: "center", gap: 10, marginTop: 8 },
  input: { minHeight: 48, borderWidth: 1, borderRadius: 8, paddingHorizontal: 12, fontSize: 17 },
  small: { width: 80 },
  label: { fontSize: 14, marginTop: 12, marginBottom: 4 },
  check: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", minHeight: 48, marginTop: 6 },
  checkText: { flex: 1, fontSize: 16, paddingRight: 12 },
  times: { flexDirection: "row", gap: 12 },
  flex: { flex: 1 },
  backdrop: { flex: 1, justifyContent: "flex-end", backgroundColor: "rgba(0,0,0,0.35)" },
  sheet: { maxHeight: "92%", borderTopLeftRadius: 16, borderTopRightRadius: 16 },
  sheetBody: { padding: 20, paddingBottom: 40 },
});
