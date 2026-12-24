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
