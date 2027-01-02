import {groupMatches,tiktokPlayer,type Place} from '../catalog.ts'

export type Case={url:string,expected:string,hints?:string[],found?:Place[],error?:string,ms?:number,source?:string,review?:Record<string,string>}
export function parseBatch(input:string):Case[]{
 const lines=input.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)
 if(!lines.length||lines.length>20)throw Error('Enter 1–20 links, one per line.')
 const seen=new Set<string>()
 return lines.map((line,index)=>{
  const [raw,expected='',...rest]=line.split('|').map(s=>s.trim())
  const player=tiktokPlayer(raw)
  if(!player||rest.length||!/^\/@[\w.-]+\/video\/\d+\/?$/.test(new URL(raw).pathname))
   throw Error('Check line '+(index+1)+'. Use a full TikTok post link and one optional | separator.')
  if(seen.has(player))throw Error('Duplicate video on line '+(index+1)+'.')
  seen.add(player)
  return {url:'https://www.tiktok.com'+new URL(raw).pathname,expected}
 })
}
const key=(s:string)=>s.normalize('NFD').toLowerCase().replace(/[\u0300-\u036f]/g,'').replace(/[^\p{L}\p{M}\p{N}]/gu,'')
export function grade(row:Case){
 if(!row.found||row.error)return null
 const expected=row.expected.split(',').map(s=>s.trim()).filter(s=>key(s))
 if(!expected.length&&row.expected.trim()!=='-')return null
 const groups=new Map<string,Place[]>()
 const aliases=new Map<string,string>()
 for(const places of groupMatches(row.found)){
  const id=key(places[0].name)
  groups.set(id,places)
  for(const p of places){
   aliases.set(key(p.name),id)
   if(key(p.km))aliases.set(key(p.km),id)
  }
 }
 const wanted=new Map(expected.map(name=>[aliases.get(key(name))??key(name),name]))
 const missing=[...wanted].filter(([id])=>!groups.has(id)).map(([,name])=>name)
 const extra=[...groups].filter(([id])=>!wanted.has(id)).map(([,ps])=>ps[0].name)
 return {missing,extra,correct:wanted.size-missing.length,exact:!missing.length&&!extra.length}
}

// Count reviewed coordinates separately from name-set correctness.
export function pinMetrics(batch:Case[]){
 let right=0,wrong=0,pending=0
 for(const row of batch){
  if(!row.found||row.error)continue
  for(const p of row.found){
   const mark=row.review?.[p.id]
   if(mark==='right')right++
   else if(mark==='wrong')wrong++
   else pending++
  }
 }
 const times=batch.filter(r=>r.source==='Link lookup'&&r.found&&!r.error&&Number.isFinite(r.ms))
  .map(r=>r.ms!).sort((a,b)=>a-b)
 return {right,wrong,pending,wrongPercent:right+wrong?100*wrong/(right+wrong):null,
  timed:times.length,p90:times.length?times[Math.ceil(times.length*.9)-1]:null}
}

export function missRate(batch:Case[]){
 let missed=0,total=0
 for(const row of batch){
  const score=grade(row)
  if(!score)continue
  missed+=score.missing.length
  total+=score.correct+score.missing.length
 }
 return total?100*missed/total:null
}
