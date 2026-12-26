package tibetan

import (
	"testing"
	"time"
)

// jd is the Julian day number of a Gregorian date.
func jd(y int, m time.Month, d int) int64 {
	return time.Date(y, m, d, 0, 0, 0, 0, time.UTC).Unix()/86400 + 2440588
}

// Losar, Phugpa, from Janson's Table 1, and 6 February 2000 from his text.
func TestLosar(t *testing.T) {
	cases := []struct {
		year int
		m    time.Month
		d    int
	}{
		{1954, time.February, 4}, {1992, time.March, 5}, // the 20th century's earliest and latest
		{2000, time.February, 6},
		{2015, time.February, 19}, {2016, time.February, 9}, {2017, time.February, 27}, {2018, time.February, 16},
		{2019, time.February, 5}, {2020, time.February, 24}, {2021, time.February, 12}, {2022, time.March, 3},
		{2023, time.February, 21}, {2024, time.February, 10}, {2025, time.February, 28}, {2026, time.February, 18},
		{2027, time.February, 7}, {2028, time.February, 26}, {2029, time.February, 14}, {2030, time.March, 5},
	}
	for _, c := range cases {
		want := jd(c.year, c.m, c.d)
		if got := Losar(c.year); got != want {
			t.Errorf("Losar %d: JD %d, want %d (%d %s)", c.year, got, want, c.d, c.m)
		}
		got := FromJD(want)
		// A year starts with a leap first month when Janson's 5.41-5.42 say
		// its leap month is 1 (1954, 2000, 2019 here).
		r := (24*c.year + 33) % 65
		leapFirst := r >= 41 && (66-r)/2 == 1
		if got.Year != c.year || got.Month != 1 || got.Day != 1 || got.LeapMonth != leapFirst {
			t.Errorf("FromJD(Losar %d) = %+v, want day 1 of month 1", c.year, got)
		}
		if prev := FromJD(want - 1); prev.Year != c.year-1 || prev.Month != 12 {
			t.Errorf("the day before Losar %d = %+v, want month 12 of %d", c.year, prev, c.year-1)
		}
	}
}

// Janson's own dates: 8 January 2014 is day 8 of month 11 of the Water-Snake
// year (2013), and 31 December 2007 is day 23 of month 11 of 2007.
func TestJansonsDates(t *testing.T) {
	cases := []struct {
		y          int
		m          time.Month
		d          int
		want       Date
		elem, anim int
	}{
		{2014, time.January, 8, Date{Year: 2013, Month: 11, Day: 8}, 5, 6},
		{2007, time.December, 31, Date{Year: 2007, Month: 11, Day: 23}, 2, 12},
	}
	for _, c := range cases {
		got := FromJD(jd(c.y, c.m, c.d))
		if got.Year != c.want.Year || got.Month != c.want.Month || got.Day != c.want.Day {
			t.Errorf("%d-%d-%d = %+v, want %+v", c.y, c.m, c.d, got, c.want)
		}
		if got.Element() != c.elem || got.Animal() != c.anim {
			t.Errorf("%d: element %d animal %d, want %d %d", got.Year, got.Element(), got.Animal(), c.elem, c.anim)
		}
	}
}

// Leap month 1 in 2000 (Janson §5): the leap month comes first.
func TestLeapMonth(t *testing.T) {
	first := FromJD(Losar(2000))
	if !first.LeapMonth || first.Month != 1 {
		t.Fatalf("Losar 2000 = %+v, want leap month 1", first)
	}
}

// Every civil day gets exactly one date, days run in order, and a leap day
// is followed by the same number.
func TestDaysAreContinuous(t *testing.T) {
	start, end := jd(2018, time.April, 14), jd(2028, time.April, 14)
	prev := FromJD(start - 1)
	for j := start; j <= end; j++ {
		d := FromJD(j)
		same := d.Year == prev.Year && d.Month == prev.Month && d.LeapMonth == prev.LeapMonth
		switch {
		case same && prev.LeapDay:
			if d.Day != prev.Day || d.LeapDay {
				t.Fatalf("JD %d: %+v does not repeat leap day %+v", j, d, prev)
			}
		case same:
			if d.Day <= prev.Day || d.Day > prev.Day+2 {
				t.Fatalf("JD %d: %+v does not follow %+v", j, d, prev)
			}
		default:
			if d.Day > 2 {
				t.Fatalf("JD %d: a new month starts on day %d (%+v after %+v)", j, d.Day, d, prev)
			}
		}
		prev = d
	}
}

// Month names: 2026-12-26 is month 11 of the Fire Horse year, an Earth Tiger
// month, male, as Tibetan almanacs print it; and the cycle runs through a
// whole year by Janson's appendix E.2.
func TestMonthNames(t *testing.T) {
	d := FromJD(jd(2026, time.December, 26))
	if d.Month != 11 || d.MonthElement() != 3 || d.MonthAnimal() != 3 || !d.MonthMale() {
		t.Errorf("2026-12-26: month %d, element %d, animal %d, male %v; want 11, earth (3), tiger (3), male",
			d.Month, d.MonthElement(), d.MonthAnimal(), d.MonthMale())
	}
	// Tibetan 2153 (Y = 2026): months 1-10 run from the Tiger month of 2025
	// (element ceil(2025/2) amod 5 = 3, earth): 1-2 iron, 3-4 water, 5-6 wood,
	// 7-8 fire, 9-10 earth; then 11-12 earth again, starting 2027's period.
	want := []int{4, 4, 5, 5, 1, 1, 2, 2, 3, 3, 3, 3}
	animals := []int{5, 6, 7, 8, 9, 10, 11, 12, 1, 2, 3, 4}
	for m := 1; m <= 12; m++ {
		d := Date{Year: 2026, Month: m}
		if d.MonthElement() != want[m-1] || d.MonthAnimal() != animals[m-1] {
			t.Errorf("month %d: element %d animal %d, want %d %d", m, d.MonthElement(), d.MonthAnimal(), want[m-1], animals[m-1])
		}
	}
}
