/**
 * A reader's events as a spreadsheet saves them (.csv), for /ics's import
 * (.arch/0024). One event a row, dates in BS, the way the form takes them:
 *
 *   title,start,end,time,end_time,note,leave,yearly
 *   Office annual day,2083/09/15,,,,,,
 *   Dashain leave,2083/06/20,2083/06/24,,,,yes,
 *   Board meeting,15 Poush 2083,,10:00,11:00,Room 2,,
 *   Ama's birthday,2083/10/05,,,,,,yes
 *
 * Only title and start are needed. With a header row the columns may come in
 * any order and some may be left out; the header names may also be Nepali or
 * common English words (date, from, to, description). Without one, the
 * columns are read in the order above. Commas, semicolons or tabs separate
 * them; a cell with one of those, or a line break, goes in double quotes.
 *
 * This reads the text only: whether a day exists is for the calendar's data
 * to say (convertBSInput), as with a typed date.
 */
import { isProvisional, monthInfo, toAD, type RangeFile } from "./calendar";
import { type MyEvent } from "./myevents";
import { parseTypedBS, type TypedBS } from "./typed";

export const CSV_COLUMNS = ["title", "start", "end", "time", "end_time", "note", "leave", "yearly"] as const;
type Column = (typeof CSV_COLUMNS)[number];

/** A sample file: the header and one row of each kind. */
export const CSV_TEMPLATE =
  "title,start,end,time,end_time,note,leave,yearly\r\n" +
  "Office annual day,2083/09/15,,,,,,\r\n" +
  "Dashain leave,2083/06/20,2083/06/24,,,,yes,\r\n" +
  "Board meeting,15 Poush 2083,,10:00,11:00,Room 2,,\r\n" +
  "Ama's birthday,2083/10/05,,,,,,yes\r\n";

/** The most rows read from one file. */
export const CSV_MAX_ROWS = 3000;

export interface CsvEvent {
  /** The row's line in the file, from 1, for messages. */
  line: number;
  title: string;
  start: TypedBS;
  end?: TypedBS;
  time?: string;
  endTime?: string;
  note?: string;
  leave: boolean;
  yearly: boolean;
}

export type CsvProblem = "no-title" | "no-date" | "bad-date" | "bad-end" | "bad-time";

export interface CsvResult {
  events: CsvEvent[];
  /** Rows left out, each with its line and why. */
  problems: { line: number; problem: CsvProblem }[];
  /** Rows past CSV_MAX_ROWS, not read. */
  truncated: boolean;
}

/** Each column's names in a header row, lower case, spaces and _ removed. */
const HEADERS: Record<Column, string[]> = {
  title: ["title", "what", "name", "event", "subject", "summary", "शीर्षक", "नाम", "कार्यक्रम", "के"],
  start: ["start", "date", "startdate", "from", "day", "bsdate", "मिति", "सुरु", "सुरुमिति", "देखि"],
  end: ["end", "enddate", "to", "until", "lastday", "अन्त्य", "अन्तिमदिन", "सम्म"],
  time: ["time", "starttime", "समय", "सुरुसमय"],
  end_time: ["endtime", "untiltime", "totime", "अन्त्यसमय"],
  note: ["note", "notes", "description", "details", "location", "टिप्पणी", "विवरण"],
  leave: ["leave", "bida", "बिदा", "छुट्टी"],
  yearly: ["yearly", "everyyear", "repeat", "annual", "हरेकवर्ष", "वार्षिक"],
};

const toAscii = (s: string) => s.replace(/[०-९]/g, (d) => String(d.charCodeAt(0) - 0x0966));
const key = (s: string) => s.toLowerCase().replace(/[\s_\-.()]/g, "");
const yes = (s: string) => /^(y|yes|true|1|x|✓|✔|हो|छ|हुन्छ)$/i.test(s.trim());

/** The cells of each row, with the line each row starts on. */
export function splitCsv(text: string): { line: number; cells: string[] }[] {
  const s = text.replace(/^\uFEFF/, "");
  const first = s.slice(0, s.search(/\r?\n|$/));
  // The separator the first line uses most, outside quotes: a comma unless it says otherwise.
  const bare = first.replace(/"[^"]*"/g, "");
  const count = (c: string) => bare.split(c).length - 1;
  const sep = [",", ";", "\t"].reduce((a, b) => (count(b) > count(a) ? b : a), ",");
  const rows: { line: number; cells: string[] }[] = [];
  let cells: string[] = [];
  let cell = "";
  let quoted = false;
  let line = 1;
  let rowLine = 1;
  for (let i = 0; i < s.length; i++) {
    const ch = s[i];
    if (quoted) {
      if (ch === '"' && s[i + 1] === '"') {
        cell += '"';
        i++;
      } else if (ch === '"') quoted = false;
      else {
        if (ch === "\n") line++;
        cell += ch;
      }
    } else if (ch === '"' && cell.trim() === "") {
      cell = "";
      quoted = true;
    } else if (ch === sep) {
      cells.push(cell);
      cell = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && s[i + 1] === "\n") i++;
      cells.push(cell);
      rows.push({ line: rowLine, cells });
      cells = [];
      cell = "";
      line++;
      rowLine = line;
    } else cell += ch;
  }
  if (cell !== "" || cells.length) {
    cells.push(cell);
    rows.push({ line: rowLine, cells });
  }
  return rows.map((r) => ({ line: r.line, cells: r.cells.map((c) => c.trim()) })).filter((r) => r.cells.some(Boolean));
}

/** The column of each cell, from a header row; null when the row is not one. */
function headerOf(cells: string[]): (Column | null)[] | null {
  const cols = cells.map((c) => {
    const k = key(c);
    return (CSV_COLUMNS.find((col) => HEADERS[col].includes(k)) ?? null) as Column | null;
  });
  return cols.includes("title") || cols.includes("start") ? cols : null;
}

const timeOf = (s: string): string | null | undefined => {
  const t = toAscii(s.trim());
  if (!t) return undefined;
  // "9:30", "09:30", "14:00"; "2:30 pm" too.
  const m = /^(\d{1,2})[:.](\d{2})(?:\s*([ap])\.?m\.?)?$/i.exec(t);
  if (!m) return null;
  let h = Number(m[1]);
  const min = Number(m[2]);
  if (m[3]) {
    if (h < 1 || h > 12) return null;
    h = (h % 12) + (m[3].toLowerCase() === "p" ? 12 : 0);
  }
  if (h > 23 || min > 59) return null;
  return `${String(h).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
};

/**
 * Reads a .csv of events. `names` are range.json's month names (ne and en);
 * `year` is used for a date typed without one.
 */
export function parseEventsCsv(text: string, names: string[][], year?: number): CsvResult {
  const rows = splitCsv(text);
  const out: CsvResult = { events: [], problems: [], truncated: false };
  if (!rows.length) return out;
  const header = headerOf(rows[0].cells);
  const cols: (Column | null)[] = header ?? [...CSV_COLUMNS];
  const body = header ? rows.slice(1) : rows;
  if (body.length > CSV_MAX_ROWS) out.truncated = true;
  for (const { line, cells } of body.slice(0, CSV_MAX_ROWS)) {
    const get = (c: Column) => {
      const i = cols.indexOf(c);
      return i >= 0 ? (cells[i] ?? "") : "";
    };
    const fail = (problem: CsvProblem) => out.problems.push({ line, problem });
    const title = get("title").replace(/\s+/g, " ").slice(0, 200);
    if (!title) {
      fail("no-title");
      continue;
    }
    if (!get("start")) {
      fail("no-date");
      continue;
    }
    const start = parseTypedBS(get("start"), names, year);
    if (!start) {
      fail("bad-date");
      continue;
    }
    const ev: CsvEvent = { line, title, start, leave: yes(get("leave")), yearly: yes(get("yearly")) };
    if (get("end")) {
      const end = parseTypedBS(get("end"), names, start.year);
      if (!end) {
        fail("bad-end");
        continue;
      }
      ev.end = end;
    }
    const time = timeOf(get("time"));
    const endTime = timeOf(get("end_time"));
    if (time === null || endTime === null || (endTime && !time)) {
      fail("bad-time");
      continue;
    }
    if (time) ev.time = time;
    if (time && endTime) ev.endTime = endTime;
    const note = get("note").slice(0, 500);
    if (note) ev.note = note;
    out.events.push(ev);
  }
  return out;
}

/** How many years a `yearly` row adds, as the form's "every year" does. */
export const CSV_YEARS = 10;

/** A short, stable id for a row: the same row in a file imported again replaces its event. */
function rowId(e: CsvEvent): string {
  const text = [e.title, e.start.year, e.start.month, e.start.day, e.end?.year, e.end?.month, e.end?.day, e.time, e.yearly].join("|");
  // FNV-1a, twice with different seeds: 64 bits, plenty for one person's events.
  let a = 0x811c9dc5;
  let b = 0x01000193 ^ 0x5bd1e995;
  for (let i = 0; i < text.length; i++) {
    const c = text.charCodeAt(i);
    a = Math.imul(a ^ c, 0x01000193);
    b = Math.imul(b ^ c, 0x01000193 + 0x100);
  }
  return (a >>> 0).toString(36) + (b >>> 0).toString(36);
}

/**
 * The events a file's rows make, as both clients' forms make them: one per
 * row, or for a `yearly` row one each year on the same BS day (the month's
 * last day where a year's month is shorter) for CSV_YEARS years, never past
 * the data. A year from BS 2085 gets `provisional` added to its note. Rows
 * whose days are not in the calendar, end before they start or run past a
 * year are left out, by line.
 */
export function csvEvents(range: RangeFile, rows: CsvEvent[], provisional: string): { events: MyEvent[]; bad: number[] } {
  const events: MyEvent[] = [];
  const bad: number[] = [];
  const noted = (year: number, ev: MyEvent): MyEvent =>
    isProvisional(range, year) ? { ...ev, description: [ev.description, provisional].filter(Boolean).join("\n") } : ev;
  for (const row of rows) {
    const s = toAD(range, row.start);
    const e = row.end ? toAD(range, row.end) : s;
    const days = s && e ? Math.round((Date.parse(e) - Date.parse(s)) / 86_400_000) : -1;
    if (!s || !e || days < 0 || days > 366) {
      bad.push(row.line);
      continue;
    }
    const base: MyEvent = { uid: "", title: row.title, start: s, end: e, imported: true };
    if (row.time) base.time = row.time;
    if (row.endTime) base.endTime = row.endTime;
    if (row.note) base.description = row.note;
    if (row.leave) base.leave = true;
    const id = `csv-${rowId(row)}@400bc.com`;
    if (!row.yearly) {
      events.push(noted(row.start.year, { ...base, uid: id }));
      continue;
    }
    for (let y = row.start.year; y < row.start.year + CSV_YEARS && y <= range.last_year; y++) {
      const m = monthInfo(range, y, row.start.month);
      if (!m) break;
      const start = toAD(range, { year: y, month: row.start.month, day: Math.min(row.start.day, m.days) })!;
      const end = new Date(Date.parse(start) + days * 86_400_000).toISOString().slice(0, 10);
      events.push(noted(y, { ...base, uid: `${y}-${id}`, start, end, series: id }));
    }
  }
  return { events, bad };
}
