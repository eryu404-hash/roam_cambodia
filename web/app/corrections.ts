import type {Place} from './catalog'

export function correctionKey(id:string){
 if(!/^\d{1,22}$/.test(id))throw Error('Invalid video ID')
 return 'roam.review.v1.'+id
}

export function encodeStops(stops:Place[]){
 return JSON.stringify(stops.map(p=>p.id))
}

export function restoreStops(catalog:Place[],raw:string|null):Place[]|null{
 if(!raw||raw.length>65536)return null
 try{
  const ids:unknown=JSON.parse(raw)
  if(!Array.isArray(ids)||ids.length>catalog.length||new Set(ids).size!==ids.length)return null
  const index=new Map(catalog.map(p=>[p.id,p]))
  const result:Place[]=[]
  for(const id of ids){
   const p=index.get(id)
   if(!p)return null
   result.push({...p,evidence:'Added by you · saved review'})
  }
  return result
 }catch{return null}
}
