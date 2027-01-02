import test from 'node:test'
import assert from 'node:assert/strict'
import {correctionKey,encodeStops,restoreStops} from '../app/corrections.ts'
const places=[{id:'a',name:'First'},{id:'b',name:'Second'}]
test('private corrections store only ordered IDs and reject stale or malformed records',()=>{
 const raw=encodeStops([places[1],places[0]])
 assert.equal(raw,'["b","a"]')
 assert.deepEqual(restoreStops(places,raw).map(p=>p.name),['Second','First'])
 assert.deepEqual(restoreStops(places,'[]'),[])
 for(const value of [null,'bad','{}','["a","a"]','["missing","a"]','[{}]'])assert.equal(restoreStops(places,value),null)
 assert.equal(correctionKey('12'),'roam.review.v1.12')
 assert.throws(()=>correctionKey('12?q=secret'))
 assert.notEqual(correctionKey('12'),correctionKey('13'))
})
