// Command patro-gen writes the static data every patro client reads.
//
// It is the only program that imports bsdate and festivals. The web, the app
// and the widgets never convert dates or hold a month-length table: they look
// days up in what this writes (.arch/0001 §3, D2). The output is committed and
// CI regenerates it and fails on any difference, so nobody edits it by hand.
//
// Output, under -out (default "data"):
//
//	range.json          every BS month 1992-2090: its AD start date and length
//	events/<year>.json  tithi, festival text and holiday flag, per covered year
//	festivals.json      each major festival's days, per covered year (web pages)
//	saait.json          the published wedding and bratabandha days, per year (web pages)
//	manifest.json       the two above with their sha256, for app updates
//	golden/days.json    every AD day in the range and its BS date, for tests
//	ics/holidays.ics    public holidays, for calendar subscriptions
//	ics/festivals.ics   every day with festival text
//
// Every file is deterministic: the same inputs give the same bytes. Only the
// manifest's revision also depends on the manifest it replaces.
package main

import (
	"encoding/json"
	"flag"
	"fmt"
	"os"
	"path/filepath"
	"strconv"
	"sync"
	"time"

	"github.com/binodta/patro/bsdate"
	"github.com/binodta/patro/festivals"
	"github.com/binodta/patro/nepalsambat"
	"github.com/binodta/patro/tibetan"
)

// schema versions the JSON shapes. A client refuses a schema it does not know.
const schema = 1

func main() {
	out := flag.String("out", "data", "directory to write the generated files into")
	flag.Parse()
	if err := run(*out); err != nil {
		fmt.Fprintln(os.Stderr, "patro-gen:", err)
		os.Exit(1)
	}
}

func run(out string) error {
	if err := festivals.Check(); err != nil {
		return err
	}
	if err := festivals.CheckSaait(); err != nil {
		return err
	}
	if _, err := nepalSambatDays(); err != nil {
		return err
	}
	old, err := readManifest(out)
	if err != nil {
		return err
	}
	m := manifestFile{Schema: schema}
	if err := m.writeData(out, "range.json", buildRange()); err != nil {
		return err
	}
	for _, year := range festivals.Years() {
		if err := m.writeData(out, "events/"+strconv.Itoa(year)+".json", buildEvents(year)); err != nil {
			return err
		}
	}
	if err := writeJSON(filepath.Join(out, "festivals.json"), buildFestivals()); err != nil {
		return err
	}
	if err := writeJSON(filepath.Join(out, "saait.json"), buildSaait()); err != nil {
		return err
	}
	m.seal(old)
	if err := writeJSON(filepath.Join(out, "manifest.json"), m); err != nil {
		return err
	}
	if err := writeJSON(filepath.Join(out, "golden", "days.json"), buildGolden()); err != nil {
		return err
	}
	if err := writeFile(filepath.Join(out, "ics", "holidays.ics"), buildICS(holidaysCalendar)); err != nil {
		return err
	}
	return writeFile(filepath.Join(out, "ics", "festivals.ics"), buildICS(festivalsCalendar))
}

// rangeFile is range.json. Month names are here so no client keeps its own
// list, and provisional_from lets a client label a projected year.
type rangeFile struct {
	Schema          int                     `json:"schema"`
	FirstYear       int                     `json:"first_year"`
	LastYear        int                     `json:"last_year"`
	ProvisionalFrom int                     `json:"provisional_from"`
	MonthNames      monthNames              `json:"month_names"`
	Years           map[string][]rangeMonth `json:"years"`
}

type monthNames struct {
	Ne []string `json:"ne"`
	En []string `json:"en"`
}

// rangeMonth is one BS month. A client finds today's month as the last one
// whose start_ad is on or before the Nepal day, then takes the difference in
// days: plain date arithmetic, no BS knowledge.
type rangeMonth struct {
	Month   int    `json:"m"`
	StartAD string `json:"start_ad"`
	Days    int    `json:"days"`
}

func buildRange() rangeFile {
	r := rangeFile{
		Schema:    schema,
		FirstYear: bsdate.FirstYear,
		LastYear:  bsdate.LastYear,
		Years:     map[string][]rangeMonth{},
	}
	for m := bsdate.Baishakh; m <= bsdate.Chaitra; m++ {
		r.MonthNames.Ne = append(r.MonthNames.Ne, bsdate.NepaliName(m))
		r.MonthNames.En = append(r.MonthNames.En, bsdate.EnglishName(m))
	}
	for year := bsdate.FirstYear; year <= bsdate.LastYear; year++ {
		if r.ProvisionalFrom == 0 && bsdate.Provisional(year) {
			r.ProvisionalFrom = year
		}
		months := make([]rangeMonth, 0, 12)
		for month := 1; month <= 12; month++ {
			start, _ := bsdate.ToGregorian(bsdate.Date{Year: year, Month: month, Day: 1})
			months = append(months, rangeMonth{
				Month:   month,
				StartAD: start.Format(time.DateOnly),
				Days:    bsdate.DaysInMonth(year, month),
			})
		}
		r.Years[strconv.Itoa(year)] = months
	}
	return r
}

// eventsFile is events/<year>.json, keyed "<month>-<day>". The strings are the
// source's own, passed through verbatim.
type eventsFile struct {
	Schema int `json:"schema"`
	Year   int `json:"year"`
	// OfficialHolidays is true when holiday comes from the government's list,
	// so it is exact on Saturdays too (.arch/0002).
	OfficialHolidays bool                `json:"official_holidays,omitempty"`
	Days             map[string]eventDay `json:"days"`
	// TibetanYears names each Tibetan year the days' "tibetan" dates are in,
	// keyed by its number (2153 for the year from Losar 2026; .arch/0017).
	TibetanYears map[string]tibetanYear `json:"tibetan_years,omitempty"`
}

// tibetanDay is a day's Tibetan (Phugpa) date: year number, month and day,
// with lm on the first of two months that share a number and ld on the first
// of two days that do. Short keys: it is on every day.
type tibetanDay struct {
	Y  int  `json:"y"`
	M  int  `json:"m"`
	D  int  `json:"d"`
	LM bool `json:"lm,omitempty"`
	LD bool `json:"ld,omitempty"`
}

// tibetanName is a name in the sixty cycle, a year's or a month's.
type tibetanName struct {
	Element string `json:"element"` // wood, fire, earth, iron, water
	Gender  string `json:"gender"`  // male, female
	Animal  string `json:"animal"`  // mouse ... pig
}

// tibetanYear is a Tibetan year's name, and its twelve months' (Janson,
// appendix E.2; a leap month shares its number's).
type tibetanYear struct {
	tibetanName
	Months []tibetanName `json:"months"`
}

func genderOf(male bool) string {
	if male {
		return "male"
	}
	return "female"
}

var (
	tibetanElements = []string{"wood", "fire", "earth", "iron", "water"}
	tibetanAnimals  = []string{"mouse", "ox", "tiger", "rabbit", "dragon", "snake", "horse", "sheep", "monkey", "bird", "dog", "pig"}
)

type eventDay struct {
	Tithi    string `json:"tithi,omitempty"`
	Festival string `json:"festival,omitempty"`
	// Holiday is a public holiday for everyone. Without an official list it is
	// the source's red-day flag, which is set on every Saturday as well, so on
	// a Saturday it does not say whether the festival is a public holiday.
	Holiday bool `json:"holiday,omitempty"`
	// HolidayScope is who a partial holiday is off for: valley, women,
	// community, region, education or disability.
	HolidayScope string `json:"holiday_scope,omitempty"`
	// DayOff is a weekly day off besides Saturday: Sundays from 2082-12-23,
	// when government offices and schools close. Printed red; not a holiday.
	DayOff bool `json:"day_off,omitempty"`
	// Tibetan is the day's date in the Tibetan (Phugpa) calendar.
	Tibetan *tibetanDay `json:"tibetan,omitempty"`
	// NS is the day's Nepal Sambat date, the published tithi renamed.
	NS *nsDay `json:"ns,omitempty"`
}

// nsDay is a day's Nepal Sambat date (.arch/0017): year, month 1 कछला to 12
// कौला, a on the leap month अनला (m is then the month after it), and t the
// tithi, 1-15 in the waxing half (15 the full moon) and 16-30 in the waning
// (30 the new moon). Short keys: it is on every day.
type nsDay struct {
	Y int  `json:"y"`
	M int  `json:"m"`
	A bool `json:"a,omitempty"`
	T int  `json:"t"`
}

// nepalSambatDays names every day of the festival window in Nepal Sambat,
// once: a lunar month is only known whole, so years are not named apart.
var nepalSambatDays = sync.OnceValues(func() (map[bsdate.Date]nepalsambat.Date, error) {
	var days []nepalsambat.Day
	for _, y := range festivals.Years() {
		for m := 1; m <= 12; m++ {
			month, _ := festivals.Month(y, m)
			for d := 1; d <= bsdate.DaysInMonth(y, m); d++ {
				days = append(days, nepalsambat.Day{BS: bsdate.Date{Year: y, Month: m, Day: d}, Tithi: month[d].Tithi})
			}
		}
	}
	named, err := nepalsambat.Name(days)
	if err != nil {
		return nil, err
	}
	out := make(map[bsdate.Date]nepalsambat.Date, len(days))
	for i, d := range days {
		out[d.BS] = named[i]
	}
	return out, nil
})

func buildEvents(year int) eventsFile {
	f := eventsFile{Schema: schema, Year: year, OfficialHolidays: festivals.HasOfficialHolidays(year), Days: map[string]eventDay{}}
	for month := 1; month <= 12; month++ {
		days, _ := festivals.Month(year, month)
		for day, d := range days {
			key := strconv.Itoa(month) + "-" + strconv.Itoa(day)
			f.Days[key] = eventDay{Tithi: d.Tithi, Festival: d.Name, Holiday: d.Holiday, HolidayScope: d.Scope, DayOff: d.DayOff}
		}
	}
	addTibetan(&f)
	ns, _ := nepalSambatDays() // run checked the error
	for key, e := range f.Days {
		var month, day int
		fmt.Sscanf(key, "%d-%d", &month, &day)
		if d, ok := ns[bsdate.Date{Year: year, Month: month, Day: day}]; ok {
			e.NS = &nsDay{Y: d.Year, M: d.Month, A: d.Anala, T: d.Tithi}
			f.Days[key] = e
		}
	}
	return f
}

// addTibetan puts each day's Tibetan date into its events, and names the
// Tibetan years they fall in.
func addTibetan(f *eventsFile) {
	f.TibetanYears = map[string]tibetanYear{}
	for month := 1; month <= 12; month++ {
		for day := 1; day <= bsdate.DaysInMonth(f.Year, month); day++ {
			ad, ok := bsdate.ToGregorian(bsdate.Date{Year: f.Year, Month: month, Day: day})
			if !ok {
				continue
			}
			t := tibetan.FromJD(ad.Unix()/86400 + 2440588)
			key := strconv.Itoa(month) + "-" + strconv.Itoa(day)
			e := f.Days[key]
			e.Tibetan = &tibetanDay{Y: t.Number(), M: t.Month, D: t.Day, LM: t.LeapMonth, LD: t.LeapDay}
			f.Days[key] = e
			key = strconv.Itoa(t.Number())
			if _, done := f.TibetanYears[key]; done {
				continue
			}
			y := tibetanYear{tibetanName: tibetanName{
				Element: tibetanElements[t.Element()-1], Gender: genderOf(t.Male()), Animal: tibetanAnimals[t.Animal()-1],
			}}
			for m := 1; m <= 12; m++ {
				mo := tibetan.Date{Year: t.Year, Month: m}
				y.Months = append(y.Months, tibetanName{
					Element: tibetanElements[mo.MonthElement()-1], Gender: genderOf(mo.MonthMale()), Animal: tibetanAnimals[mo.MonthAnimal()-1],
				})
			}
			f.TibetanYears[key] = y
		}
	}
}

// festivalsFile is festivals.json: the major festivals (festivals.Majors)
// and, per covered year, each part's [month, day], or null where that year's
// text does not name it. Only the web reads it, at build time.
type festivalsFile struct {
	Schema    int             `json:"schema"`
	Festivals []festivalEntry `json:"festivals"`
}

type festivalEntry struct {
	Slug  string             `json:"slug"`
	En    string             `json:"en"`
	Ne    string             `json:"ne"`
	Main  int                `json:"main"`
	Parts []festivalPart     `json:"parts"`
	Years map[string][][]int `json:"years"`
}

type festivalPart struct {
	En string `json:"en"`
	Ne string `json:"ne"`
}

func buildFestivals() festivalsFile {
	f := festivalsFile{Schema: schema}
	for _, major := range festivals.Majors {
		e := festivalEntry{Slug: major.Slug, En: major.En, Ne: major.Ne, Main: major.Main, Years: map[string][][]int{}}
		for _, p := range major.Parts {
			e.Parts = append(e.Parts, festivalPart{En: p.En, Ne: p.Ne})
		}
		for _, year := range festivals.Years() {
			dates := major.Dates(year)
			if !dates[major.Main].OK {
				continue
			}
			days := make([][]int, len(dates))
			for i, d := range dates {
				if d.OK {
					days[i] = []int{d.Month, d.Day}
				}
			}
			e.Years[strconv.Itoa(year)] = days
		}
		f.Festivals = append(f.Festivals, e)
	}
	return f
}

// saaitFile is saait.json: per BS year, each kind's days as [month, day], in
// date order (.arch/0025). Only the web reads it, at build time.
type saaitFile struct {
	Schema int                  `json:"schema"`
	Years  map[string]saaitYear `json:"years"`
}

type saaitYear struct {
	Marriage    [][2]int `json:"marriage"`
	Bratabandha [][2]int `json:"bratabandha"`
}

func buildSaait() saaitFile {
	f := saaitFile{Schema: schema, Years: map[string]saaitYear{}}
	pairs := func(days []bsdate.Date) [][2]int {
		out := [][2]int{}
		for _, d := range days {
			out = append(out, [2]int{d.Month, d.Day})
		}
		return out
	}
	for _, year := range festivals.SaaitYears() {
		s, _ := festivals.SaaitFor(year)
		f.Years[strconv.Itoa(year)] = saaitYear{Marriage: pairs(s.Marriage), Bratabandha: pairs(s.Bratabandha)}
	}
	return f
}

// buildGolden maps every AD day in the range to its BS date. Each client's
// lookup is tested against it, so a client that disagrees with the engine
// fails its own tests.
func buildGolden() map[string][3]int {
	days := map[string][3]int{}
	first, _ := bsdate.ToGregorian(bsdate.Date{Year: bsdate.FirstYear, Month: 1, Day: 1})
	for t := first; ; t = t.AddDate(0, 0, 1) {
		d, ok := bsdate.FromGregorian(t)
		if !ok {
			return days
		}
		days[t.Format(time.DateOnly)] = [3]int{d.Year, d.Month, d.Day}
	}
}

func writeJSON(path string, v any) error {
	raw, err := encodeJSON(path, v)
	if err != nil {
		return err
	}
	return writeFile(path, raw)
}

func encodeJSON(path string, v any) ([]byte, error) {
	raw, err := json.Marshal(v)
	if err != nil {
		return nil, fmt.Errorf("encode %s: %w", path, err)
	}
	return append(raw, '\n'), nil
}

func writeFile(path string, data []byte) error {
	if err := os.MkdirAll(filepath.Dir(path), 0o755); err != nil {
		return err
	}
	return os.WriteFile(path, data, 0o644)
}
