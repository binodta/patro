#!/usr/bin/env python3
"""Builds the birth places of /kundali: Nepal's 77 district headquarters.

  python3 tools/kundali/places.py <NP.txt from download.geonames.org/export/dump/NP.zip>

Coordinates are GeoNames' (CC BY 4.0). Each headquarters is looked up by name
inside its own district, so a village of the same name elsewhere is never
taken. Writes apps/tools/src/lib/kundali/places.json.
"""

import json
import sys
from pathlib import Path

OUT = Path(__file__).resolve().parents[2] / "apps/tools/src/lib/kundali/places.json"

# A name with * is looked up in all of Nepal: GeoNames files Besisahar, whose
# coordinates are right, under the wrong district.
# district, Nepali, GeoNames' district, headquarters, Nepali, names to look up
ROWS = """
Taplejung|ताप्लेजुङ|Taplejung|Phungling|फुङलिङ|Phungling,Taplejung
Panchthar|पाँचथर|Panchthar|Phidim|फिदिम|Phidim
Ilam|इलाम|Ilam|Ilam|इलाम|Ilam
Jhapa|झापा|Jhapa|Bhadrapur|भद्रपुर|Bhadrapur
Morang|मोरङ|Morang|Biratnagar|विराटनगर|Biratnagar
Sunsari|सुनसरी|Sunsari|Inaruwa|इनरुवा|Inaruwa
Dhankuta|धनकुटा|Dhankuta|Dhankuta|धनकुटा|Dhankuta
Terhathum|तेह्रथुम|Terathum|Myanglung|म्याङलुङ|Myanglung,Terhathum
Sankhuwasabha|सङ्खुवासभा|Sankhuwasabha|Khandbari|खाँदबारी|Khandbari
Bhojpur|भोजपुर|Bhojpur|Bhojpur|भोजपुर|Bhojpur
Solukhumbu|सोलुखुम्बु|Solukhumbu|Salleri|सल्लेरी|Salleri
Okhaldhunga|ओखलढुङ्गा|Okhaldhunga|Okhaldhunga|ओखलढुङ्गा|Okhaldhunga
Khotang|खोटाङ|Khotang|Diktel|दिक्तेल|Diktel
Udayapur|उदयपुर|Udayapur|Gaighat|गाईघाट|Gaighat,Triyuga
Saptari|सप्तरी|Saptari|Rajbiraj|राजविराज|Rajbiraj
Siraha|सिराहा|Siraha|Siraha|सिराहा|Siraha
Dhanusha|धनुषा|Dhanusa|Janakpur|जनकपुर|Janakpur
Mahottari|महोत्तरी|Mahottari|Jaleshwar|जलेश्वर|Jaleshwar,Jaleswar
Sarlahi|सर्लाही|Sarlahi|Malangwa|मलङ्गवा|Malangwa
Rautahat|रौतहट|Rautahat|Gaur|गौर|Gaur
Bara|बारा|Bara|Kalaiya|कलैया|Kalaiya
Parsa|पर्सा|Parsa|Birgunj|वीरगञ्ज|Birgunj,Birganj
Dolakha|दोलखा|Dolakha|Charikot|चरिकोट|Charikot
Ramechhap|रामेछाप|Ramechhap|Manthali|मन्थली|Manthali
Sindhuli|सिन्धुली|Sindhuli|Sindhulimadhi|सिन्धुलीमाढी|Sindhulimadi,Sindhulimadhi,Sindhuli Madhi,Kamalamai,Kamalāmāi
Kavrepalanchok|काभ्रेपलाञ्चोक|Kavrepalanchok|Dhulikhel|धुलिखेल|Dhulikhel
Sindhupalchok|सिन्धुपाल्चोक|Sindhupalchowk|Chautara|चौतारा|Chautara
Rasuwa|रसुवा|Rasuwa|Dhunche|धुन्चे|Dhunche
Nuwakot|नुवाकोट|Nuwakot|Bidur|विदुर|Bidur
Dhading|धादिङ|Dhading|Dhading Besi|धादिङबेसी|Dhading Besi,Dhadingbesi,Dhading Bensi,Dhading
Chitwan|चितवन|Chitwan|Bharatpur|भरतपुर|Bharatpur
Makwanpur|मकवानपुर|Makwanpur|Hetauda|हेटौँडा|Hetauda
Bhaktapur|भक्तपुर|Bhaktapur|Bhaktapur|भक्तपुर|Bhaktapur
Lalitpur|ललितपुर|Lalitpur|Lalitpur|ललितपुर|Lalitpur,Patan
Kathmandu|काठमाडौँ|Kathmandu|Kathmandu|काठमाडौँ|Kathmandu
Gorkha|गोरखा|Gorkha|Gorkha|गोरखा|Gorkha
Lamjung|लमजुङ|Lamjung|Besisahar|बेसीसहर|*Besisahar
Tanahun|तनहुँ|Tanahun|Damauli|दमौली|Damauli
Syangja|स्याङ्जा|Syangja|Syangja|स्याङ्जा|Syangja,Putalibazar,Putalibajar
Kaski|कास्की|Kaski|Pokhara|पोखरा|Pokhara
Manang|मनाङ|Manag|Chame|चामे|Chame
Mustang|मुस्ताङ|Mustang|Jomsom|जोमसोम|Jomsom,Jomosom
Myagdi|म्याग्दी|Myagdi|Beni|बेनी|Beni
Parbat|पर्वत|Parbat|Kusma|कुश्मा|Kusma,Kushma
Baglung|बागलुङ|Baglung|Baglung|बागलुङ|Baglung
Nawalpur|नवलपुर|Nawalparasi|Kawasoti|कावासोती|Kawasoti,Kawaswoti
Parasi|परासी|Nawalparasi|Parasi|परासी|Parasi,Ramgram
Rupandehi|रुपन्देही|Rupandehi|Bhairahawa|भैरहवा|Bhairahawa,Siddharthanagar
Kapilvastu|कपिलवस्तु|Kapilbastu|Taulihawa|तौलिहवा|Taulihawa
Palpa|पाल्पा|Palpa|Tansen|तानसेन|Tansen
Arghakhanchi|अर्घाखाँची|Arghakhanchi|Sandhikharka|सन्धिखर्क|Sandhikhark
Gulmi|गुल्मी|Gulmi|Tamghas|तम्घास|Tamghas
Rukum East|रुकुम पूर्व|Rukum|Rukumkot|रुकुमकोट|Rukumkot
Rolpa|रोल्पा|Rolpa|Liwang|लिवाङ|Liwang,Libang
Pyuthan|प्युठान|Pyuthan|Pyuthan Khalanga|प्युठान खलङ्गा|Pyuthan,Khalanga
Dang|दाङ|Dang|Ghorahi|घोराही|Ghorahi,Tribhuvannagar
Banke|बाँके|Banke|Nepalgunj|नेपालगञ्ज|Nepalgunj,Nepalganj
Bardiya|बर्दिया|Bardiya|Gulariya|गुलरिया|Gulariya
Dolpa|डोल्पा|Dolpa|Dunai|दुनै|Dunai
Mugu|मुगु|Mugu|Gamgadhi|गमगढी|Gamgadhi,Gumgadhi
Humla|हुम्ला|Humla|Simikot|सिमकोट|Simikot
Jumla|जुम्ला|Jumla|Jumla Khalanga|जुम्ला खलङ्गा|Jumla,Khalanga
Kalikot|कालिकोट|Kalikot|Manma|मान्म|Manma
Dailekh|दैलेख|Dailekh|Dailekh|दैलेख|Dailekh
Jajarkot|जाजरकोट|Jajarkot|Jajarkot Khalanga|जाजरकोट खलङ्गा|Jajarkot,Khalanga
Rukum West|रुकुम पश्चिम|Rukum|Musikot|मुसिकोट|Musikot,Rukum,Khalanga
Salyan|सल्यान|Salyan|Salyan Khalanga|सल्यान खलङ्गा|Salyan,Khalanga,Sallyan
Surkhet|सुर्खेत|Surkhet|Birendranagar|वीरेन्द्रनगर|Birendranagar,Surkhet
Bajura|बाजुरा|Bajura|Martadi|मार्तडी|Martadi
Bajhang|बझाङ|Bajhang|Chainpur|चैनपुर|Chainpur
Achham|अछाम|Achham|Mangalsen|मङ्गलसेन|Mangalsen
Doti|डोटी|Doti|Dipayal|दिपायल|Dipayal
Kailali|कैलाली|Kailali|Dhangadhi|धनगढी|Dhangadhi
Kanchanpur|कञ्चनपुर|Kanchanpur|Mahendranagar|महेन्द्रनगर|Mahendranagar,Bhimdatta,Bhim Datta
Dadeldhura|डडेल्धुरा|Dadeldhura|Dadeldhura|डडेल्धुरा|Dadeldhura,Amargadhi
Baitadi|बैतडी|Baitadi|Baitadi|बैतडी|Baitadi,Dasharathchand,Dasarathchand
Darchula|दार्चुला|Darchula|Darchula Khalanga|दार्चुला खलङ्गा|Darchula,Khalanga
"""
RANK = ["PPLC", "PPLA", "PPLA2", "PPLA3", "PPLA4", "PPL", "PPLX", "PPLL"]


def main() -> None:
    dump = Path(sys.argv[1])
    codes: dict[str, set[str]] = {}
    seats: list[list[str]] = []
    for line in dump.read_text(encoding="utf-8").splitlines():
        f = line.split("\t")
        if f[7] == "ADM2":
            for n in [f[1], f[2], *f[3].split(",")]:
                codes.setdefault(n.replace(" District", "").lower(), set()).add(f[11])
        elif f[6] == "P" and f[7] in RANK:
            seats.append(f)
    out, bad = [], []
    for row in ROWS.strip().splitlines():
        en, ne, district, seat, seat_ne, names = row.split("|")
        within = codes.get(district.lower(), set())
        for name in names.split(","):
            hits = [f for f in seats if (name[0] == "*" or f[11] in within) and name.strip("*").lower() in [n.strip().lower() for n in [f[1], f[2], *f[3].split(",")]]]
            if hits:
                break
        else:
            bad.append(f"{en}: {seat} not found in {sorted(within)}")
            continue
        hits.sort(key=lambda f: (-int(f[14] or 0), RANK.index(f[7])))
        f = hits[0]
        print(f"{en:16}{seat:20}{f[7]:6}{f[4]:>9} {f[5]:>9}  pop {f[14]:>7}  hits {len(hits)}  {f[1]}")
        out.append({"en": en, "ne": ne, "seat": {"en": seat, "ne": seat_ne}, "lat": round(float(f[4]), 3), "lon": round(float(f[5]), 3)})
    if bad:
        sys.exit("\n".join(bad))
    if len(out) != 77:
        sys.exit(f"{len(out)} districts, not 77")
    OUT.write_text("[\n" + ",\n".join("  " + json.dumps(p, ensure_ascii=False) for p in out) + "\n]\n", encoding="utf-8")


main()
