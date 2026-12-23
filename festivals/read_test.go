package festivals

import (
	"strings"
	"testing"
	"testing/fstest"
)

// Slips a person makes in a hand-edited holiday list. Each once published
// wrong holidays with no error: the whole list was dropped, or one day was.
func TestReadRefusesABrokenHolidayList(t *testing.T) {
	const seed = `{"1":{"1":{"tithi":"एक","festival":"नववर्ष","holiday":true},"5":{"tithi":"पाँच","holiday":true}}}`
	cases := []struct{ name, file, list, want string }{
		{"good", "2084", `{"source":"s","days":{"1-1":{"scope":"national"}}}`, ""},
		{"a missing bracket, with its line", "2084", "{\"source\":\"s\",\n\"days\":{\"1-1\":{\"scope\":\"national\" ,\n}}", "2084.json: line 3"},
		{"a misspelt scope", "2084", `{"source":"s","days":{"1-1":{"scope":"nationl"}}}`, `scope "nationl"`},
		{"no scope", "2084", `{"source":"s","days":{"1-1":{}}}`, `scope ""`},
		{"a misspelt field", "2084", `{"source":"s","days":{"1-1":{"scope":"national","nane":"x"}}}`, "nane"},
		{"a day the month does not have", "2084", `{"source":"s","days":{"1-33":{"scope":"national","name":"x"}}}`, `"1-33" is not a day of BS 2084`},
		{"month 13", "2084", `{"source":"s","days":{"13-2":{"scope":"national","name":"x"}}}`, `"13-2"`},
		{"a day twice", "2084", `{"source":"s","days":{"1-1":{"scope":"national"},"1-1":{"scope":"women"}}}`, "listed twice"},
		{"a holiday nobody names", "2084", `{"source":"s","days":{"1-5":{"scope":"national"}}}`, "needs a name"},
		{"no days", "2084", `{"source":"s"}`, "at least one day"},
		{"a year with no festival data", "2085", `{"source":"s","days":{"1-1":{"scope":"national"}}}`, "no seed/2085.json"},
		{"a misnamed file", "2084-new", `{}`, "not named for a BS year"},
	}
	for _, c := range cases {
		files := fstest.MapFS{
			"seed/2084.json":               {Data: []byte(seed)},
			"holidays/" + c.file + ".json": {Data: []byte(c.list)},
		}
		d, err := read(files, files)
		if c.want == "" {
			if err != nil || !d.official[2084] || !d.tables[2084][1][1].Holiday || d.tables[2084][1][5].Holiday {
				t.Errorf("%s: %+v, %v", c.name, d, err)
			}
			continue
		}
		if err == nil || !strings.Contains(err.Error(), c.want) {
			t.Errorf("%s: error %v, want one with %q", c.name, err, c.want)
		}
	}
}

func TestReadRefusesABrokenSeed(t *testing.T) {
	for _, seed := range []string{`{"1":{"1":{"tithi":"x"}}`, `{"1":{"40":{"tithi":"x"}}}`, `{"1":{"1":{"tithl":"x"}}}`} {
		files := fstest.MapFS{"seed/2084.json": {Data: []byte(seed)}}
		if _, err := read(files, files); err == nil || !strings.Contains(err.Error(), "seed/2084.json") {
			t.Errorf("%s: error %v, want one naming the file", seed, err)
		}
	}
}
