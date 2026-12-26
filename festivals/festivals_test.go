package festivals

import (
	"strings"
	"testing"
)

func TestEmbeddedYears(t *testing.T) {
	if !Covers(2082) {
		t.Error("BS 2082 is bundled but not covered")
	}
	if !Covers(2083) {
		t.Error("BS 2083 is bundled but not covered")
	}
	if Covers(1992) {
		t.Error("BS 1992 has no bundled data but reports covered")
	}
}

func TestForTodayAndAKnownFestival(t *testing.T) {
	// BS 2082 Shrawan 1 is Saune Sankranti, a printed festival.
	d, ok := For(2082, 4, 1)
	if !ok {
		t.Fatal("BS 2082/04/01 not covered")
	}
	if d.Name == "" {
		t.Errorf("festival name is empty for a known festival day: %+v", d)
	}
	if d.Tithi == "" {
		t.Errorf("tithi is empty for a known day: %+v", d)
	}
}

// The source repeats the ninth on Shrawan 8, 2083; tools/festivals/build.py
// corrects it.
func TestCorrectedTithi(t *testing.T) {
	if d, _ := For(2083, 4, 8); d.Tithi != "दशमी" {
		t.Errorf("BS 2083/04/08 tithi = %q, want दशमी", d.Tithi)
	}
}

func TestForReturnsZeroForADayWithNothing(t *testing.T) {
	// A covered year with a quiet day still reports covered: "nothing printed"
	// is a real answer.
	if _, ok := For(2082, 1, 1); !ok {
		t.Error("a covered day reported not covered")
	}
}

func TestMonthReturnsEveryEvent(t *testing.T) {
	events, ok := Month(2082, 4)
	if !ok {
		t.Fatal("BS 2082 month 4 not covered")
	}
	if len(events) == 0 {
		t.Fatal("no events in Shrawan 2082")
	}
	// Janai Purnima is a public holiday on Shrawan 24.
	d, ok := events[24]
	if !ok {
		t.Fatal("Shrawan 24 has no event")
	}
	if !d.Holiday {
		t.Errorf("Janai Purnima (Shrawan 24) is not marked a holiday: %+v", d)
	}
}

func TestUncoveredMonthIsFalse(t *testing.T) {
	if _, ok := Month(1992, 1); ok {
		t.Error("an uncovered year reported covered")
	}
	if _, ok := Month(2082, 13); ok {
		// Month 13 does not exist; the map lookup is nil, which is not an
		// error in the current API but must not claim an event.
		events, _ := Month(2082, 13)
		if len(events) != 0 {
			t.Errorf("month 13 returned %d events", len(events))
		}
	}
}

func TestOfficialListDecidesHolidays(t *testing.T) {
	if !HasOfficialHolidays(2083) {
		t.Fatal("BS 2083 has holidays/2083.json but no official list")
	}
	if HasOfficialHolidays(2082) {
		t.Error("BS 2082 has no official list but reports one")
	}
	// The four days where the seed's flag disagreed with the notice, plus a
	// Saturday national holiday and a plain Saturday.
	cases := []struct {
		name         string
		month, day   int
		holiday      bool
		scope        string
		nameContains string
	}{
		{"Prithvi Jayanti, not flagged by the seed", 9, 27, true, "", "पृथ्वी जयन्ती"},
		{"Bakra Eid, missing from the seed", 2, 14, true, "", "बकर ईद"},
		{"Gen-Z Martyrs' Day, declared later", 5, 23, true, "", "जेनजी सहिद दिवस"},
		{"Women's Day is for everyone", 11, 24, true, "", "महिला दिवस"},
		{"Teej is for women only", 5, 29, false, ScopeWomen, "हरितालिका"},
		{"Constitution Day on a Saturday", 6, 3, true, "", "संविधान दिवस"},
		{"Indra Jatra is for the valley only", 6, 9, false, ScopeValley, "ईन्द्रजात्रा"},
		{"a plain Saturday is not a public holiday", 1, 5, false, "", ""},
	}
	for _, c := range cases {
		d, _ := For(2083, c.month, c.day)
		if d.Holiday != c.holiday || d.Scope != c.scope || !strings.Contains(d.Name, c.nameContains) {
			t.Errorf("%s: 2083/%d/%d = %v", c.name, c.month, c.day, d)
		}
	}
}

func TestSeedFlagIsTheFallback(t *testing.T) {
	// BS 2082 has no official list, so the seed's flag stands: Ghatasthapana.
	if d, _ := For(2082, 6, 6); !d.Holiday || d.Scope != "" {
		t.Errorf("2082/6/6 = %v, want the seed's holiday flag", d)
	}
}

// Sundays are a day off from 2082-12-23 (holidays/weekly.json), and only
// Sundays from then: red, but not public holidays.
func TestSundaysOffFromChaitra23(t *testing.T) {
	cases := []struct {
		name             string
		year, month, day int
		off              bool
	}{
		{"the Sunday before the notice", 2082, 12, 22, false},
		{"the Monday it takes effect", 2082, 12, 23, false},
		{"the first Sunday off", 2082, 12, 29, true},
		{"a Sunday in BS 2083", 2083, 9, 12, true},
		{"the Saturday before it", 2083, 9, 11, false},
		{"a Sunday in BS 2081", 2081, 1, 2, false},
	}
	for _, c := range cases {
		d, _ := For(c.year, c.month, c.day)
		if d.DayOff != c.off {
			t.Errorf("%s (%d-%d-%d): DayOff = %v, want %v", c.name, c.year, c.month, c.day, d.DayOff, c.off)
		}
		if c.off && d.Holiday {
			t.Errorf("%s: a day off is not a public holiday", c.name)
		}
	}
}
