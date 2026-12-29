/**
 * The reader's own events in the app (.arch/0024): kept in
 * <document>/patro/events.json, the same format as the web's localStorage
 * (@patro/core's myevents.ts), which the widget's receiver also reads to post
 * reminders the day before (Reminders.kt). Nothing here uses the network.
 */
import {
  csvEvents,
  mergeEvents,
  packEvents,
  parseEventsCsv,
  parseIcs,
  readLeave,
  readMyEvents,
  serializeMyEvents,
  todayBS,
  type LeaveSettings,
  type MyEvent,
} from "@patro/core";
import { getDocumentAsync } from "expo-document-picker";
import { File } from "expo-file-system";
import { requireOptionalNativeModule } from "expo";
import { useSyncExternalStore } from "react";
import { Alert, Linking, Platform, Share } from "react-native";
import { reloadWidget } from "../modules/patro-widget";
import { range } from "./data";
import { patroFile, readJSON, writeJSONAtomic } from "./storage";

const file = () => patroFile("events.json");
const leaveFile = () => patroFile("leave.json");

function load(): MyEvent[] {
  try {
    const f = file();
    return f.exists ? readMyEvents(f.textSync()) : [];
  } catch {
    return [];
  }
}

let events: MyEvent[] | null = null;
const listeners = new Set<() => void>();
const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
const current = () => (events ??= load());

/** The reader's events, sorted; the screen redraws when they change. */
export function useMyEvents(): MyEvent[] {
  return useSyncExternalStore(subscribe, current, current);
}

/** Replaces the list, saves it, and has the receiver set the next reminder. */
export function setMyEvents(next: MyEvent[]): boolean {
  try {
    writeJSONAtomic(file(), JSON.parse(serializeMyEvents(next)));
  } catch {
    return false;
  }
  events = readMyEvents(serializeMyEvents(next));
  for (const l of listeners) l();
  // The widget's receiver reads events.json and sets the next reminder alarm.
  reloadWidget();
  return true;
}

export function addEvents(list: MyEvent[]) {
  const r = mergeEvents(current(), list);
  setMyEvents(r.events);
  return r;
}

export function savedLeave(): LeaveSettings | null {
  const raw = readJSON<unknown>(leaveFile());
  return raw ? readLeave(JSON.stringify(raw)) : null;
}

export function saveLeave(s: LeaveSettings | null): void {
  try {
    if (s) writeJSONAtomic(leaveFile(), s);
    else if (leaveFile().exists) leaveFile().delete();
  } catch {
    // Kept until the app closes.
  }
}

/** The calendar's whole window, for reading a file's repeats. */
function calWindow(): { from: string; to: string } {
  const first = range.years[String(range.first_year)][0].start_ad;
  const last = range.years[String(range.last_year)].at(-1)!;
  const to = new Date(Date.parse(last.start_ad) + (last.days - 1) * 86_400_000).toISOString().slice(0, 10);
  return { from: first, to };
}

/** What a file held: its events, and the lines of a .csv's rows it could not read. */
export interface FileEvents {
  events: MyEvent[];
  bad: number[];
}

/**
 * Reads an .ics or a .csv of events (@patro/core's csv.ts, the same format as
 * 400bc.com/ics): a file the app was opened with (Open with Patro, from
 * Files, Gmail or WhatsApp; a content:// address from the intent) or one
 * picked in the app. Null when it cannot be read or holds no event.
 */
export async function readEventsFrom(uri: string, name = "", provisional = ""): Promise<FileEvents | null> {
  try {
    const f = new File(uri);
    if (f.size > 5 * 1024 * 1024) return null;
    const text = await f.text();
    if (/BEGIN:VEVENT/i.test(text) && !/\.(csv|tsv)$/i.test(name)) {
      const r = parseIcs(text, { ...calWindow(), max: 3000 });
      return r.events.length ? { events: r.events.map((e) => ({ ...e, imported: true })), bad: [] } : null;
    }
    const today = todayBS(range);
    const rows = parseEventsCsv(text, [range.month_names.ne, range.month_names.en], today?.year);
    const r = csvEvents(range, rows.events, provisional);
    const bad = [...r.bad, ...rows.problems.map((p) => p.line)].sort((a, b) => a - b);
    return r.events.length ? { events: r.events, bad } : null;
  } catch {
    return null;
  }
}

/** Has the reader pick an .ics or .csv file; null when they cancel. */
export async function pickEventsFile(provisional: string): Promise<FileEvents | null | "cancelled"> {
  const r = await getDocumentAsync({ type: ["text/calendar", "text/csv", "text/comma-separated-values", "application/csv", "text/plain", "application/octet-stream"], copyToCacheDirectory: true });
  if (r.canceled || !r.assets?.[0]) return "cancelled";
  const a = r.assets[0];
  return readEventsFrom(a.uri, a.name, provisional);
}

const PROVISIONAL = {
  en: "Provisional date: this year's calendar is not published yet.",
  ne: "अनुमानित मिति: यो वर्षको पात्रो अझै प्रकाशित भएको छैन।",
};

/**
 * Asks before adding a file's events (nothing is added unless the reader
 * says so), naming the .csv rows left out; when none could be read, says
 * what a .csv needs and offers the full format on 400bc.com/ics.
 */
export function offerEvents(found: FileEvents | null, lang: "ne" | "en", onAdded?: () => void): void {
  const en = lang === "en";
  const digits = (n: number) => (en ? String(n) : String(n).replace(/\d/g, (d) => "०१२३४५६७८९"[Number(d)]));
  if (!found) {
    Alert.alert(
      en ? "No events could be read from this file." : "यो फाइलबाट कुनै कार्यक्रम पढ्न सकिएन।",
      en
        ? "An .ics from a calendar app works, or a .csv with a title and a BS date on each row:\n\ntitle,start,end,time,end_time,note,leave,yearly\nOffice day,2083/09/15,,,,,,"
        : "क्यालेन्डर एपको .ics, वा हरेक पङ्क्तिमा शीर्षक र वि.सं. मिति भएको .csv चल्छ:\n\ntitle,start,end,time,end_time,note,leave,yearly\nकार्यालय दिवस,2083/09/15,,,,,,",
      [
        { text: en ? "OK" : "ठीक छ", style: "cancel" },
        { text: en ? "See the format" : "ढाँचा हेर्नुहोस्", onPress: () => void Linking.openURL(`https://400bc.com/ics${en ? "/en" : ""}`) },
      ],
    );
    return;
  }
  const n = found.events.length;
  const lines = found.bad.slice(0, 10).map(digits).join(", ") + (found.bad.length > 10 ? "…" : "");
  const left = found.bad.length
    ? en
      ? `\n\nRows left out (lines ${lines}): each needs a title and a BS date in the calendar.`
      : `\n\nछोडिएका पङ्क्ति (${lines}): हरेकमा शीर्षक र पात्रोमा भएको वि.सं. मिति चाहिन्छ।`
    : "";
  Alert.alert(en ? `Add ${n} events?` : `${digits(n)} कार्यक्रम थप्ने?`, (en ? "They are kept on this phone only." : "यी यही फोनमा मात्र राखिन्छन्।") + left, [
    { text: en ? "Not now" : "अहिले होइन", style: "cancel" },
    {
      text: en ? "Add" : "थप्नुहोस्",
      onPress: () => {
        addEvents(found.events);
        onAdded?.();
      },
    },
  ]);
}

/** Has the reader pick an .ics or .csv, then asks before adding its events. */
export async function importEvents(lang: "ne" | "en", onAdded?: () => void): Promise<void> {
  try {
    const found = await pickEventsFile(PROVISIONAL[lang]);
    if (found !== "cancelled") offerEvents(found, lang, onAdded);
  } catch {
    offerEvents(null, lang);
  }
}

/** A file the app was opened with, in the reader's language. */
export async function openedFile(uri: string, lang: "ne" | "en"): Promise<void> {
  offerEvents(await readEventsFrom(uri, decodeURIComponent(uri.split("/").pop() ?? ""), PROVISIONAL[lang]), lang);
}

/**
 * Shares the events as a 400bc.com link (the events after the #, never sent to
 * a server), with a line that says what it is. A colleague opens it on the
 * site and adds them, or gets the .ics file there.
 */
export async function shareEvents(list: MyEvent[], lang: "ne" | "en"): Promise<void> {
  const url = `https://400bc.com/ics${lang === "en" ? "/en" : ""}#${packEvents(list)}`;
  const text =
    lang === "en"
      ? "Events in Nepali (BS) dates. Open the link to add them to your calendar:"
      : "वि.सं. मितिमा कार्यक्रम। क्यालेन्डरमा थप्न लिंक खोल्नुहोस्:";
  await Share.share(Platform.OS === "ios" ? { message: text, url } : { message: `${text}\n${url}` });
}

// ─── Voice ───
// Android's own speech input (RecognizerIntent), through modules/patro-widget:
// the phone's speech service turns speech into text, and the app gets only
// the text. No microphone permission: the speech app holds it.
const native = requireOptionalNativeModule<{ listen(lang: string, prompt: string): Promise<string | null> }>("PatroWidget");

export const canSpeak = Platform.OS === "android" && !!native?.listen;

/** The words spoken, "" when nothing was heard, or null when the phone has no speech input. */
export async function listen(lang: "ne" | "en"): Promise<string | null> {
  if (!native?.listen) return null;
  try {
    const text = await native.listen(lang === "ne" ? "ne-NP" : "en-IN", lang === "ne" ? "के र कहिले भन्नुहोस्" : "Say what it is and when");
    return text === "unavailable" ? null : (text ?? "");
  } catch {
    return null;
  }
}
