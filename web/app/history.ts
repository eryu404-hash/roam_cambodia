import type {Place} from './catalog'
import {restoreStops} from './corrections.ts'

export type ImportRow={video:string,time:number,ids:string[]}

// Preserve match type for map review without persisting provider text.
export function historyIds(places:Place[]){
 return places.map(p=>(p.evidence?.startsWith('Inferred')?'i':p.evidence?.startsWith('Khmer name')?'k':'n')+p.id)
}

export function replay(row:ImportRow,catalog:Place[],reviews:Record<string,string[]>){
 const correction=reviews[row.video]
 const ids=correction??row.ids.map(id=>id.slice(1))
 const places=restoreStops(catalog,JSON.stringify(ids))
 if(!places)return null
 if(!correction)places.forEach((p,i)=>{
  const kind=row.ids[i][0]
  p.evidence=kind==='i'?'Inferred · previous import':kind==='k'?'Khmer name · '+p.km:'Name · previous import'
 })
 return {places,corrected:correction!==undefined}
}
