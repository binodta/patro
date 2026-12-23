package main

import (
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"encoding/json"
	"os"
	"slices"
	"strings"
	"testing"
	"time"
	"unicode/utf8"

	"github.com/binodta/patro/festivals"
)

func TestRangeAnchors(t *testing.T) {
	r := buildRange()
	if r.ProvisionalFrom != 2085 {
		t.Errorf("provisional_from = %d, want 2085", r.ProvisionalFrom)
	}
	if len(r.Years) != 99 {
		t.Errorf("%d years, want 99 (BS 1992-2090)", len(r.Years))
	}
	cases := []struct {
		year  string
		month int
		start string
		days  int
	}{
		{"1992", 1, "1935-04-13", 31}, // the epoch
		{"2083", 9, "2026-12-16", 30}, // Poush 2083: 2026-12-22 is Poush 7
		{"2084", 1, "2027-04-14", 31},
	}
	for _, c := range cases {
		got := r.Years[c.year][c.month-1]
		if got.Month != c.month || got.StartAD != c.start || got.Days != c.days {
			t.Errorf("BS %s month %d = %+v, want start %s, %d days", c.year, c.month, got, c.start, c.days)
		}
	}
	if r.MonthNames.Ne[8] != "पुष" || r.MonthNames.En[8] != "Poush" {
		t.Errorf("month 9 names = %q/%q", r.MonthNames.Ne[8], r.MonthNames.En[8])
	}
}

func TestEventsPassThrough(t *testing.T) {
	f := buildEvents(2083)
	if got := f.Days["9-7"].Tithi; got != "त्रयोदशी" {
		t.Errorf("BS 2083 Poush 7 tithi = %q, want त्रयोदशी", got)
	}
	if d := f.Days["6-3"]; !d.Holiday || !strings.Contains(d.Festival, "संविधान दिवस") {
		t.Errorf("BS 2083 Ashwin 3 (Constitution Day) = %+v, want a holiday", d)
	}
}

func TestGoldenCoversTheRange(t *testing.T) {
	g := buildGolden()
	if got := g["2026-12-22"]; got != [3]int{2083, 9, 7} {
		t.Errorf("2026-12-22 = %v, want 2083-09-07", got)
	}
	if got := g["1935-04-13"]; got != [3]int{1992, 1, 1} {
		t.Errorf("1935-04-13 = %v, want the epoch 1992-01-01", got)
	}
	if _, ok := g["1935-04-12"]; ok {
		t.Error("the day before the epoch is in the golden set")
	}
	// 99 years of 365 or 366 days.
	if n := len(g); n < 99*365 || n > 99*366 {
		t.Errorf("golden has %d days", n)
	}
}

func TestHolidaysFeedSaturdays(t *testing.T) {
	ics := string(buildICS(holidaysCalendar))
	for _, block := range strings.Split(ics, "BEGIN:VEVENT")[1:] {
		i := strings.Index(block, "DTSTART;VALUE=DATE:")
		day, err := time.Parse("20060102", block[i+19:i+27])
		if err != nil {
			t.Fatalf("bad DTSTART in %q", block)
		}
		// BS 2082 has no official list, so its Saturdays are left out.
		if day.Weekday() == time.Saturday && strings.Contains(block, "UID:2082-") {
			t.Errorf("holiday feed has a BS 2082 Saturday: %s", day.Format(time.DateOnly))
		}
	}
	// Ghatasthapana, BS 2082 Ashwin 6 (Monday 2025-09-22), is a weekday
	// public holiday.
	if !strings.Contains(ics, "UID:2082-06-06-holiday@400bc.com") {
		t.Error("Ghatasthapana (BS 2082-06-06) is missing from the holiday feed")
	}
	// Janai Purnima, BS 2082 Shrawan 24, fell on Saturday 2025-08-09: it is
	// left out here and kept in the festivals feed.
	if strings.Contains(ics, "UID:2082-04-24-holiday@400bc.com") {
		t.Error("a Saturday (BS 2082-04-24) is in the holiday feed")
	}
	// BS 2083 has the official list: Constitution Day falls on Saturday
	// 2026-09-19 and is in; a plain Saturday (2083-01-05) and a partial
	// holiday (Teej, 2083-05-29) are not.
	if !strings.Contains(ics, "UID:2083-06-03-holiday@400bc.com") {
		t.Error("Constitution Day (BS 2083-06-03, a Saturday) is missing from the holiday feed")
	}
	for _, uid := range []string{"2083-01-05", "2083-05-29"} {
		if strings.Contains(ics, "UID:"+uid+"-holiday@400bc.com") {
			t.Errorf("BS %s is in the holiday feed but is not a national holiday", uid)
		}
	}
}

func TestICSLinesAreFoldedAndValid(t *testing.T) {
	for _, kind := range []calendarKind{holidaysCalendar, festivalsCalendar} {
		ics := buildICS(kind)
		if !utf8.Valid(ics) {
			t.Fatalf("%s feed is not valid UTF-8", kind.slug)
		}
		for _, line := range strings.Split(string(ics), "\r\n") {
			if len(line) > 75 {
				t.Errorf("%s feed has a %d-octet line: %q", kind.slug, len(line), line)
			}
		}
	}
}

func TestFoldRoundTrips(t *testing.T) {
	long := "SUMMARY:" + strings.Repeat("नववर्ष आरम्भ, ", 10)
	folded := fold(long)
	if got := strings.ReplaceAll(strings.TrimSuffix(folded, "\r\n"), "\r\n ", ""); got != long {
		t.Errorf("unfolding gave %q, want %q", got, long)
	}
}

func TestEscapeText(t *testing.T) {
	got := escapeText(`a, b; c\d`)
	if want := `a\, b\; c\\d`; got != want {
		t.Errorf("escapeText = %q, want %q", got, want)
	}
}

func TestOutputIsDeterministic(t *testing.T) {
	a, b := t.TempDir(), t.TempDir()
	if err := run(a); err != nil {
		t.Fatal(err)
	}
	if err := run(b); err != nil {
		t.Fatal(err)
	}
	for _, name := range []string{"range.json", "events/2083.json", "manifest.json", "golden/days.json", "ics/holidays.ics", "ics/festivals.ics"} {
		x, errA := os.ReadFile(a + "/" + name)
		y, errB := os.ReadFile(b + "/" + name)
		if errA != nil || errB != nil {
			t.Fatalf("read %s: %v %v", name, errA, errB)
		}
		if !bytes.Equal(x, y) {
			t.Errorf("%s differs between two runs", name)
		}
	}
}

func TestManifestMatchesTheFiles(t *testing.T) {
	out := t.TempDir()
	if err := run(out); err != nil {
		t.Fatal(err)
	}
	raw, err := os.ReadFile(out + "/manifest.json")
	if err != nil {
		t.Fatal(err)
	}
	var m manifestFile
	if err := json.Unmarshal(raw, &m); err != nil {
		t.Fatal(err)
	}
	if m.Schema != schema || len(m.Version) != 16 || m.Files[0].Path != "range.json" {
		t.Fatalf("manifest = schema %d, version %q, first %q", m.Schema, m.Version, m.Files[0].Path)
	}
	if len(m.Files) != 1+len(festivals.Years()) {
		t.Errorf("%d files, want range.json and %d events files", len(m.Files), len(festivals.Years()))
	}
	for _, f := range m.Files {
		data, err := os.ReadFile(out + "/" + f.Path)
		if err != nil {
			t.Fatal(err)
		}
		sum := sha256.Sum256(data)
		if hex.EncodeToString(sum[:]) != f.SHA256 || len(data) != f.Bytes {
			t.Errorf("%s: manifest says %s (%d bytes), file is %x (%d bytes)", f.Path, f.SHA256, f.Bytes, sum, len(data))
		}
	}
}

func TestRevisionRisesOnlyWithNewData(t *testing.T) {
	seal := func(old manifestFile, sha string) manifestFile {
		m := manifestFile{Files: []manifestItem{{Path: "range.json", SHA256: sha}}}
		m.seal(old)
		return m
	}
	first := seal(manifestFile{}, "a")
	same := seal(first, "a")
	next := seal(same, "b")
	back := seal(next, "a") // an earlier set again is still newer
	if got := []int{first.Revision, same.Revision, next.Revision, back.Revision}; !slices.Equal(got, []int{1, 1, 2, 3}) {
		t.Errorf("revisions = %v, want [1 1 2 3]", got)
	}
}

func TestFestivalsDashain2083(t *testing.T) {
	f := buildFestivals()
	for _, e := range f.Festivals {
		if e.Slug != "dashain" {
			continue
		}
		days := e.Years["2083"]
		if len(days) != 5 || days[e.Main] == nil || days[e.Main][0] != 7 || days[e.Main][1] != 4 {
			t.Errorf("Dashain 2083 = %v, want Vijaya Dashami on Kartik 4", days)
		}
		return
	}
	t.Error("no dashain in festivals.json")
}
