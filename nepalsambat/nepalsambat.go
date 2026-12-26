// Package nepalsambat names each day in Nepal Sambat, the Newar lunar
// calendar (.arch/0017). It computes nothing from the sky: it renames the
// published sunrise tithi, which the patro already prints, by where the day
// falls in the lunar month.
//
//   - The fortnight: a day after an औंसी up to the पूर्णिमा is थ्व (waxing);
//     a day after the पूर्णिमा up to the औंसी is गा (waning). The tithi
//     number alone does not say which, so the days are walked in order.
//   - The month is amanta: it starts the day after the औंसी. It is named by
//     the sun's entry into a sign (a BS month's first day) inside it: the
//     month holding BS month X's first day is the lunar month X-1, and a
//     month holding none is the leap month, अनला. Two in one (a lost month,
//     न्हंला) is refused rather than guessed.
//   - The year starts on कछला थ्व पारु, the first day of Kachhalā, and is
//     the AD year it starts in less 879.
//
// A repeated tithi keeps its name on both days, and a skipped one is simply
// absent, as in the patro. Stdlib and bsdate only; the generator alone uses
// it.
package nepalsambat

import (
	"bytes"
	_ "embed"
	"encoding/json"
	"fmt"
	"sync"
	"time"

	"github.com/binodta/patro/bsdate"
)

// Date is a day in Nepal Sambat.
type Date struct {
	Year int
	// Month is 1 कछला (Kachhalā, the Kartik lunar month) to 12 कौला.
	Month int
	// Anala is set on the leap month; Month is then the month it comes before.
	Anala bool
	// Tithi is 1-14 थ्व (waxing) पारु to चतुर्दशी, 15 पुन्हि (full moon),
	// 16-29 गा (waning) पारु to चतुर्दशी, and 30 आमाइ (new moon).
	Tithi int
}

// Day is one BS day and its published sunrise tithi, verbatim.
type Day struct {
	BS    bsdate.Date
	Tithi string
}

// numbers reads the patro's tithi words, in every spelling the data uses.
var numbers = map[string]int{
	"प्रतिपदा": 1, "द्वितीया": 2, "द्दितीया": 2, "तृतीया": 3, "चतुर्थी": 4, "पञ्चमी": 5,
	"षष्ठी": 6, "सप्तमी": 7, "अष्टमी": 8, "नवमी": 9, "दशमी": 10, "एकादशी": 11,
	"द्वादशी": 12, "त्रयोदशी": 13, "चतुर्दशी": 14,
	"पूर्णिमा": 15, "पुर्णिमा": 15, "औंसी": 30, "औँसी": 30, "औशी": 30,
}

// Name labels days, which must be consecutive and in order. It fails on a
// tithi it cannot read, a jump of more than three tithis, or a lost month.
func Name(days []Day) ([]Date, error) {
	if len(days) == 0 {
		return nil, nil
	}
	for i := 1; i < len(days); i++ {
		if days[i].BS.Offset() != days[i-1].BS.Offset()+1 {
			return nil, fmt.Errorf("nepalsambat: %v does not follow %v", days[i].BS, days[i-1].BS)
		}
	}
	ord, err := ordinals(days)
	if err != nil {
		return nil, err
	}

	// The lunar months: a new one wherever the tithi wraps past the new moon.
	type month struct {
		start, end int // indexes into days, inclusive
		number     int // the lunar month, 1 Baishakh .. 12 Chaitra
		anala      bool
		named      bool
	}
	var months []month
	start := 0
	for i := 1; i <= len(days); i++ {
		if i == len(days) || ord[i] < ord[i-1] {
			months = append(months, month{start: start, end: i - 1})
			start = i
		}
	}
	for k := range months {
		m := &months[k]
		var entries []int
		for i := m.start; i <= m.end; i++ {
			if days[i].BS.Day != 1 {
				continue
			}
			side, err := sideOf(days[i].BS, ord[i])
			if err != nil {
				return nil, err
			}
			if side == "before" {
				entries = append(entries, days[i].BS.Month)
			}
		}
		// An entry on the औंसी that ends the month before, decided "after".
		if m.start > 0 && days[m.start-1].BS.Day == 1 {
			if side, err := sideOf(days[m.start-1].BS, ord[m.start-1]); err == nil && side == "after" {
				entries = append(entries, days[m.start-1].BS.Month)
			}
		}
		// A month cut off by the data's first or last day may miss its entry.
		whole := ord[m.start] <= 3 && ord[m.end] >= 27
		switch {
		case len(entries) == 1:
			m.number, m.named = amod(entries[0]-1, 12), true
		case len(entries) > 1:
			return nil, fmt.Errorf("nepalsambat: the lunar month from %v holds two sign entries: a lost month (न्हंला) is not handled", days[m.start].BS)
		case whole:
			m.anala, m.named = true, true // numbered below from its neighbour
		}
	}
	// The leap month takes the number of the month after it; months cut off
	// at either end follow their neighbour.
	for k := len(months) - 1; k >= 0; k-- {
		if months[k].anala && k+1 < len(months) && months[k+1].named {
			months[k].number = months[k+1].number
		}
	}
	for k := range months {
		if months[k].named {
			continue
		}
		switch {
		case k+1 < len(months) && months[k+1].named:
			months[k].number = amod(months[k+1].number-1, 12)
		case k > 0 && months[k-1].named:
			if months[k-1].anala {
				months[k].number = months[k-1].number
			} else {
				months[k].number = amod(months[k-1].number+1, 12)
			}
		default:
			return nil, fmt.Errorf("nepalsambat: too few days to name the month from %v", days[months[k].start].BS)
		}
		months[k].named = true
	}

	// The years: from each first day of Kachhalā (the Kartik lunar month).
	ns := func(lunar int) int { return amod(lunar-6, 12) } // Kartik (7) is 1
	var newYears []int                                       // indexes of कछला थ्व पारु
	for _, m := range months {
		if ns(m.number) == 1 && !m.anala && ord[m.start] <= 3 {
			newYears = append(newYears, m.start)
		}
	}
	if len(newYears) == 0 {
		return nil, fmt.Errorf("nepalsambat: no new year (कछला थ्व पारु) between %v and %v", days[0].BS, days[len(days)-1].BS)
	}
	out := make([]Date, len(days))
	for _, m := range months {
		for i := m.start; i <= m.end; i++ {
			out[i] = Date{Year: yearAt(days, newYears, i), Month: ns(m.number), Anala: m.anala, Tithi: ord[i]}
		}
	}
	return out, nil
}

// ordinals places each day's tithi in its lunar month (1-30), walking from
// the first full or new moon forward and back: of a number's two places, the
// one reached by the shortest step from the day before.
func ordinals(days []Day) ([]int, error) {
	ord := make([]int, len(days))
	num := make([]int, len(days))
	anchor := -1
	for i, d := range days {
		n, ok := numbers[d.Tithi]
		if !ok {
			return nil, fmt.Errorf("nepalsambat: %v: tithi %q is not one this reads", d.BS, d.Tithi)
		}
		num[i] = n
		if anchor < 0 && (n == 15 || n == 30) {
			anchor = i
		}
	}
	if anchor < 0 {
		return nil, fmt.Errorf("nepalsambat: no full or new moon from %v", days[0].BS)
	}
	ord[anchor] = num[anchor]
	step := func(i, prev, dir int) error {
		best, bestStep := 0, 99
		for _, c := range places(num[i]) {
			s := ((c-prev)*dir + 60) % 30
			if s < bestStep {
				best, bestStep = c, s
			}
		}
		if bestStep > 3 {
			return fmt.Errorf("nepalsambat: %v: %s does not follow the tithi before by three or fewer", days[i].BS, days[i].Tithi)
		}
		ord[i] = best
		return nil
	}
	for i := anchor + 1; i < len(days); i++ {
		if err := step(i, ord[i-1], 1); err != nil {
			return nil, err
		}
	}
	for i := anchor - 1; i >= 0; i-- {
		if err := step(i, ord[i+1], -1); err != nil {
			return nil, err
		}
	}
	return ord, nil
}

// places is where a tithi number can sit in the month: 1-14 in either half.
func places(n int) []int {
	if n == 15 || n == 30 {
		return []int{n}
	}
	return []int{n, n + 15}
}

// yearAt is the Nepal Sambat year of day i: the AD year of the latest new
// year on or before it, less 879; before the first, the next one's less 880.
func yearAt(days []Day, newYears []int, i int) int {
	last := -1
	for _, n := range newYears {
		if n <= i {
			last = n
		}
	}
	if last >= 0 {
		return adYear(days[last].BS) - 879
	}
	return adYear(days[newYears[0]].BS) - 880
}

func adYear(d bsdate.Date) int {
	t, _ := bsdate.ToGregorian(d)
	return t.In(time.UTC).Year()
}

func amod(a, b int) int { return ((a-1)%b+b)%b + 1 }

//go:embed sankranti.json
var sankrantiJSON []byte

// decided is sankranti.json: the side of each sign entry on an औंसी.
var decided = sync.OnceValues(func() (map[string]string, error) {
	var f struct {
		Source string `json:"source"`
		Days   map[string]struct {
			Side string `json:"side"`
			Why  string `json:"why"`
		} `json:"days"`
	}
	dec := json.NewDecoder(bytes.NewReader(sankrantiJSON))
	dec.DisallowUnknownFields()
	if err := dec.Decode(&f); err != nil {
		return nil, fmt.Errorf("nepalsambat: sankranti.json: %w", err)
	}
	out := map[string]string{}
	for day, d := range f.Days {
		if (d.Side != "before" && d.Side != "after") || d.Why == "" {
			return nil, fmt.Errorf("nepalsambat: sankranti.json: %s needs a side (before or after) and why", day)
		}
		out[day] = d.Side
	}
	return out, nil
})

// sideOf is where a sign entry on day d counts: "before" for the lunar month
// holding the day, unless the day is an औंसी, when sankranti.json decides.
func sideOf(d bsdate.Date, ord int) (string, error) {
	if ord != 30 {
		return "before", nil
	}
	sides, err := decided()
	if err != nil {
		return "", err
	}
	key := fmt.Sprintf("%04d-%02d-%02d", d.Year, d.Month, d.Day)
	side, ok := sides[key]
	if !ok {
		return "", fmt.Errorf("nepalsambat: the sun enters a sign on the औंसी of %s: add it to nepalsambat/sankranti.json, before or after, from the published adhik month", key)
	}
	return side, nil
}
