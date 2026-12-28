package festivals

import (
	"testing"
	"testing/fstest"

	"github.com/binodta/patro/bsdate"
)

func TestSaaitBundled(t *testing.T) {
	if err := CheckSaait(); err != nil {
		t.Fatal(err)
	}
	s, ok := SaaitFor(2083)
	if !ok {
		t.Fatal("no saait for 2083")
	}
	// The 2083 calendar's lists (checked against Hamro Patro's on 2026-12-28).
	if len(s.Marriage) != 41 || s.Marriage[0] != (bsdate.Date{Year: 2083, Month: 1, Day: 7}) {
		t.Errorf("2083 marriage: %d days, first %v", len(s.Marriage), s.Marriage[0])
	}
	if len(s.Bratabandha) != 13 || s.Bratabandha[12] != (bsdate.Date{Year: 2083, Month: 12, Day: 28}) {
		t.Errorf("2083 bratabandha: %d days, last %v", len(s.Bratabandha), s.Bratabandha[len(s.Bratabandha)-1])
	}
}

func TestSaaitRefusesBadDays(t *testing.T) {
	for name, body := range map[string]string{
		"outside the month": `{"marriage":{"1":[32]},"bratabandha":{}}`,
		"out of order":      `{"marriage":{"1":[8,7]},"bratabandha":{}}`,
		"no such month":     `{"marriage":{"13":[1]},"bratabandha":{}}`,
		"unknown field":     `{"marriage":{},"bratabandha":{},"other":{}}`,
	} {
		files := fstest.MapFS{"saait/2083.json": {Data: []byte(body)}}
		if _, err := readSaait(files); err == nil {
			t.Errorf("%s: no error", name)
		}
	}
}
