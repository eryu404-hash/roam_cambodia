import assert from 'node:assert/strict'
import {writeFile,unlink} from 'node:fs/promises'
import {randomInt} from 'node:crypto'
import {entries,decide} from '../server/spellings.mjs'

const origin=process.env.ROAM_TEST_ORIGIN??'http://127.0.0.1:3408'
assert.match(origin,/^http:\/\/127\.0\.0\.1:\d+$/)
const id='0000'+randomInt(100000000)
const alias='Example '+Array.from({length:10},()=>String.fromCharCode(97+randomInt(26))).join('')
const fixture='../media/approved/'+id+'.txt'
const send=(body,from=origin)=>fetch(origin+'/api/spellings',{method:'POST',headers:{origin:from,'content-type':'application/json'},body:JSON.stringify(body)})
const lookup=async()=> (await (await fetch(origin+'/api/transcript?id='+id)).json()).reviewed
const item={alias,id:'bayon'}
await writeFile(fixture,'Visit '+alias,{flag:'wx'})
try{
 assert.equal((await send(item,'https://example.org')).status,403)
 assert.equal((await send({...item,video:id})).status,422)
 assert.equal((await send(item)).status,202)
 assert.deepEqual(await lookup(),[])
 const row=(await entries()).find(r=>r.alias===alias.toLowerCase())
 await decide(row.token,'approve')
 assert.deepEqual(await lookup(),['Bayon'])
 await decide(row.token,'revoke')
 assert.deepEqual(await lookup(),[])
 console.log('Origin and extra fields rejected, pending hidden, approved visible, revoked hidden')
}finally{
 await unlink(fixture)
 const row=(await entries()).find(r=>r.alias===alias.toLowerCase())
 if(row)await decide(row.token,row.state==='approved'?'revoke':'reject')
}
