"""Run from web with the Cambodia Overpass JSON snapshot as argument."""
import json, re, sys
from pathlib import Path

def load(name):
    return json.loads(Path(name).read_text())

existing = load('app/sites.json') + load('app/venues.json')
known = {p['id'] for p in existing}
reserved = {p['name'].casefold() for p in load('../api/src/main/resources/places.json')}
reserved.update(['good coffee','pagoda','coffee shop','food court','coffee house','local restaurant','tourist attraction','night market','old market','central market','bus station','gas station','coffee and tea','ice cream','fried rice','street food','siem reap','temple','restaurant','coffee shop','guest house','phnom penh','angkor wat temple','ta prohm temple','bayon temple'])
rows = []
for p in load(sys.argv[1])['elements']:
    ident = 'osm-' + p['type'] + '-' + str(p['id'])
    if ident in known:
        continue
    t = p['tags']
    point = p.get('center',p)
    name = (t.get('name:en') or t['name']).strip()
    km = (t.get('name:km') or (t['name'] if re.search('[ក-៿]',t['name']) else '')).strip()
    if name.casefold() in reserved or len(name)>72 or len(km)>72 or re.search(r'[@<>/]|https|\d{5}|[\r\n]',name+km):
        continue
    if not re.search(r'[A-Za-zក-៿]',name) or len(name)<4:
        continue
    if not km and len(name.split())<2:
        continue
    if km in ('សារមន្ទី','សារមន្ទីរ','វត្ត','ផ្សារ','សណ្ឋាគារ','កាហ្វេ','ប្រាសាទ','ភោជនីយដ្ឋាន','ហាងកាហ្វេ','ទឹកធ្លាក់'):
        km=''
    if km and not re.search('[ក-៿]',km):
        km=''
    cat=t.get('amenity') or t.get('tourism') or 'Landmark'
    rows.append([ident,name,km,cat.replace('_',' ').title(),point['lat'],point['lon']])
Path('app/extra-places.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')).replace('],[','],\n[')+'\n')
print(len(rows))
