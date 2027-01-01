import {test} from 'node:test'
import assert from 'node:assert/strict'
import {probe} from '../integration/tiktok-provider.mjs'
const url='https://www.tiktok.com/@fixture/video/123?q=Bayon'
test('remove tracking and never match URL text',async()=>{
 const result=await probe(url,'test','native',async endpoint=>{
  assert.equal(new URL(endpoint).searchParams.get('url'),url.split('?')[0])
  return Response.json({content:'No places here'})
 })
 assert.deepEqual(result.candidates,[])
})
test('queued Khmer and English matches',async()=>{
 const queue=[Response.json({jobId:'abc'},{status:202}),Response.json({status:'processing'}),Response.json({status:'completed',result:{content:'ភ្នំគូលែន Angkor Wat'}})]
 const result=await probe(url,'test','auto',async()=>queue.shift(),async()=>{})
 assert.deepEqual(result.candidates.map(c=>c.id),['phnom-kulen','angkor-wat'])
})
test('missing credentials, bad URLs and unavailable transcripts',async()=>{
 await assert.rejects(probe(url,''),/Missing/)
 await assert.rejects(probe('https://example.com','test'),/TikTok/)
 await assert.rejects(probe(url,'test','native',async()=>new Response(null,{status:206})),/unavailable/)
})

import {lookupFailure} from '../server/transcript.mjs'
test('slow transcript, catalog outage and account errors have separate messages',()=>{
 const errors=[new DOMException('slow','TimeoutError'),...['Catalog unavailable','Provider HTTP 401','Provider HTTP 402','Provider HTTP 429'].map(x=>new Error(x))]
 const failures=errors.map(lookupFailure)
 assert.deepEqual(failures.map(([code])=>code),[504,503,502,502,429])
 assert.equal(new Set(failures.map(([,message])=>message)).size,5)
})
import {localNames} from '../server/local-names.mjs'
test('optional model only uses loopback and fails gracefully',async()=>{
 assert.deepEqual(await localNames('x','model',async url=>{
  assert.equal(url,'http://127.0.0.1:11434/api/generate')
  return Response.json({response:'{"names":["Lotus Moon"]}'})
 }),['Lotus Moon'])
 assert.deepEqual(await localNames('x','model',async()=>{throw Error()}),[])
})
import {expandTikTok} from '../server/share-link.mjs'
test('share links resolve only through permitted TikTok URLs without tracking',async()=>{
 const calls=[]
 const resolve=async path=>{calls.push(path);return Response.redirect('https://www.tiktok.com/@sample/video/987?q=Bayon')}
 assert.equal(await expandTikTok('https://vt.tiktok.com/demo/?t=tracking',resolve),'https://www.tiktok.com/@sample/video/987')
 assert.deepEqual(calls,['https://vt.tiktok.com/demo/'])
 for(const endpoint of ['https://example.com','http://127.0.0.1','https://www.tiktok.com.example.org/@test/video/1']){
  let count=0
  assert.equal(await expandTikTok('https://vm.tiktok.com/example',async()=>{count++;return Response.redirect(endpoint)}),null)
  assert.equal(count,1)
 }
})
