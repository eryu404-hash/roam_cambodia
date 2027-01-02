import {test} from 'node:test'
import assert from 'node:assert/strict'
import {mkdtemp,rm} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {nearby} from '../app/nearby.ts'
import {submit,decide,entries,suggestions} from '../server/spellings.mjs'

test('nearby excludes duplicate venues, distant places and unrelated categories',()=>{
 const origin={id:'a',name:'Temple',lat:13,lng:103,category:'Temples'}
 const place=(id,lat,category='Cafe',name=id)=>({...origin,id,name,lat,category})
 const list=[origin,place('far',14),place('coffee',13.002),place('same',13.0021,'Cafe','Coffee'),place('meal',13.001,'Restaurant'),place('cash',13.001,'Bank')]
 const result=nearby(origin,list,'All')
 assert.deepEqual(result.map(r=>r.place.id),['meal','coffee'])
 assert.ok(result[0].metres>=110&&result[0].metres<=112)
 assert.deepEqual(nearby(origin,list,'Cafés').map(r=>r.place.id),['coffee'])
})
test('public spelling requires explicit review, literal evidence, no personal fields and no competing match',async()=>{
 const dir=await mkdtemp(join(tmpdir(),'roam-words-'))
 try{
  const item={alias:'Bai Yon Temple',id:'bayon'}
  await assert.rejects(submit({...item,video:'123'},dir))
  await assert.rejects(submit({...item,alias:'https://example.com'},dir))
  await assert.rejects(submit({...item,id:'missing'},dir))
  const token=await submit(item,dir)
  assert.equal(await submit(item,dir),token)
  assert.equal((await entries(dir)).length,1)
  assert.deepEqual(await suggestions('Bai Yon Temple',[],dir),[])
  await decide(token,'approve',dir)
  assert.deepEqual(await suggestions('At Bai Yon Temple!',[],dir),['Bayon'])
  assert.deepEqual(await suggestions('https://example.com/Bai-Yon-Temple',[],dir),[])
  assert.deepEqual(await suggestions('Bai Yon Temples',[],dir),[])
  assert.deepEqual(await suggestions('Bai Yon Temple',['bayon'],dir),[])
  const other=await submit({...item,id:'angkor-wat'},dir)
  await assert.rejects(decide(other,'approve',dir))
  await decide(token,'revoke',dir)
  assert.deepEqual(await suggestions('Bai Yon Temple',[],dir),[])
 }finally{await rm(dir,{recursive:true,force:true})}
})
