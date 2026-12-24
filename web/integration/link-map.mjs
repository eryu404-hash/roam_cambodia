import {strict as assert} from 'node:assert'
import {writeFile,unlink} from 'node:fs/promises'
import {mentions,tiktokPlayer} from '../app/catalog.ts'
const api='http://127.0.0.1:3000/api/'
const places=await (await fetch(api+'v1/places')).json()
const id='0000000000000000000'
const player=tiktokPlayer('https://www.tiktok.com/@fixture/video/'+id+'?q=Bayon')
const lookup=()=>fetch(api+'transcript?id='+new URL(player).pathname.split('/').pop())
const file='../media/approved/'+id+'.txt'
await writeFile(file,'Angkor Wat and ភ្នំគូលែន. Angkor Wat.',{flag:'wx'})
try{
 const text=(await (await lookup()).json()).text
 const pins=mentions(places,text)
 assert.deepEqual(pins.map(p=>p.id),['angkor-wat','phnom-kulen'])
 assert.ok(pins.every(p=>Number.isFinite(p.lat)&&Number.isFinite(p.lng)))
}finally{await unlink(file)}
assert.equal((await lookup()).status,404)
assert.equal((await fetch(api+'transcript?id=bad')).status,400)
console.log('Two unique candidates with coordinates, missing and invalid IDs passed')
