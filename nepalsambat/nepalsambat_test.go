package nepalsambat

import (
	"regexp"
	"testing"

	"github.com/binodta/patro/bsdate"
	"github.com/binodta/patro/festivals"
)

// window is every day of the bundled festival years, with its tithi.
func windowDays(t *testing.T) ([]Day, error) {
	t.Helper()
	var days []Day
	years := festivals.Years()
	for _, y := range years {
		for m := 1; m <= 12; m++ {
			for d := 1; d <= bsdate.DaysInMonth(y, m); d++ {
				e, _ := festivals.For(y, m, d)
				days = append(days, Day{BS: bsdate.Date{Year: y, Month: m, Day: d}, Tithi: e.Tithi})
			}
		}
	}
	return days, nil
}

func window(t *testing.T) ([]Day, map[bsdate.Date]Date) {
	t.Helper()
	days, _ := windowDays(t)
	out, err := Name(days)
	if err != nil {
		t.Fatal(err)
	}
	byDate := map[bsdate.Date]Date{}
	for i, d := range days {
		byDate[d.BS] = out[i]
	}
	return days, byDate
}

// Days whose Nepal Sambat date was read from Hamro Patro's day pages, where
// its own tithi agrees with ours.
func TestKnownDays(t *testing.T) {
	_, ns := window(t)
	cases := []struct {
		y, m, d int
		want    Date
	}{
		{2083, 1, 1, Date{Year: 1146, Month: 6, Tithi: 27}},             // चौलागा द्वादशी
		{2083, 2, 5, Date{Year: 1146, Month: 8, Anala: true, Tithi: 3}}, // अनलाथ्व तृतीया
		{2083, 5, 13, Date{Year: 1146, Month: 10, Tithi: 16}},           // गुंलागा पारु: Gai Jatra
		{2083, 7, 23, Date{Year: 1146, Month: 12, Tithi: 30}},           // कौलागा आमाइ
		{2083, 7, 24, Date{Year: 1147, Month: 1, Tithi: 1}},             // कछलाथ्व पारु: Mha Puja, NS 1147
		{2083, 8, 23, Date{Year: 1147, Month: 2, Tithi: 1}},             // थिंलाथ्व पारु
		{2083, 8, 24, Date{Year: 1147, Month: 2, Tithi: 1}},             // ... repeated
		{2083, 9, 11, Date{Year: 1147, Month: 2, Tithi: 18}},            // थिंलागा तृतीया
	}
	for _, c := range cases {
		if got := ns[bsdate.Date{Year: c.y, Month: c.m, Day: c.d}]; got != c.want {
			t.Errorf("%d-%d-%d: %+v, want %+v", c.y, c.m, c.d, got, c.want)
		}
	}
}

// Every named full moon in the festival text falls on the right month.
func TestFullMoonsAgreeWithTheirNames(t *testing.T) {
	days, ns := window(t)
	months := map[string]int{
		"स्वाँया": 7, "ज्याः": 8, "ज्या": 8, "यँया": 11, "यैँया": 11, "कतिं": 12,
		"योमरी": 2, "मिला": 3, "सि": 4, "ल्हुति": 6,
	}
	punhi := regexp.MustCompile(`([^\s,()]+)\s*पुन्हि`)
	checked := 0
	for _, d := range days {
		e, _ := festivals.For(d.BS.Year, d.BS.Month, d.BS.Day)
		if e.Tithi != "पुर्णिमा" {
			continue
		}
		for _, m := range punhi.FindAllStringSubmatch(e.Name, -1) {
			got := ns[d.BS]
			if m[1] == "अनला" {
				if !got.Anala {
					t.Errorf("%v: अनला पुन्हि, but %+v", d.BS, got)
				}
			} else if want, ok := months[m[1]]; ok && (got.Month != want || got.Anala || got.Tithi != 15) {
				t.Errorf("%v: %s पुन्हि is month %d, got %+v", d.BS, m[1], want, got)
			}
			checked++
		}
	}
	if checked < 15 {
		t.Errorf("only %d full moons checked", checked)
	}
}

// The leap months: Jestha 2075 and Ashwin 2077 as published, Shrawan 2080
// and Jestha 2083 as the patro marks them.
func TestLeapMonths(t *testing.T) {
	_, ns := window(t)
	for _, c := range []struct {
		y, m, d int
		anala   bool
	}{
		{2075, 2, 1, false}, {2075, 2, 2, true}, {2075, 2, 30, true}, {2075, 2, 31, false}, // adhik Jyeshtha 2018
		{2077, 6, 1, false}, {2077, 6, 2, true}, {2077, 6, 30, true}, {2077, 7, 1, false}, // adhik Ashwin 2020
		{2080, 4, 1, false}, {2080, 4, 2, true}, {2080, 4, 31, true},
		{2083, 2, 2, false}, {2083, 2, 3, true}, {2083, 2, 31, true}, {2083, 3, 1, true}, {2083, 3, 2, false},
	} {
		if got := ns[bsdate.Date{Year: c.y, Month: c.m, Day: c.d}]; got.Anala != c.anala {
			t.Errorf("%d-%d-%d: %+v, want anala %v", c.y, c.m, c.d, got, c.anala)
		}
	}
}

func TestRefusesWhatItCannotRead(t *testing.T) {
	d := bsdate.Date{Year: 2083, Month: 1, Day: 1}
	if _, err := Name([]Day{{BS: d, Tithi: "पुर्णिमा"}, {BS: bsdate.Date{Year: 2083, Month: 1, Day: 2}, Tithi: "?"}}); err == nil {
		t.Error("an unknown tithi was accepted")
	}
}
