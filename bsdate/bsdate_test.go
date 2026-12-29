package bsdate

import (
	"testing"
	"time"
)

// Reference equivalences checked against independent published calendars.
// BS 2082 anchors were taken from a published Nepali calendar and are the dates
// that showed the MIT `sonill/nepali-dates` dataset to be off by a day for
// 2081-2083.
func TestGregorianAnchors(t *testing.T) {
	cases := []struct {
		bs   Date
		want time.Time
	}{
		{Date{1992, 1, 1}, time.Date(1935, 4, 13, 0, 0, 0, 0, time.UTC)},
		{Date{2000, 1, 1}, time.Date(1943, 4, 14, 0, 0, 0, 0, time.UTC)},
		// Published calendar anchors for the current years.
		{Date{2082, 1, 1}, time.Date(2025, 4, 14, 0, 0, 0, 0, time.UTC)},
		{Date{2082, 2, 1}, time.Date(2025, 5, 15, 0, 0, 0, 0, time.UTC)},
		{Date{2082, 3, 1}, time.Date(2025, 6, 15, 0, 0, 0, 0, time.UTC)},
		{Date{2082, 4, 1}, time.Date(2025, 7, 17, 0, 0, 0, 0, time.UTC)},
		{Date{2082, 5, 1}, time.Date(2025, 8, 17, 0, 0, 0, 0, time.UTC)},
		{Date{2083, 1, 1}, time.Date(2026, 4, 14, 0, 0, 0, 0, time.UTC)},
	}
	for _, c := range cases {
		got, ok := ToGregorian(c.bs)
		if !ok {
			t.Errorf("ToGregorian(%v) not ok", c.bs)
			continue
		}
		if !got.Equal(c.want) {
			t.Errorf("ToGregorian(%v) = %s, want %s", c.bs, got.Format("2006-01-02"), c.want.Format("2006-01-02"))
		}
		back, ok := FromGregorian(c.want)
		if !ok || back != c.bs {
			t.Errorf("FromGregorian(%s) = %v, want %v", c.want.Format("2006-01-02"), back, c.bs)
		}
	}
}

// Every day in the supported range must survive a round trip. This is the test
// the whole package exists to pass: one bad month-length digit and a stretch of
// days silently shifts.
func TestRoundTripEveryDay(t *testing.T) {
	day := epoch
	end := epoch.AddDate(0, 0, totalDays)
	count := 0
	for d := day; d.Before(end); d = d.AddDate(0, 0, 1) {
		bs, ok := FromGregorian(d)
		if !ok {
			t.Fatalf("FromGregorian(%s) not ok", d.Format("2006-01-02"))
		}
		back, ok := ToGregorian(bs)
		if !ok {
			t.Fatalf("ToGregorian(%v) not ok", bs)
		}
		if !back.Equal(d) {
			t.Fatalf("round trip %s -> %v -> %s", d.Format("2006-01-02"), bs, back.Format("2006-01-02"))
		}
		count++
	}
	if count != totalDays {
		t.Fatalf("walked %d days, want %d", count, totalDays)
	}
}

func TestMonthLengthsAreConsistent(t *testing.T) {
	for year := firstYear; year <= lastYear; year++ {
		yearTotal := 0
		for month := 1; month <= 12; month++ {
			n := DaysInMonth(year, month)
			if n < 29 || n > 32 {
				t.Errorf("BS %d month %d has %d days, want 29-32", year, month, n)
			}
			yearTotal += n
		}
		if yearTotal != 365 && yearTotal != 366 {
			t.Errorf("BS %d has %d days, want 365 or 366", year, yearTotal)
		}
		if got := DaysInYear(year); got != yearTotal {
			t.Errorf("DaysInYear(%d) = %d, want %d", year, got, yearTotal)
		}
	}
}

func TestOutOfRangeDatesAreRefused(t *testing.T) {
	if _, ok := FromGregorian(time.Date(1935, 4, 12, 0, 0, 0, 0, time.UTC)); ok {
		t.Error("accepted a Gregorian date before the epoch")
	}
	if _, ok := FromGregorian(time.Date(2035, 1, 1, 0, 0, 0, 0, time.UTC)); ok {
		t.Error("accepted a Gregorian date after the range")
	}
	if _, ok := ToGregorian(Date{1991, 1, 1}); ok {
		t.Error("accepted BS 1991")
	}
	if _, ok := ToGregorian(Date{2091, 1, 1}); ok {
		t.Error("accepted BS 2091")
	}
	// A day past the month's real length is not a date.
	if _, ok := ToGregorian(Date{2082, 2, 33}); ok {
		t.Error("accepted the 33rd of a month")
	}
	if (Date{2082, 2, 33}).Valid() {
		t.Error("Valid() accepted the 33rd of a month")
	}
	if (Date{2082, 0, 1}).Valid() || (Date{2082, 13, 1}).Valid() {
		t.Error("Valid() accepted a month outside 1-12")
	}
}

func TestProvisionalYears(t *testing.T) {
	if Provisional(2082) {
		t.Error("BS 2082 is published and must not be provisional")
	}
	if Provisional(2084) {
		t.Error("BS 2084 is published and must not be provisional")
	}
	if !Provisional(2085) || !Provisional(2090) {
		t.Error("BS 2085-2090 are projections and must be provisional")
	}
}

// TestBS2084MonthStarts pins every month of BS 2084, which starts on
// 2027-04-14. The Panchanga Samiti's approved 2084 calendar is due around Magh
// 2083 (late January 2027); until then these agree in three places, read on
// 2026-12-29: Hamro Patro's month pages, and the month-length tables of
// nepali-datetime 1.0.8.5 (PyPI) and nepali-date-converter 3.4.2 (npm). Check
// them again against the approved calendar when it is out (.arch/0001,
// Phase 1b); a month that moves fails here first.
func TestBS2084MonthStarts(t *testing.T) {
	starts := []string{
		"2027-04-14", "2027-05-15", "2027-06-15", "2027-07-17", "2027-08-17", "2027-09-17",
		"2027-10-17", "2027-11-16", "2027-12-16", "2028-01-14", "2028-02-13", "2028-03-14",
	}
	for i, want := range starts {
		got, ok := ToGregorian(Date{2084, i + 1, 1})
		if !ok || got.Format("2006-01-02") != want {
			t.Errorf("BS 2084 month %d starts %s, want %s", i+1, got.Format("2006-01-02"), want)
		}
	}
	if got, _ := ToGregorian(Date{2085, 1, 1}); got.Format("2006-01-02") != "2028-04-13" {
		t.Errorf("BS 2085 starts %s, want 2028-04-13 (BS 2084 has 365 days)", got.Format("2006-01-02"))
	}
}

func TestAddMonthsAndClamp(t *testing.T) {
	// Jestha 2082 has 32 days; the next year's Poush does not.
	start := Date{2082, 1, 31}
	got, ok := AddMonths(1, start)
	if !ok || got != (Date{2082, 2, 1}) {
		t.Fatalf("AddMonths(1) = %v ok=%v, want 2082/02/01", got, ok)
	}
	// Year rollover.
	got, ok = AddMonths(1, Date{2082, 12, 1})
	if !ok || got.Year != 2083 || got.Month != 1 {
		t.Fatalf("AddMonths rollover = %v, want 2083/01/01", got)
	}
	// Clamp: asking for the 31st when the month is shorter lands on the last day.
	d, ok := DayMonthsLater(0, Date{2082, 12, 5}, 31)
	if !ok || d.Day != DaysInMonth(d.Year, d.Month) {
		t.Fatalf("DayMonthsLater did not clamp: %v", d)
	}
	// Out-of-range month arithmetic is refused, not wrapped.
	if _, ok := AddMonths(12*200, start); ok {
		t.Error("AddMonths wrapped past the supported range")
	}
}

func TestCompare(t *testing.T) {
	a := Date{2082, 1, 1}
	b := Date{2082, 1, 2}
	c := Date{2082, 2, 1}
	if Compare(a, a) != 0 || Compare(a, b) != -1 || Compare(b, a) != 1 {
		t.Error("Compare failed within a month")
	}
	if Compare(b, c) != -1 || Compare(c, b) != 1 {
		t.Error("Compare failed across months")
	}
}

func TestStringFormsAndParse(t *testing.T) {
	d := Date{2082, 4, 1}
	if got := d.String(); got != "2082/04/01" {
		t.Errorf("String() = %q", got)
	}
	if got := d.NepaliString(); got != "२०८२/०४/०१" {
		t.Errorf("NepaliString() = %q", got)
	}
	if got := d.LongString(); got != "Shrawan 1, 2082" {
		t.Errorf("LongString() = %q", got)
	}
	for _, in := range []string{"2082/04/01", "2082-4-1", "२०८२.०४.०१", "2082,4,1"} {
		got, ok := Parse(in)
		if !ok || got != d {
			t.Errorf("Parse(%q) = %v ok=%v, want %v", in, got, ok, d)
		}
	}
	for _, bad := range []string{"", "2082/04", "2082/02/32", "not a date"} {
		if _, ok := Parse(bad); ok {
			t.Errorf("Parse(%q) accepted an invalid date", bad)
		}
	}
}

func TestFromGregorianInNepalUsesKathmanduDay(t *testing.T) {
	// 2025-04-13 20:00 UTC is already 2025-04-14 01:45 in Nepal, so it is the
	// first day of BS 2082 even though the UTC date is still the 13th.
	instant := time.Date(2025, 4, 13, 20, 0, 0, 0, time.UTC)
	got, ok := FromGregorianInNepal(instant)
	if !ok || got != (Date{2082, 1, 1}) {
		t.Fatalf("FromGregorianInNepal = %v ok=%v, want 2082/01/01", got, ok)
	}
}

func TestFromGregorianUsesTheTimesOwnDay(t *testing.T) {
	// 02:00 in Kathmandu on 2025-04-14 is 20:15 UTC on the 13th. The calendar
	// day is the 14th in the time's own zone, so it is BS 2082/01/01 — the
	// same answer as noon that day. Counting whole days from the midnight-UTC
	// epoch instead put every time before 05:45 on the previous BS day.
	early := time.Date(2025, 4, 14, 2, 0, 0, 0, NepalOffset())
	noon := time.Date(2025, 4, 14, 12, 0, 0, 0, NepalOffset())
	for _, tm := range []time.Time{early, noon} {
		if got, ok := FromGregorian(tm); !ok || got != (Date{2082, 1, 1}) {
			t.Errorf("FromGregorian(%v) = %v ok=%v, want 2082/01/01", tm, got, ok)
		}
	}
	// And a zone behind UTC keeps its own day too.
	ny := time.FixedZone("UTC-5", -5*3600)
	late := time.Date(2025, 4, 14, 23, 0, 0, 0, ny)
	if got, ok := FromGregorian(late); !ok || got != (Date{2082, 1, 1}) {
		t.Errorf("FromGregorian(%v) = %v ok=%v, want 2082/01/01", late, got, ok)
	}
}

func TestMonthNames(t *testing.T) {
	if got := NepaliName(Jestha); got != "जेठ" {
		t.Errorf("NepaliName(Jestha) = %q", got)
	}
	if got := EnglishName(Chaitra); got != "Chaitra" {
		t.Errorf("EnglishName(Chaitra) = %q", got)
	}
	if NepaliName(Month(13)) != "" || EnglishName(Month(0)) != "" {
		t.Error("invalid month returned a name")
	}
	if _, ok := MonthOf(0); ok {
		t.Error("MonthOf(0) accepted")
	}
	if _, ok := MonthOf(13); ok {
		t.Error("MonthOf(13) accepted")
	}
}

func TestFromSourcePair(t *testing.T) {
	// The form the seismological centre prints.
	got, ok := FromSourcePair("BS: 2083-05-31 AD: 2026-09-15")
	if !ok || got != (Date{2083, 5, 31}) {
		t.Fatalf("FromSourcePair = %v ok=%v, want 2083/05/31", got, ok)
	}
	for _, bad := range []string{"", "AD: 2026-09-15", "BS: nonsense"} {
		if _, ok := FromSourcePair(bad); ok {
			t.Errorf("FromSourcePair(%q) accepted an invalid string", bad)
		}
	}
}
