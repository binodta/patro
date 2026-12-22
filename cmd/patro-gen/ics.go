package main

// ics.go writes the iCalendar feeds people subscribe to in Google, Apple and
// Outlook. UIDs are derived from the BS date, so regenerating a feed never
// duplicates an event in a subscriber's calendar.

import (
	"strings"
	"time"

	"github.com/binodta/patro/bsdate"
	"github.com/binodta/patro/festivals"
)

// icsFirstYear is the first BS year the feeds carry. The festival data goes
// back to BS 2075 for the day pages, but a subscription is for days ahead, and
// seven past years would only make every subscriber's calendar slower.
const icsFirstYear = 2082

// calendarKind says which days a feed carries.
type calendarKind struct {
	slug string // part of every UID, so the two feeds never share one
	name string // what a calendar app shows for the subscription
	// include reports whether a day belongs in the feed. weekday is the day's
	// AD weekday.
	include func(year int, d festivals.Day, weekday time.Weekday) bool
}

var (
	// In a year with the official list, Holiday is exact, so every national
	// holiday is in, Saturdays included. Without one, the source flags every
	// Saturday as a holiday, so a Saturday is left out: it is a day off
	// regardless, and the flag cannot tell a Saturday public holiday from a
	// Saturday festival. The day is still in the festivals feed.
	holidaysCalendar = calendarKind{
		slug: "holiday",
		name: "नेपाली सार्वजनिक बिदा · Nepal public holidays",
		include: func(year int, d festivals.Day, weekday time.Weekday) bool {
			if festivals.HasOfficialHolidays(year) {
				return d.Holiday && d.Name != ""
			}
			return d.Holiday && weekday != time.Saturday && d.Name != ""
		},
	}
	festivalsCalendar = calendarKind{
		slug: "festival",
		name: "नेपाली चाडपर्व · Nepali festivals",
		include: func(_ int, d festivals.Day, _ time.Weekday) bool {
			return d.Name != ""
		},
	}
)

// buildICS writes one all-day VEVENT per included day, in calendar order.
func buildICS(kind calendarKind) []byte {
	var b strings.Builder
	line := func(s string) { b.WriteString(fold(s)) }
	line("BEGIN:VCALENDAR")
	line("VERSION:2.0")
	line("PRODID:-//400bc.com//patro//NE")
	line("CALSCALE:GREGORIAN")
	line("METHOD:PUBLISH")
	line("X-WR-CALNAME:" + escapeText(kind.name))
	line("X-WR-TIMEZONE:Asia/Kathmandu")
	for _, year := range festivals.Years() {
		if year < icsFirstYear {
			continue
		}
		for month := 1; month <= 12; month++ {
			for day := 1; day <= bsdate.DaysInMonth(year, month); day++ {
				d, _ := festivals.For(year, month, day)
				bs := bsdate.Date{Year: year, Month: month, Day: day}
				ad, ok := bsdate.ToGregorian(bs)
				if !ok || !kind.include(year, d, ad.Weekday()) {
					continue
				}
				writeEvent(line, kind, bs, ad, d)
			}
		}
	}
	line("END:VCALENDAR")
	return []byte(b.String())
}

func writeEvent(line func(string), kind calendarKind, bs bsdate.Date, ad time.Time, d festivals.Day) {
	date := ad.Format("20060102")
	line("BEGIN:VEVENT")
	line("UID:" + strings.ReplaceAll(bs.String(), "/", "-") + "-" + kind.slug + "@400bc.com")
	// DTSTAMP is required. The event's own date keeps the output deterministic,
	// which the CI drift check depends on.
	line("DTSTAMP:" + date + "T000000Z")
	line("DTSTART;VALUE=DATE:" + date)
	line("DTEND;VALUE=DATE:" + ad.AddDate(0, 0, 1).Format("20060102"))
	line("SUMMARY:" + escapeText(d.Name))
	description := bs.NepaliString()
	if d.Tithi != "" {
		description = d.Tithi + ", " + description
	}
	line("DESCRIPTION:" + escapeText(description))
	line("TRANSP:TRANSPARENT")
	line("END:VEVENT")
}

// escapeText escapes a TEXT value (RFC 5545 §3.3.11).
func escapeText(s string) string {
	return strings.NewReplacer(`\`, `\\`, ";", `\;`, ",", `\,`, "\n", `\n`).Replace(s)
}

// fold ends a content line with CRLF, folding it so no physical line exceeds 75
// octets (RFC 5545 §3.1). It splits only between runes: Devanagari is three
// bytes a character, and a split inside one corrupts the text.
func fold(s string) string {
	var b strings.Builder
	width := 0
	for _, r := range s {
		size := len(string(r))
		if width+size > 75 {
			b.WriteString("\r\n ")
			width = 1 // the leading space counts toward the next line
		}
		b.WriteRune(r)
		width += size
	}
	b.WriteString("\r\n")
	return b.String()
}
