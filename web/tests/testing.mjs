import assert from 'node:assert/strict'
import test from 'node:test'
import {parseBatch,grade} from '../app/testing/score.ts'
const url='https://www.tiktok.com/@fixture/video/123'
test('batch removes tracking and rejects duplicate, invalid and excessive requests',()=>{
 assert.deepEqual(parseBatch(url+'?q=Bayon | Kep'),[{url,expected:'Kep'}])
 for(const raw of ['',url+'\n'+url+'?test',url.replace('.com','.com.fake'),Array.from({length:21},(_,i)=>url+i).join('\n')])assert.throws(()=>parseBatch(raw))
})
test('unlabeled, pending and failed cases never affect accuracy',()=>{
 for(const row of [{expected:'Kep'},{expected:'',found:[]},{expected:'Kep',found:[],error:'Offline'}])assert.equal(grade(row),null)
 assert.ok(grade({expected:'-',found:[]}).exact)
})
test('Khmer and English names and duplicate branches score once',()=>{
 const found=[{name:'Kampot',km:'កំពត'},{name:'Kampot',km:'កំពត'},{name:'Bayon',km:'បាយ័ន'}]
 assert.deepEqual(grade({expected:'កំពត, Kampot, Kep',found}),{correct:1,missing:['Kep'],extra:['Bayon'],exact:false})
})
test('one spoken Khmer name with two English labels scores once',()=>{
 const found=['Prasat Preah Khan (Toap Svay)','Preah Khan'].map(name=>({name,km:'ប្រាសាទព្រះខ័ន',evidence:'Khmer name · ប្រាសាទព្រះខ័ន'}))
 assert.equal(grade({expected:'Preah Khan',found}).exact,true)
 assert.equal(grade({expected:'ប្រាសាទព្រះខ័ន',found}).correct,1)
})
