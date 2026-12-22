package bsdate

import (
	"strconv"
	"strings"
)

// numerals.go converts between ASCII and Devanagari digits, so a BS date can be
// rendered either way. This is deliberately separate from nptext's query-recall
// digit variants: that package folds digits so a query matches a document, this
// one formats a date for display.

// devanagariDigits are '०' through '९', indexed by the ASCII digit.
var devanagariDigits = [...]rune{'०', '१', '२', '३', '४', '५', '६', '७', '८', '९'}

// Devanagari renders n in Devanagari digits.
func Devanagari(n int) string {
	return toDevanagari(strconv.Itoa(n))
}

// ToASCII maps Devanagari digits in s to ASCII ones; every other rune passes
// through, so "२०८२/०४/०१" becomes "2082/04/01".
func ToASCII(s string) string {
	return strings.Map(func(r rune) rune {
		switch {
		case r >= '०' && r <= '९':
			return '0' + (r - '०')
		default:
			return r
		}
	}, s)
}

// toDevanagari maps ASCII digits in s to Devanagari ones; every other rune
// passes through.
func toDevanagari(s string) string {
	return strings.Map(func(r rune) rune {
		switch {
		case r >= '0' && r <= '9':
			return devanagariDigits[r-'0']
		default:
			return r
		}
	}, s)
}

// String renders the date as "2082/04/01" in ASCII digits. The zero-padding is
// the form the common Nepali calendar writes, and it is the form Parse reads.
func (d Date) String() string {
	return pad(d.Year, 0) + "/" + pad(d.Month, 2) + "/" + pad(d.Day, 2)
}

// NepaliString renders the date as "२०८२/०४/०१" in Devanagari digits.
func (d Date) NepaliString() string {
	return toDevanagari(d.String())
}

// LongString renders the date as "Baishakh 1, 2082". The month name is
// romanized; use MonthNepali for the Devanagari month.
func (d Date) LongString() string {
	return d.MonthEnglish() + " " + strconv.Itoa(d.Day) + ", " + strconv.Itoa(d.Year)
}

// Parse reads a BS date in any of the slashed, dashed or dotted forms, in
// ASCII or Devanagari digits: "2082/04/01", "2082-4-1", "२०८२.०४.०१". It
// validates the day against the month's real length, so 2082/02/32 is refused.
func Parse(s string) (Date, bool) {
	s = strings.TrimSpace(ToASCII(s))
	fields := strings.FieldsFunc(s, func(r rune) bool {
		return r == '/' || r == '-' || r == '.' || r == ','
	})
	if len(fields) != 3 {
		return Date{}, false
	}
	values := [3]int{}
	for i, f := range fields {
		n, err := strconv.Atoi(strings.TrimSpace(f))
		if err != nil {
			return Date{}, false
		}
		values[i] = n
	}
	return New(values[0], values[1], values[2])
}

func pad(n, width int) string {
	if width == 0 {
		return strconv.Itoa(n)
	}
	s := strconv.Itoa(n)
	for len(s) < width {
		s = "0" + s
	}
	return s
}

// FromSourcePair parses the two-calendar date a government table prints, of the
// form "BS: 2083-05-31 AD: 2026-09-15", and returns the BS half. The source's
// strings are not consistent about separators or digit script, so both are
// handled by Parse; a string without a recognisable BS half is refused rather
// than guessed.
func FromSourcePair(s string) (Date, bool) {
	// Find "BS:" (case-insensitive) and take the token after it, stopping at
	// "AD:" or any whitespace that ends the field.
	up := strings.ToUpper(s)
	i := strings.Index(up, "BS:")
	if i < 0 {
		return Date{}, false
	}
	rest := strings.TrimSpace(s[i+3:])
	if j := strings.Index(strings.ToUpper(rest), "AD:"); j >= 0 {
		rest = rest[:j]
	}
	field := strings.Fields(rest)
	if len(field) == 0 {
		return Date{}, false
	}
	return Parse(field[0])
}
