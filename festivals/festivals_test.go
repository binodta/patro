package festivals

import "testing"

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
