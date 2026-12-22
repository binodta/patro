package festivals

import "strings"

// Major is a festival with a page of its own (.arch/0006). The festival text
// is the source's, verbatim, and names a day in different ways from year to
// year (विजया दशमी, विजयादशमी, बिजया दशमी), so each part lists the spellings
// that mark its day. A year whose text names no part is simply left out:
// nothing is inferred from the tithi or the weekday.
type Major struct {
	Slug string // the page's path segment
	En   string
	Ne   string
	// Main is the index of the part that dates the festival as a whole, such
	// as Dashain's tika.
	Main  int
	Parts []Part
}

// Part is one day of a festival.
type Part struct {
	En    string
	Ne    string
	Match []string // any of these, inside the day's festival text
}

// Majors lists the festivals with pages, in calendar order from Baishakh.
// Ram Navami and Eid are left out: either can fall twice in one BS year.
var Majors = []Major{
	{Slug: "new-year", En: "Nepali New Year", Ne: "नयाँ वर्ष", Parts: []Part{
		{En: "Nepali New Year", Ne: "नयाँ वर्ष", Match: []string{"नववर्ष", "नव वर्ष", "नव बर्ष"}},
	}},
	{Slug: "buddha-jayanti", En: "Buddha Jayanti", Ne: "बुद्ध जयन्ती", Parts: []Part{
		{En: "Buddha Jayanti", Ne: "बुद्ध जयन्ती", Match: []string{"बुद्ध जयन्ती", "बुद्धजयन्ती"}},
	}},
	{Slug: "nag-panchami", En: "Nag Panchami", Ne: "नाग पञ्चमी", Parts: []Part{
		{En: "Nag Panchami", Ne: "नाग पञ्चमी", Match: []string{"नाग पञ्चमी", "नागपञ्चमी", "नाग पंचमी"}},
	}},
	{Slug: "janai-purnima", En: "Janai Purnima (Raksha Bandhan)", Ne: "जनै पूर्णिमा", Parts: []Part{
		{En: "Janai Purnima", Ne: "जनै पूर्णिमा", Match: []string{"जनै पूर्णिमा", "जनैपूर्णिमा", "जनै पुर्णिमा", "ऋषितर्पणी", "रक्षाबन्धन"}},
	}},
	{Slug: "gai-jatra", En: "Gai Jatra", Ne: "गाईजात्रा", Parts: []Part{
		{En: "Gai Jatra", Ne: "गाईजात्रा", Match: []string{"गाईजात्रा", "गाई जात्रा"}},
	}},
	{Slug: "krishna-janmashtami", En: "Krishna Janmashtami", Ne: "श्रीकृष्ण जन्माष्टमी", Parts: []Part{
		{En: "Krishna Janmashtami", Ne: "श्रीकृष्ण जन्माष्टमी", Match: []string{"जन्माष्टमी", "जन्माष्ठमी"}},
	}},
	{Slug: "teej", En: "Teej", Ne: "तीज", Parts: []Part{
		{En: "Haritalika Teej", Ne: "हरितालिका तीज", Match: []string{"हरितालिका"}},
	}},
	{Slug: "indra-jatra", En: "Indra Jatra", Ne: "इन्द्रजात्रा", Parts: []Part{
		{En: "Indradhwajotthan (the pole is raised)", Ne: "इन्द्रध्वजोत्थान", Match: []string{"इन्द्रध्वजोत्थान"}},
		{En: "Kumari Jatra", Ne: "कुमारी जात्रा", Match: []string{"कुमारी इन्द्रजात्रा", "इन्द्रजात्रा"}},
	}},
	{Slug: "dashain", En: "Dashain", Ne: "दशैं", Main: 4, Parts: []Part{
		{En: "Ghatasthapana", Ne: "घटस्थापना", Match: []string{"घटस्थापना"}},
		{En: "Fulpati", Ne: "फूलपाती", Match: []string{"फूलपाती", "फुलपाती"}},
		{En: "Maha Ashtami", Ne: "महाअष्टमी", Match: []string{"महाअष्टमी", "महाअष्ठमी", "महाष्टमी", "महा अष्टमी"}},
		{En: "Maha Navami", Ne: "महानवमी", Match: []string{"महानवमी", "महा नवमी"}},
		{En: "Vijaya Dashami (Dashain Tika)", Ne: "विजया दशमी (टीका)", Match: []string{"विजया दशमी", "विजयादशमी", "बिजया दशमी", "बिजयादशमी"}},
	}},
	{Slug: "tihar", En: "Tihar (Deepawali)", Ne: "तिहार", Main: 4, Parts: []Part{
		{En: "Kag Tihar", Ne: "काग तिहार", Match: []string{"काग तिहार", "कागतिहार"}},
		{En: "Kukur Tihar", Ne: "कुकुर तिहार", Match: []string{"कुकुर तिहार", "कुकुरतिहार"}},
		// Only the explicit name: the source also writes गाई पूजा on
		// Govardhan day, so that spelling would date Laxmi Puja wrongly.
		{En: "Laxmi Puja", Ne: "लक्ष्मी पूजा", Match: []string{"लक्ष्मी पूजा", "लक्ष्मी पुजा", "लक्ष्मीपूजा"}},
		{En: "Govardhan Puja (Mha Puja)", Ne: "गोवर्द्धन पूजा", Match: []string{"गोवर्द्धन पूजा", "गोवर्धन पूजा", "गोवर्ध्वन पूजा", "म्ह पूजा", "म्हपूजा", "म्ह: पूजा", "गोरू पूजा"}},
		{En: "Bhai Tika", Ne: "भाइटीका", Match: []string{"भाइटीका", "भाईटीका", "भाइटिका", "भाई टिका", "भाई टीका"}},
	}},
	{Slug: "chhath", En: "Chhath", Ne: "छठ", Parts: []Part{
		{En: "Chhath Parwa", Ne: "छठ पर्व", Match: []string{"छठपर्व", "छठ पर्व"}},
	}},
	{Slug: "tamu-lhosar", En: "Tamu Lhosar", Ne: "तमु ल्होसार", Parts: []Part{
		{En: "Tamu Lhosar", Ne: "तमु ल्होसार", Match: []string{"तमु ल्होसार", "तमुल्होसार", "तमु ल्होछार", "तमुल्होछार"}},
	}},
	{Slug: "maghe-sankranti", En: "Maghe Sankranti", Ne: "माघे संक्रान्ति", Parts: []Part{
		{En: "Maghe Sankranti", Ne: "माघे संक्रान्ति", Match: []string{"माघे संक्रान्ति", "माघेसंक्रान्ति", "माघी पर्व", "माघीपर्व"}},
	}},
	{Slug: "sonam-lhosar", En: "Sonam Lhosar", Ne: "सोनाम ल्होसार", Parts: []Part{
		{En: "Sonam Lhosar", Ne: "सोनाम ल्होसार", Match: []string{"सोनाम ल्होसार", "सोनम् ल्होसार", "सोनाम ल्होछार", "तामाङ ल्होछार"}},
	}},
	{Slug: "saraswati-puja", En: "Saraswati Puja (Basanta Panchami)", Ne: "सरस्वती पूजा", Parts: []Part{
		{En: "Saraswati Puja", Ne: "सरस्वती पूजा", Match: []string{"सरस्वती पूजा", "वसन्तपञ्यमी", "वसन्तपञ्चमी", "श्रीपञ्चमी"}},
	}},
	{Slug: "maha-shivaratri", En: "Maha Shivaratri", Ne: "महाशिवरात्रि", Parts: []Part{
		{En: "Maha Shivaratri", Ne: "महाशिवरात्रि", Match: []string{"महाशिवरात्रि", "महा शिवरात्रि", "महाशिवरात्री"}},
	}},
	{Slug: "gyalpo-lhosar", En: "Gyalpo Lhosar", Ne: "ग्याल्पो ल्होसार", Parts: []Part{
		{En: "Gyalpo Lhosar", Ne: "ग्याल्पो ल्होसार", Match: []string{"ग्याल्पो ल्होसार", "घ्याल्पो ल्होसार", "ग्याल्पो ल्होछार"}},
	}},
	{Slug: "holi", En: "Holi (Fagu Purnima)", Ne: "होली (फागु पूर्णिमा)", Parts: []Part{
		{En: "Fagu Purnima", Ne: "फागु पूर्णिमा", Match: []string{"फागु पूर्णिमा", "फागुपूर्णिमा", "फागु पुर्णिमा", "पहाडी जिल्लामा होली"}},
	}},
	{Slug: "ghode-jatra", En: "Ghode Jatra", Ne: "घोडेजात्रा", Parts: []Part{
		{En: "Ghode Jatra", Ne: "घोडेजात्रा", Match: []string{"घोडेजात्रा", "घोडे जात्रा"}},
	}},
}

// Dates finds each part's day in a BS year: the first day, from Baishakh 1,
// whose festival text contains one of its spellings. ok is false for a part
// the year's text does not name.
func (f Major) Dates(year int) []MonthDay {
	out := make([]MonthDay, len(f.Parts))
	for month := 1; month <= 12; month++ {
		days, _ := Month(year, month)
		for day := 1; day <= 32; day++ {
			d, found := days[day]
			if !found || d.Name == "" {
				continue
			}
			for i, p := range f.Parts {
				if !out[i].OK && containsAny(d.Name, p.Match) {
					out[i] = MonthDay{Month: month, Day: day, OK: true}
				}
			}
		}
	}
	return out
}

// MonthDay is a day of a known BS year.
type MonthDay struct {
	Month, Day int
	OK         bool
}

func containsAny(s string, subs []string) bool {
	for _, sub := range subs {
		if strings.Contains(s, sub) {
			return true
		}
	}
	return false
}
