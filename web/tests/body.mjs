import test from 'node:test'
import assert from 'node:assert/strict'
import {readLimited} from '../server/body.mjs'
test('upload limit counts actual streamed bytes and rejects incomplete bodies',async()=>{
 let cancelled=false
 const stream=new ReadableStream({start(c){c.enqueue(new Uint8Array(2));c.enqueue(new Uint8Array(3))},cancel(){cancelled=true}})
 assert.equal(await readLimited(stream,4,4),null)
 assert.ok(cancelled)
 assert.equal(await readLimited(new Response('abc').body,4,4),null)
 assert.equal(await readLimited(new Response('abc').body,3,2),null)
 assert.deepEqual(await readLimited(new Response('abc').body,3,3),new TextEncoder().encode('abc'))
})

import {readLink} from '../server/body.mjs'
test('reject broken UTF-8, invalid JSON and size mismatches before link processing',async()=>{
 const body=new TextEncoder().encode('{"url":"test"}')
 const read=(bytes,size=bytes.length)=>readLink(new Response(bytes),size)
 assert.deepEqual(await read(body),{url:'test'})
 assert.equal(await read(body,body.length+1),null)
 assert.equal(await read(body,8193),null)
 assert.equal(await read(body.slice(1)),null)
 assert.equal(await read(Uint8Array.of(34,255,34)),null)
})
