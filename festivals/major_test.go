package festivals

import "testing"

func TestMajorDatesKnownDays(t *testing.T) {
	bySlug := map[string]Major{}
	for _, f := range Majors {
		bySlug[f.Slug] = f
	}
	cases := []struct {
		slug       string
		year, part int
		month, day int
	}{
		{"dashain", 2083, 0, 6, 25},         // Ghatasthapana
		{"dashain", 2083, 4, 7, 4},          // Vijaya Dashami
		{"dashain", 2075, 4, 7, 2},          // spelt बिजया दशमी
		{"tihar", 2083, 4, 7, 25},           // Bhai Tika
		{"tihar", 2083, 3, 7, 24},           // Govardhan, spelt गोरू पूजा
		{"maha-shivaratri", 2079, 0, 11, 6}, // spelt महाशिवरात्रीव्रत
		{"holi", 2083, 0, 12, 8},
	}
	for _, c := range cases {
		got := bySlug[c.slug].Dates(c.year)[c.part]
		if !got.OK || got.Month != c.month || got.Day != c.day {
			t.Errorf("%s %d part %d = %+v, want %d-%d", c.slug, c.year, c.part, got, c.month, c.day)
		}
	}
}

// The parts of a festival come in order, and the latest year names every
// festival's main day: a new year's seed that spells one differently fails
// here instead of losing the page's date.
func TestMajorDatesOrderAndCoverage(t *testing.T) {
	years := Years()
	latest := years[len(years)-1]
	seen := map[string]bool{}
	for _, f := range Majors {
		if seen[f.Slug] {
			t.Errorf("slug %q is used twice", f.Slug)
		}
		seen[f.Slug] = true
		for _, year := range years {
			last := 0
			for i, d := range f.Dates(year) {
				if !d.OK {
					continue
				}
				n := d.Month*100 + d.Day
				if n < last {
					t.Errorf("%s %d: part %d (%d-%d) comes before the part above it", f.Slug, year, i, d.Month, d.Day)
				}
				last = n
			}
		}
		if !f.Dates(latest)[f.Main].OK {
			t.Errorf("%s: BS %d names no %s", f.Slug, latest, f.Parts[f.Main].En)
		}
	}
}
