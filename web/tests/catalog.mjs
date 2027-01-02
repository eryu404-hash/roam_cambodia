import test from 'node:test'
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {search,toggle} from '../app/catalog.ts'
const places=JSON.parse(readFileSync('../api/src/main/resources/places.json'))
test('Khmer search with category',()=>assert.deepEqual(search(places,'ភ្នំ','Nature').map(p=>p.id),['phnom-kulen']))
test('accent insensitive',()=>assert.equal(search(places,' tonle ','All').length,1))
test('filter excludes match',()=>assert.equal(search(places,'Bayon','Nature').length,0))
test('save and remove',()=>assert.deepEqual(toggle(toggle(['a'],'b'),'a'),['b']))
test('unique ids',()=>assert.equal(new Set(places.map(p=>p.id)).size,places.length))
import {videoLink,mentions} from '../app/catalog.ts'
test('recognizes post URL formats',()=>{
 for(const url of ['https://vt.tiktok.com/ABC/','https://www.tiktok.com/@user/video/123','https://www.instagram.com/reel/ABC/','https://facebook.com/watch?v=123'])assert.ok(videoLink(url))
})
test('rejects misleading hosts, profiles and invalid URLs',()=>{
 for(const url of ['https://tiktok.com.example.org/t/x','https://tiktok.com/@foo','https://evil@vt.tiktok.com/x','javascript:alert(1)','bad'])assert.equal(videoLink(url),null)
})
test('matches multiple bilingual names once',()=>assert.deepEqual(mentions(places,'#AngkorWat and ភ្នំគូលែន Angkor Wat').map(p=>p.id),['angkor-wat','phnom-kulen']))
test('no preset result',()=>assert.deepEqual(mentions(places,'Bayonet'),[]))
import {tiktokPlayer} from '../app/catalog.ts'
test('local variants and Khmer spaces',()=>{
 assert.deepEqual(mentions(places,'Angkor Vat, #KompongPluk, ភ្នំ​ គូលែន and Angkor Wat').map(p=>p.id),['angkor-wat','kampong-phluk','phnom-kulen'])
 assert.equal(search(places,'Kompong Pluk','All').length,1)
})
test('preview only uses the numeric TikTok ID',()=>{
 assert.equal(tiktokPlayer('https://www.tiktok.com/@scout2015/video/6718335390845095173?tracking=test'),'https://www.tiktok.com/player/v1/6718335390845095173?description=1&autoplay=0')
 for(const v of ['https://vt.tiktok.com/short','https://www.instagram.com/p/123','https://tiktok.com.fake/@test/video/123'])assert.equal(tiktokPlayer(v),null)
})
import {groupMatches} from '../app/catalog.ts'
const venues=JSON.parse(readFileSync('app/venues.json'))
test('missing local names never match arbitrary captions',()=>{
 assert.equal(mentions(venues,'zzz').length,0)
})
test('duplicate business names require branch selection',()=>{
 const groups=groupMatches(mentions(venues,'Today at Jungle Burger'))
 assert.ok(groups.some(g=>g.length===2&&g[0].name==='Jungle Burger'))
})
test('ordinary speech does not pin a single-word business',()=>{
 assert.deepEqual(mentions(venues,'Go upstairs and look for the brown ducks'),[])
 assert.ok(mentions(venues,'UP2U Guesthouse').some(p=>p.id==='osm-node-312076011'))
 assert.ok(mentions(venues,'ផ្ទះសំណាក់ យូភីធូយូ').some(p=>p.id==='osm-node-312076011'))
})
import {nameHints} from '../app/catalog.ts'
const all=[...places,...venues,...JSON.parse(readFileSync('app/sites.json'))]
test('regional Khmer and phonetic variants keep matching evidence',()=>{
 assert.equal(new Set(all.map(p=>p.id)).size,all.length)
 for(const phrase of ['Banteay Srey','ប្រាសាទបន្ទាយស្រី','បន្ទាយស្រី']){
  const matches=mentions(all,phrase)
  assert.deepEqual(matches.map(p=>p.name),['Banteay Srei Temple'])
  assert.ok(matches[0].evidence.includes(phrase))
 }
 assert.deepEqual(mentions(all,'Angkor Wat and Bayon').map(p=>p.id),['angkor-wat','bayon'])
})
test('unrecognized mentions are suggestions only, even with fabricated model output',()=>{
 const text='Visit Angkor Wat then go to Lotus Moon Cafe 📍ភ្នំសាកល្បង'
 const matches=mentions(all,text)
 assert.deepEqual(matches.map(p=>p.id),['angkor-wat'])
 assert.deepEqual(nameHints(text,matches,['Fake Place','<script>','Lotus Moon Cafe']),['Lotus Moon Cafe','ភ្នំសាកល្បង'])
})
import {geoPlaces} from '../app/catalog.ts'
const national=geoPlaces(JSON.parse(readFileSync('app/geonames.json')))
const resolveNames=(text,tags=[])=>mentions([...all,...national],text,tags).map(p=>p.name)
test('offline Cambodia geocoder supports Khmer and English without a provider',()=>{
 assert.deepEqual(resolveNames('From Phnom Penh to បាត់ដំបង').sort(),['Battambang','Phnom Penh'])
 assert.deepEqual(resolveNames('កោះរ៉ុងសន្លឹម'),['Koh Rong Sanloem'])
 assert.deepEqual(resolveNames('Koh Rong Sanloem'),['Koh Rong Sanloem'])
 assert.deepEqual(resolveNames('Koh Rong Sanloem then Koh Rong').sort(),['Koh Rong','Koh Rong Sanloem'])
 assert.deepEqual(resolveNames('Koh Rong and Koh Rong Sanloem').sort(),['Koh Rong','Koh Rong Sanloem'])
 assert.deepEqual(resolveNames('Angkor Wat and Bayon'),['Angkor Wat','Bayon'])
 assert.deepEqual(resolveNames('Nothing here',['Kampot']),[])
})

test('Kampot stays ambiguous across scripts and model availability',()=>{
 for(const text of ['Visit Kampot','ទៅកំពត']){
  for(const tags of [[],['Kampot']]){
   const groups=groupMatches(mentions(national,text,tags))
   assert.equal(groups.length,1)
   assert.deepEqual(groups[0].map(p=>p.category).sort(),['City','Town'])
  }
 }
})
import {cafes} from '../app/catalog.ts'
test('corroborated stops carry inference labels, weak clues do not create pins',()=>{
 const catalog=[...all,...national,...cafes]
 const text='Siem Reap. It is called Kyoto Matcha House. Matcha interior yellow building. Last stop is Ptech Kaboom Siem Reap. ក្បឿងសៀមរាប សាច់អាំង'
 const found=mentions(catalog,text)
 assert.deepEqual(found.map(p=>p.name),['Kyoto Matcha House','Matcha Atelier','Ptes Kbeung Siem Reap'])
 assert.ok(found.slice(1).every(p=>p.evidence.startsWith('Inferred')))
 assert.deepEqual(nameHints(text,found,['Kyoto Matcha']),[])
 assert.deepEqual(mentions(catalog,'Siem Reap matcha interior').map(p=>p.name),['Siem Reap'])
 assert.deepEqual(nameHints('stop is Silver Moon Cafe',[]),['Silver Moon Cafe'])
})
import {orderedResults} from '../app/catalog.ts'
const country=JSON.parse(readFileSync('app/extra-places.json')).map(([id,name,km,category,lat,lng])=>({id,name,km,category,lat,lng}))
const combined=[...all,...country,...cafes,...national]
test('Cambodia venue lookup distinguishes distant branches only with city context',()=>{
 const palace=text=>mentions(combined,text).filter(p=>p.name==='Royal Palace')
 assert.ok(palace('Royal Palace').length>=2)
 assert.deepEqual(palace('Royal Palace in Phnom Penh').map(p=>p.id),['osm-way-1315431760'])
 assert.ok(palace('Royal Palace in Phnom Penh and Kep').length>=2)
})
test('mixed stops keep first mention order from transcript through API',()=>{
 const found=mentions(combined,'សារមន្ទីរជាតិ then Angkor Vat and Kyoto Matcha House and Angkor Wat')
 const ids=found.map(p=>p.id)
 assert.deepEqual(ids,['osm-way-446075047','angkor-wat','cafe-kyoto-matcha-house'])
 assert.deepEqual(orderedResults(combined,ids).map(p=>p.id),ids)
 assert.deepEqual(mentions(combined,'No venues named here'),[])
})
test('generic descriptions and unrelated words across scripts do not create extra stops',()=>{
 assert.deepEqual(mentions(combined,'Good coffee at the market').map(p=>p.id),[])
 assert.deepEqual(mentions(combined,'អង្គរវត្ត និង បាយ័ន').map(p=>p.id),['angkor-wat','bayon'])
 assert.deepEqual(mentions(combined,'Angkor នៅទីនេះ Wat').map(p=>p.id),[])
})
test('Khmer travel narration does not pin greetings, generic descriptions or embedded city names',()=>{
 const spoken='សូមអរគុណ ធម្មជាតិដូចឋានសួគ៌ ព្រះវិហារ ព្រះពុទ្ធ សម័យអង្គរ បួងសួង'
 assert.deepEqual(mentions(combined,spoken).map(p=>p.name),[])
 assert.ok(mentions(combined,'ភោជនីយដ្ឋានអរគុណ').some(p=>p.id==='osm-node-4742601511'))
 assert.ok(mentions(combined,'ក្រុងសួង').some(p=>p.name==='Suong'))
})
test('Khmer temple tour groups alternative labels and avoids nearby duplicates and unrelated businesses',()=>{
 const stops=mentions(combined,'ប្រាសាទព្រះខ័ន ប្រាសាទភ្នំបាខែង អង្គរធំ')
 assert.equal(groupMatches(stops).filter(g=>g.some(p=>p.km==='ប្រាសាទព្រះខ័ន')).length,1)
 assert.equal(stops.filter(p=>p.name==='Phnom Bakheng').length,1)
 assert.equal(stops.filter(p=>p.name==='Bakheng Hill').length,0)
 assert.deepEqual(stops.filter(p=>p.name==='Angkor Thom').map(p=>p.id),['osm-way-1221842998'])
})
test('long Khmer sentences are not suggested as place names',()=>{
 assert.deepEqual(nameHints('ប្រាសាទហើយនៅចុងខាងស្ពានហ្នឹងមានផ្កាឈូកមានកំ',[]),[])
})
test('ignore URL search terms while preserving actual Khmer and English stops',()=>{
 const link='https://www.tiktok.com/@sample/video/123?q=Angkor+Wat+Kampot'
 assert.deepEqual(resolveNames(link),[])
 assert.deepEqual(resolveNames(link+' Bayon and បាត់ដំបង').sort(),['Battambang','Bayon'])
})

test('short Khmer landmark names and repeats preserve spoken order',()=>{
 const stops=mentions(places,'បាយ័ន រួចទៅគូលែន បន្ទាប់មកអង្គរវត្ត និងបាយ័ន')
 assert.deepEqual(stops.map(p=>p.id),['bayon','phnom-kulen','angkor-wat'])
 assert.match(stops[1].evidence,/គូលែន/)
})
test('separate Khmer venue suggestions at route transitions without inventing pins',()=>{
 const text='ទៅហាងកាហ្វេចន្ទ្រារួចទៅផ្សារផ្កាឈូកបន្ទាប់មកទៅប្រាសាទអង្គរវត្ត'
 const found=mentions(places,text)
 assert.deepEqual(found.map(p=>p.id),['angkor-wat'])
 assert.deepEqual(nameHints(text,found),['ហាងកាហ្វេចន្ទ្រា','ផ្សារផ្កាឈូក'])
})
test('English route cues support capitalized verbs and multiple stops',()=>{
 assert.deepEqual(nameHints('Visit Lotus Moon Cafe then Stop at River Star Hotel',[]),['Lotus Moon Cafe','River Star Hotel'])
})
import {pinEvidence} from '../app/catalog.ts'
test('travel clues are tentative and general mentions do not infer a mountain',()=>{
 assert.deepEqual(mentions(places,'ទឹកសុទ្ធគូលែន'),[])
 const [stop]=mentions(places,'ទៅគូលែន')
 assert.match(pinEvidence(stop),/^Check this suggestion.*គូលែន/)
 assert.match(pinEvidence(mentions(places,'ភ្នំគូលែន')[0]),/^Name match/)
 assert.match(pinEvidence(mentions(national,'Battambang')[0]),/^Area match/)
 assert.equal(pinEvidence(places[0]),'')
})

test('single-word local hotel matches require category context and retain ambiguity',()=>{
 const hotel=national.find(p=>p.name==='Amansara')
 for(const text of ['Stay at Amansara Hotel','សណ្ឋាគារ Amansara','ទៅសណ្ឋាគារAmansara']){
  const hits=mentions(national,text)
  assert.deepEqual(hits.map(p=>p.id),[hotel.id])
  assert.match(hits[0].evidence,/Inferred/)
 }
 assert.deepEqual(mentions(national,'I bought a diamond today'),[])
 assert.deepEqual(mentions(national,'Amansara Hotelier'),[])
 const duplicate={...hotel,id:'geo-duplicate',lat:12}
 assert.equal(groupMatches(mentions([hotel,duplicate],'Hotel Amansara'))[0].length,2)
})

test('a shorter island name keeps its own position after a longer name',()=>{
 for(const caption of ['Koh Rong Sanloem then Battambang then Koh Rong','កោះរ៉ុងសន្លឹម → បាត់ដំបង → កោះរ៉ុង']){
  assert.deepEqual(resolveNames(caption),['Koh Rong Sanloem','Battambang','Koh Rong'])
 }
})

test('resolving branches out of order preserves stop order and manual edits',async()=>{
 const {chooseBranch}=await import('../app/catalog.ts')
 const stops=groupMatches(mentions([...places,...venues],'Bayon then Jungle Burger then Angkor Wat'))
 const branch=stops.find(g=>g.length===2&&g[0].name==='Jungle Burger')
 const single=stops.filter(g=>g.length===1).flat()
 const added={...places[0],id:'added'}
 const chosen=chooseBranch([...single,added],stops,branch,branch[1].id)
 assert.deepEqual(chosen.map(p=>p.id),['bayon',branch[1].id,'angkor-wat','added'])
 const switched=chooseBranch(chosen.slice(1),stops,branch,branch[0].id)
 assert.deepEqual(switched.map(p=>p.id),[branch[0].id,'angkor-wat','added'])
 assert.deepEqual(chooseBranch(switched,stops,branch,'').map(p=>p.id),['angkor-wat','added'])
})

test('a tag alone cannot turn an ordinary word into a hotel pin',()=>{
 const text='We bought a Diamond today'
 const found=mentions(national,text,['Diamond'])
 assert.deepEqual(found,[])
 assert.deepEqual(nameHints(text,found,['Diamond']),['Diamond'])
 for(const phrase of ['We stayed at Amansara','We stayed at Amansara Hotel','ទៅសណ្ឋាគារAmansara']){
  const groups=groupMatches(mentions([...all,...national],phrase))
  assert.equal(groups.length,1)
  assert.equal(groups[0].length,2)
  assert.ok(groups[0].every(p=>p.name==='Amansara'&&p.evidence.startsWith('Inferred')))
 }
})
test('a later hotel cue does not move the pin to an earlier unrelated word',()=>{
 assert.deepEqual(resolveNames('A diamond ring, then Battambang, then Diamond Hotel'),['Battambang','Diamond'])
})
test('an earlier unrelated word does not move a later OpenStreetMap hotel',()=>{
 const hotel={...places[0],id:'osm-node-999',name:'Diamond',km:'',category:'Hotel'}
 assert.deepEqual(mentions([...places,hotel],'A diamond ring then Bayon then Diamond Hotel').map(p=>p.name),['Bayon','Diamond'])
})
