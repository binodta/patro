/**
 * The reader's own events in the app (.arch/0024): kept in
 * <document>/patro/events.json, the same format as the web's localStorage
 * (@patro/core's myevents.ts), which the widget's receiver also reads to post
 * reminders the day before (Reminders.kt). Nothing here uses the network.
 */
import {
  mergeEvents,
  packEvents,
  parseIcs,
  readLeave,
  readMyEvents,
  serializeMyEvents,
  type LeaveSettings,
  type MyEvent,
} from "@patro/core";
import { File } from "expo-file-system";
import { requireOptionalNativeModule } from "expo";
import { useSyncExternalStore } from "react";
import { Platform, Share } from "react-native";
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

/**
 * Reads an .ics file the app was opened with (Open with Patro, from Files,
 * Gmail or WhatsApp): a content:// address from the intent. Null when it
 * cannot be read or holds no event.
 */
export async function readIcsFrom(uri: string): Promise<MyEvent[] | null> {
  try {
    const text = await new File(uri).text();
    if (!/BEGIN:VEVENT/i.test(text) || text.length > 5 * 1024 * 1024) return null;
    const r = parseIcs(text, { ...calWindow(), max: 3000 });
    return r.events.length ? r.events.map((e) => ({ ...e, imported: true })) : null;
  } catch {
    return null;
  }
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
