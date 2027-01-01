import assert from 'node:assert/strict'
import {readFile,writeFile,unlink} from 'node:fs/promises'
import {geoPlaces,mentions,groupMatches} from '../app/catalog.ts'
const id='0000000000000000001'
const file='../media/approved/'+id+'.txt'
const rows=geoPlaces(JSON.parse(await readFile('app/geonames.json','utf8')))
await writeFile(file,'We visited Battambang and stayed in Kampot.',{flag:'wx'})
try{
 const res=await fetch('http://127.0.0.1:3000/api/transcript?id='+id)
 assert.ok(res.ok)
 const {text,tags}=await res.json()
 assert.ok(tags.every(t=>text.includes(t)))
 const matches=mentions(rows,text,tags)
 assert.deepEqual(groupMatches(matches).map(group=>group[0].name).sort(),['Battambang','Kampot'])
 assert.equal(matches.filter(p=>p.name==='Kampot').length,2)
 if(process.env.REQUIRE_APPLE_NAMES==='true')assert.ok(tags.includes('Battambang')&&tags.includes('Kampot'))
 console.log('Cambodia fixture passed with',tags.length,'local model tags')
}finally{await unlink(file)}
