import test from 'node:test'
import assert from 'node:assert/strict'
import {historyIds,replay} from '../app/history.ts'
import {groupMatches} from '../app/catalog.ts'
const places=[{id:'a',name:'North',km:'ហាង'},{id:'b',name:'South',km:'ហាង'},{id:'c',name:'Hill',km:''}]
const row={video:'123',time:1,ids:['ka','kb','ic']}
test('history preserves ordering, ambiguity and uncertainty without retaining transcript text',()=>{
 const result=replay(row,places,{})
 assert.deepEqual(groupMatches(result.places).map(g=>g.length),[2,1])
 assert.match(result.places[2].evidence,/^Inferred/)
 assert.deepEqual(historyIds(result.places),row.ids)
 assert.deepEqual(historyIds([{id:'a',evidence:'Inferred · private text'}]),['ia'])
})
test('saved corrections override earlier results, including an empty correction',()=>{
 assert.deepEqual(replay(row,places,{'123':['b']}).places.map(p=>p.id),['b'])
 assert.deepEqual(replay(row,places,{'123':[]}).places,[])
 assert.equal(replay(row,places,{'123':['missing']}),null)
})
test('missing branch blocks automatic replay and empty imports stay empty',()=>{
 assert.equal(replay(row,places.slice(1),{}),null)
 assert.deepEqual(replay({...row,ids:[]},places,{}).places,[])
})
