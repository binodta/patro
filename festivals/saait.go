package festivals

import (
	"embed"
	"fmt"
	"io/fs"
	"sort"
	"strconv"
	"sync"

	"github.com/binodta/patro/bsdate"
)

// The published saait (.arch/0025): the days a year's calendar gives for a
// wedding and for a bratabandha, built by tools/festivals/build.py from the
// same source as the seed. Like the festival text, they are passed through as
// published, never computed.
//
//go:embed saait/*.json
var saaitFS embed.FS

// Saait is one BS year's published saait, each list in date order.
type Saait struct {
	Marriage    []bsdate.Date
	Bratabandha []bsdate.Date
}

var saaitLoaded = sync.OnceValues(func() (map[int]Saait, error) { return readSaait(saaitFS) })

// CheckSaait reports what is wrong with the bundled saait files, or nil.
func CheckSaait() error {
	_, err := saaitLoaded()
	return err
}

// SaaitYears lists the BS years with published saait, in order.
func SaaitYears() []int {
	all, err := saaitLoaded()
	if err != nil {
		panic(err)
	}
	years := make([]int, 0, len(all))
	for y := range all {
		years = append(years, y)
	}
	sort.Ints(years)
	return years
}

// SaaitFor is a year's saait, and whether it has any.
func SaaitFor(year int) (Saait, bool) {
	all, err := saaitLoaded()
	if err != nil {
		panic(err)
	}
	s, ok := all[year]
	return s, ok
}

// readSaait parses saait/<year>.json: {"marriage": {"<month>": [day, ...]}, "bratabandha": {...}}.
// A day outside its month, out of order or listed twice is an error that names it.
func readSaait(files fs.FS) (map[int]Saait, error) {
	names, err := fs.Glob(files, "saait/*.json")
	if err != nil {
		return nil, err
	}
	out := map[int]Saait{}
	for _, name := range names {
		year, err := yearOf(name)
		if err != nil {
			return nil, err
		}
		raw, err := fs.ReadFile(files, name)
		if err != nil {
			return nil, err
		}
		var file struct {
			Marriage    map[string][]int `json:"marriage"`
			Bratabandha map[string][]int `json:"bratabandha"`
		}
		if err := decode(raw, &file); err != nil {
			return nil, fmt.Errorf("festivals: %s: %w", name, err)
		}
		var s Saait
		if s.Marriage, err = saaitDays(year, file.Marriage); err != nil {
			return nil, fmt.Errorf("festivals: %s marriage: %w", name, err)
		}
		if s.Bratabandha, err = saaitDays(year, file.Bratabandha); err != nil {
			return nil, fmt.Errorf("festivals: %s bratabandha: %w", name, err)
		}
		out[year] = s
	}
	return out, nil
}

func saaitDays(year int, months map[string][]int) ([]bsdate.Date, error) {
	var out []bsdate.Date
	for m := 1; m <= 12; m++ {
		days, ok := months[strconv.Itoa(m)]
		if !ok {
			continue
		}
		delete(months, strconv.Itoa(m))
		if len(days) == 0 {
			return nil, fmt.Errorf("month %d is listed with no days", m)
		}
		for i, d := range days {
			date, ok := bsdate.New(year, m, d)
			if !ok {
				return nil, fmt.Errorf("%d/%d/%d is not a day", year, m, d)
			}
			if i > 0 && d <= days[i-1] {
				return nil, fmt.Errorf("month %d: days out of order at %d", m, d)
			}
			out = append(out, date)
		}
	}
	for key := range months {
		return nil, fmt.Errorf("%q is not a month", key)
	}
	return out, nil
}
