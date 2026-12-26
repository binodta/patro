// Package tibetan is the Tibetan lunisolar calendar in its Phugpa version,
// the one Tibetan almanacs (Men-Tsee-Khang) and Nepal's Sherpa, Tamang,
// Hyolmo and other Himalayan Buddhist communities follow, and that sets
// Gyalpo Lhosar (.arch/0017).
//
// It is pure arithmetic over exact fractions, with no ephemeris, as the
// calendar itself is: Svante Janson, "Tibetan calendar mathematics" (2014,
// arXiv:1401.6285), sections 5-7, epoch E1987. Stdlib only. The generator
// alone uses it; clients read its output from data/ (CLAUDE.md).
//
// A Tibetan month is a true lunar month n; each of its lunar days d = 1..30
// ends at true_date(d, n), and the civil day it ends on is named by it. A
// lunar day that ends on the same civil day as the one before is skipped; a
// civil day on which no lunar day ends takes the next day's number, and is
// the first, "leap", day of the two that share it.
package tibetan

import (
	"math/big"
)

// Date is a Tibetan date.
type Date struct {
	// Year is the Gregorian year the Tibetan year starts in (Losar).
	Year  int
	Month int // 1-12
	// LeapMonth is set on the first of two months that share a number.
	LeapMonth bool
	Day       int // 1-30
	// LeapDay is set on the first of two civil days that share a number.
	LeapDay bool
}

// Number is the Tibetan year number, counted from 127 BCE: 2153 for the
// year that starts in 2026.
func (d Date) Number() int { return d.Year + 127 }

// Element and Animal name the year in the sixty-year cycle (Janson §4):
// Element is 1 wood, 2 fire, 3 earth, 4 iron, 5 water; Male says its gender;
// Animal is 1 mouse ... 12 pig.
func (d Date) Element() int { return (amod(d.Year-3, 10) + 1) / 2 }
func (d Date) Male() bool   { return amod(d.Year-3, 10)%2 == 1 }
func (d Date) Animal() int  { return amod(d.Year-3, 12) }

// MonthElement, MonthMale and MonthAnimal name the date's month (Janson,
// appendix E.2, the Phugpa rule): month 11 is the Tiger, so month 1 the
// Dragon; odd months are male; and the Tiger month takes the element after
// the next year's, each element then held two months. A leap month shares
// the names of the month with its number.
func (d Date) MonthElement() int {
	if d.Month >= 11 {
		return amod(ceilHalf(d.Year)+(d.Month-11)/2, 5)
	}
	return amod(ceilHalf(d.Year-1)+(d.Month+1)/2, 5)
}
func (d Date) MonthMale() bool  { return d.Month%2 == 1 }
func (d Date) MonthAnimal() int { return amod(d.Month-8, 12) }

func ceilHalf(n int) int { return (n + 1) / 2 }

// Epoch E1987 (Janson §5, §7).
const (
	y0    = 1987
	m0Mon = 3
	beta  = 184 // the inverse's β = 184 - β*, with β* = 0
)

var (
	m1 = big.NewRat(167025, 5656)
	m2 = big.NewRat(11135, 11312)
	m0 = new(big.Rat).Add(big.NewRat(2446914, 1), big.NewRat(135, 707))
	s1 = big.NewRat(65, 804)
	s2 = big.NewRat(13, 4824)
	s0 = big.NewRat(0, 1)
	a1 = big.NewRat(253, 3528)
	a2 = big.NewRat(1, 28)
	a0 = big.NewRat(38, 49)
)

// moonTab and sunTab are the equation tables for a quarter of their period,
// in sixtieths of a day (Janson §7).
var (
	moonTab = []int64{0, 5, 10, 15, 19, 22, 24, 25}
	sunTab  = []int64{0, 6, 10, 11}
)

// tab is a table extended by its symmetry: over a period of 4q it rises for
// q steps, falls back for q, and is the negative for the second half.
func tab(table []int64, i int64) int64 {
	q := int64(len(table) - 1)
	i = ((i % (4 * q)) + 4*q) % (4 * q)
	switch {
	case i <= q:
		return table[i]
	case i <= 2*q:
		return table[2*q-i]
	case i <= 3*q:
		return -table[i-2*q]
	default:
		return -table[4*q-i]
	}
}

// equ is tab at a fractional argument, linear between its integer neighbours.
func equ(table []int64, x *big.Rat) *big.Rat {
	lo := floor(x)
	frac := new(big.Rat).Sub(x, new(big.Rat).SetInt64(lo))
	a, b := tab(table, lo), tab(table, lo+1)
	out := new(big.Rat).Mul(frac, big.NewRat(b-a, 1))
	return out.Add(out, big.NewRat(a, 1))
}

// lin is n*k1 + d*k2 + k0.
func lin(n, d int64, k1, k2, k0 *big.Rat) *big.Rat {
	out := new(big.Rat).Mul(big.NewRat(n, 1), k1)
	out.Add(out, new(big.Rat).Mul(big.NewRat(d, 1), k2))
	return out.Add(out, k0)
}

// fracPart is x mod 1.
func fracPart(x *big.Rat) *big.Rat {
	return new(big.Rat).Sub(x, new(big.Rat).SetInt64(floor(x)))
}

// trueDate is the instant lunar day d of month count n ends, in Julian days.
func trueDate(d, n int64) *big.Rat {
	mean := lin(n, d, m1, m2, m0)
	moonAnomaly := fracPart(lin(n, d, a1, a2, a0))
	sunAnomaly := fracPart(new(big.Rat).Sub(lin(n, d, s1, s2, s0), big.NewRat(1, 4)))
	moon := equ(moonTab, new(big.Rat).Mul(big.NewRat(28, 1), moonAnomaly))
	sun := equ(sunTab, new(big.Rat).Mul(big.NewRat(12, 1), sunAnomaly))
	out := new(big.Rat).Add(mean, new(big.Rat).Quo(moon, big.NewRat(60, 1)))
	return out.Sub(out, new(big.Rat).Quo(sun, big.NewRat(60, 1)))
}

// endJD is the Julian day number on which lunar day d of month n ends.
func endJD(d, n int64) int64 { return floor(trueDate(d, n)) }

// monthOf is the year, number and leap flag of month count n (Janson 5.19-5.22).
func monthOf(n int64) (year, month int, leap bool) {
	v := 65*n + beta
	x := ceilDiv(v, 67)
	month = int(amod64(x, 12))
	year = int((x-int64(month))/12) + y0
	r := ((v % 67) + 67) % 67
	return year, month, r == 1 || r == 2
}

// count is the month count of month M of year Y (Janson 5.2, 5.10).
func count(year, month int, leap bool) int64 {
	star := int64(12*(year-y0) + month - m0Mon)
	n := floorDiv(67*star+17, 65)
	if leap {
		n--
	}
	return n
}

// FromJD is the Tibetan date of a civil day, by its Julian day number.
func FromJD(jd int64) Date {
	// The month whose day 30 ends on or after jd, and whose previous month's
	// day 30 ends before it.
	n := floor(new(big.Rat).Quo(new(big.Rat).Sub(big.NewRat(jd, 1), m0), m1))
	for endJD(30, n) < jd {
		n++
	}
	for endJD(30, n-1) >= jd {
		n--
	}
	for d := int64(1); d <= 30; d++ {
		end := endJD(d, n)
		if end < jd {
			continue
		}
		year, month, leap := monthOf(n)
		return Date{Year: year, Month: month, LeapMonth: leap, Day: int(d), LeapDay: end > jd}
	}
	panic("tibetan: no lunar day ends on or after the day") // unreachable: endJD(30, n) >= jd
}

// Losar is the Julian day number of the Tibetan new year that starts in a
// Gregorian year: the day after day 30 of the last month of the year before.
// In a year with a leap first month (2000, 2019), the year starts with it.
func Losar(year int) int64 {
	first := count(year, 1, false)
	if y, m, leap := monthOf(first - 1); leap && m == 1 && y == year {
		first--
	}
	return endJD(30, first-1) + 1
}

func floor(x *big.Rat) int64 {
	q := new(big.Int).Div(x.Num(), x.Denom()) // Euclidean: floor for a positive denominator
	return q.Int64()
}

func floorDiv(a, b int64) int64 {
	q := a / b
	if (a%b != 0) && ((a < 0) != (b < 0)) {
		q--
	}
	return q
}

func ceilDiv(a, b int64) int64 { return -floorDiv(-a, b) }

func amod64(a, b int64) int64 { return ((a-1)%b+b)%b + 1 }
func amod(a, b int) int       { return ((a-1)%b+b)%b + 1 }
