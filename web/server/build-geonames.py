"""Reduce an operator-supplied GeoNames KH.zip to local travel lookups."""
import json, re, sys, zipfile
from pathlib import Path

types = dict(PPLA='City', PPLC='City', PPLA2='Town', ISL='Island', MT='Mountain',
             PK='Peak', TMPL='Temple', PGDA='Pagoda', FALLS='Waterfall', HTL='Hotel',
             BCH='Beach', HSTS='Historic site', RUIN='Ruin', PRK='Park', NTPK='National park')
# Dump alternates can be unrelated or lack Khmer marks. Use curated forms only.
khmer = dict(zip('Phnom Penh|Ta Khmau|Takeo|Svay Rieng|Suong|Stung Treng|Sisophon|Siem Reap|Sen Monorom|Prey Veng|Pursat|Samraong|Tbeng Meanchey|Pailin|Kep|Koh Kong|Kratié|Kampot|Kampong Thom|Kampong Speu|Sihanoukville|Kampong Chhnang|Kampong Cham|Banlung|Battambang|Koh Rong|Koh Rong Sanloem'.split('|'),
                 'ភ្នំពេញ តាខ្មៅ តាកែវ ស្វាយរៀង សួង ស្ទឹងត្រែង សិរីសោភ័ណ សៀមរាប សែនមនោរម្យ ព្រៃវែង ពោធិ៍សាត់ សំរោង ត្បែងមានជ័យ ប៉ៃលិន កែប កោះកុង ក្រចេះ កំពត កំពង់ធំ កំពង់ស្ពឺ ព្រះសីហនុ កំពង់ឆ្នាំង កំពង់ចាម បានលុង បាត់ដំបង កោះរ៉ុង កោះរ៉ុងសន្លឹម'.split()))
rows = []
with zipfile.ZipFile(sys.argv[1]) as archive:
    for line in archive.read('KH.txt').decode().splitlines():
        ident, name, ascii_name, alt, lat, lon, _, code, country, *_ = line.split('\t')
        if code not in types or country != 'KH' or not 10 <= float(lat) <= 14.8 or not 102 <= float(lon) <= 107.7:
            continue
        if not re.fullmatch(r"[\w .’'()-]{3,80}", name) or name in ('Angkor Wat','Bayon','Ta Prohm'):
            continue
        km = khmer.get(name,'')
        rows.append([ident, name, km, types[code], float(lat), float(lon)])
Path('app/geonames.json').write_text(json.dumps(rows,ensure_ascii=False, separators=(',',':')).replace('],[','],\n[')+'\n')
print(len(rows))
