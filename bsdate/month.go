package bsdate

// month.go holds the month names. Both scripts live here so the package is the
// single source: the UI passes a locale and renders, it does not keep its own
// list that can drift.

// Month is a Bikram Sambat month, 1-12.
type Month int

// The twelve months, Baishakh first.
const (
	Baishakh Month = 1 + iota
	Jestha
	Asar
	Shrawan
	Bhadra
	Ashwin
	Kartik
	Mangsir
	Poush
	Magh
	Falgun
	Chaitra
)

// validMonth reports whether m is one of the twelve.
func validMonth(m Month) bool { return m >= Baishakh && m <= Chaitra }

// nepaliNames and englishNames are indexed by month-1. The Nepali spellings
// follow the common calendar form (जेठ, असार, साउन, भदौ, असोज, ...).
var (
	nepaliNames = [...]string{
		"बैशाख", "जेठ", "असार", "साउन", "भदौ", "असोज",
		"कार्तिक", "मंसिर", "पुष", "माघ", "फागुन", "चैत",
	}
	englishNames = [...]string{
		"Baishakh", "Jestha", "Asar", "Shrawan", "Bhadra", "Ashwin",
		"Kartik", "Mangsir", "Poush", "Magh", "Falgun", "Chaitra",
	}
)

// NepaliName returns the month's Devanagari name, or "" if m is invalid.
func NepaliName(m Month) string {
	if !validMonth(m) {
		return ""
	}
	return nepaliNames[m-1]
}

// EnglishName returns the month's romanized name, or "" if m is invalid.
func EnglishName(m Month) string {
	if !validMonth(m) {
		return ""
	}
	return englishNames[m-1]
}

// MonthOf returns the Month for a number 1-12, and false otherwise.
func MonthOf(n int) (Month, bool) {
	m := Month(n)
	return m, validMonth(m)
}

// MonthNepali returns the Date's month name in Devanagari.
func (d Date) MonthNepali() string { return NepaliName(Month(d.Month)) }

// MonthEnglish returns the Date's month name romanized.
func (d Date) MonthEnglish() string { return EnglishName(Month(d.Month)) }
