package bsdate

import "time"

// nepalTime is Asia/Kathmandu as a fixed +05:45 offset. Nepal has no daylight
// saving and has used this offset since 1986, so a fixed offset is exact here
// and spares the process a tz-database dependency — the same choice Sajilo's
// nepal_time.rs records.
var nepalTime = time.FixedZone("Asia/Kathmandu", 5*3600+45*60)

// NepalOffset returns the fixed zone a time should be interpreted in for
// "today in Nepal". It is exported so a caller formatting a Gregorian side of
// a date uses the same zone this package converts in.
func NepalOffset() *time.Location { return nepalTime }

// Now returns the current instant in Nepal's zone. It is the clock FromGregorian
// should be handed when the question is "what is today's BS date".
func Now() time.Time { return time.Now().In(nepalTime) }

// Today returns the current BS date in Nepal. The second return is false only
// if the system clock has wandered outside the supported range.
func Today() (Date, bool) { return FromGregorian(Now()) }

// FromGregorianInNepal converts an instant to its BS date as seen in Nepal,
// regardless of the time's own location. Use this when the input is an absolute
// instant (a stored timestamp, a feed's published time) rather than a calendar
// day someone already chose.
//
// FromGregorian takes the calendar day in the time's own location, so a UTC
// timestamp after 18:15 handed to it directly would land on the previous BS
// day.
func FromGregorianInNepal(t time.Time) (Date, bool) {
	return FromGregorian(t.In(nepalTime))
}
