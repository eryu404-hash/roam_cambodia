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
 assert.deepEqual(mentions(places,'Angkor Vat, #KompongPluk, ភ្នំ​ គូលែន and Angkor Wat').map(p=>p.id),['angkor-wat','phnom-kulen','kampong-phluk'])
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
