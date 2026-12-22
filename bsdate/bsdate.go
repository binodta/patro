// Package bsdate converts between the Bikram Sambat (BS) calendar used in
// Nepal and the Gregorian (AD) calendar.
//
// It is pure — no database, no HTTP, no index types — so the conversion is a
// table test over the whole supported range. BS months run 29-32 days with no
// closed-form rule, so the engine is an epoch plus a month-length table
// (table.go); this file is the arithmetic over it.
//
// Range: BS 1992-2090 (roughly AD 1935-2034). Years from BS 2085 are
// provisional — see Provisional. A date outside the range is refused rather
// than approximated.
package bsdate

import "time"

// Date is a Bikram Sambat calendar date.
//
// The zero value (year 0) is not valid; use FromGregorian or New and check the
// error. Field order is the calendar order, so the struct is comparable and
// sorts lexicographically for dates that are both valid.
type Date struct {
	Year  int
	Month int // 1-12, Baishakh through Chaitra.
	Day   int // 1 to the month's length.
}

// epoch is 1992-01-01 BS = 1935-04-13 AD. The equivalence is cross-checked
// against an independent reference (2000-01-01 BS = 1943-04-14 AD) in the
// tests.
var epoch = time.Date(1935, 4, 13, 0, 0, 0, 0, time.UTC)

// FirstYear and LastYear are the inclusive bounds of the supported range.
const (
	FirstYear = firstYear
	LastYear  = lastYear
)

// New builds a Date, reporting whether the year and month are in range and the
// day is real for that month. It does no conversion.
func New(year, month, day int) (Date, bool) {
	d := Date{Year: year, Month: month, Day: day}
	return d, d.Valid()
}

// Valid reports whether the date is in range and the day exists in its month.
func (d Date) Valid() bool {
	if !InRange(d.Year) || d.Month < 1 || d.Month > 12 {
		return false
	}
	return d.Day >= 1 && d.Day <= DaysInMonth(d.Year, d.Month)
}

// InRange reports whether a BS year is supported.
func InRange(year int) bool { return year >= firstYear && year <= lastYear }

// Provisional reports whether a BS year's month lengths have NOT been checked
// against a published calendar. The Panchanga Samiti publishes about a year
// ahead, so every year from BS 2085 is a projection; a caller that shows a date
// to a user can say so.
func Provisional(year int) bool { return year >= provisionalFrom && year <= lastYear }

// DaysInMonth returns the length of a BS month, or 0 when the year or month is
// out of range.
func DaysInMonth(year, month int) int {
	if !InRange(year) || month < 1 || month > 12 {
		return 0
	}
	return monthLengths[year-firstYear][month-1]
}

// DaysInYear returns the length of a BS year, or 0 when the year is out of
// range.
func DaysInYear(year int) int {
	if !InRange(year) {
		return 0
	}
	total := 0
	for _, n := range monthLengths[year-firstYear] {
		total += n
	}
	return total
}

// Offset returns the number of days from the epoch to d. The date must be
// valid; an invalid date returns 0, the same as the epoch itself, so check
// Valid first when the distinction matters.
func (d Date) Offset() int {
	if !d.Valid() {
		return 0
	}
	off := yearStartOffsets[d.Year-firstYear]
	for m := 1; m < d.Month; m++ {
		off += DaysInMonth(d.Year, m)
	}
	return off + d.Day - 1
}

// FromGregorian converts a Gregorian time to its BS date. The time's calendar
// day is taken in its own location, so pass a time already in Nepal's zone
// (Asia/Kathmandu, a fixed +05:45) when "the BS date of this instant" matters.
//
// The second return is false when the date falls outside BS 1992-2090.
func FromGregorian(t time.Time) (Date, bool) {
	// Re-project the calendar day onto midnight UTC, the epoch's frame. Counting
	// from the raw instant would put 02:00 in Kathmandu (20:15 UTC the day
	// before) on the previous BS day. Whole days are floored so a time before
	// the epoch goes negative rather than truncating toward zero.
	day := time.Date(t.Year(), t.Month(), t.Day(), 0, 0, 0, 0, time.UTC)
	days := daysBetween(epoch, day)
	if days < 0 || days >= totalDays {
		return Date{}, false
	}

	// The last year whose start is at or before the target.
	year := firstYear
	for year < lastYear && yearStartOffsets[year-firstYear+1] <= days {
		year++
	}
	remaining := days - yearStartOffsets[year-firstYear]

	month := 1
	for {
		length := DaysInMonth(year, month)
		if remaining < length {
			return Date{Year: year, Month: month, Day: remaining + 1}, true
		}
		remaining -= length
		month++
	}
}

// ToGregorian converts a BS date to its Gregorian day, returned at midnight UTC.
// The second return is false when the date is invalid or out of range.
func ToGregorian(d Date) (time.Time, bool) {
	if !d.Valid() {
		return time.Time{}, false
	}
	return epoch.AddDate(0, 0, d.Offset()), true
}

// AddMonths returns the first day of the month amount months from d, dropping
// the day of month — the same convention Sajilo's `adding_months` uses.
func AddMonths(amount int, d Date) (Date, bool) {
	index := d.Year*12 + (d.Month - 1) + amount
	year := floorDiv(index, 12)
	month := floorMod(index, 12) + 1
	if !InRange(year) {
		return Date{}, false
	}
	return Date{Year: year, Month: month, Day: 1}, true
}

// DayMonthsLater returns day `day` of the month amount months after d, clamped
// to that month's real length. A recurring event on the 30th keeps asking for
// the 30th, so a 29-day month in between does not pull every later one back.
func DayMonthsLater(amount int, d Date, day int) (Date, bool) {
	month, ok := AddMonths(amount, d)
	if !ok {
		return Date{}, false
	}
	length := DaysInMonth(month.Year, month.Month)
	if length == 0 {
		return Date{}, false
	}
	if day < 1 {
		day = 1
	}
	if day > length {
		day = length
	}
	return Date{Year: month.Year, Month: month.Month, Day: day}, true
}

// Compare returns -1, 0 or 1 as a is before, equal to, or after b. It is the
// lexicographic order of (year, month, day), which is the calendar order.
func Compare(a, b Date) int {
	switch {
	case a.Year != b.Year:
		return sign(a.Year - b.Year)
	case a.Month != b.Month:
		return sign(a.Month - b.Month)
	default:
		return sign(a.Day - b.Day)
	}
}

// daysBetween returns the whole calendar days from a to b, flooring rather than
// truncating so a target before the epoch yields a negative count.
func daysBetween(a, b time.Time) int {
	diff := b.Sub(a)
	days := int(diff / (24 * time.Hour))
	if diff < 0 && diff%(24*time.Hour) != 0 {
		days--
	}
	return days
}

func sign(n int) int {
	switch {
	case n < 0:
		return -1
	case n > 0:
		return 1
	default:
		return 0
	}
}

func floorDiv(a, b int) int {
	q := a / b
	if a%b != 0 && (a < 0) != (b < 0) {
		q--
	}
	return q
}

func floorMod(a, b int) int {
	return a - floorDiv(a, b)*b
}
