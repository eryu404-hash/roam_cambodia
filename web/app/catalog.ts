export type Place={id:string;name:string;km:string;category:string;description:string;lng:number;lat:number}

const aliases:Record<string,string[]>={
 'angkor-wat':['Angkor Vat','Angkorwat'],
 'phnom-kulen':['Phnom Koulen','Kulen Mountain'],
 'kampong-phluk':['Kompong Phluk','Kampong Pluk','Kompong Pluk'],
 'ta-prohm':['Ta Prom','Taprohm'],
 'tonle-sap':['Tonlesap','Tonle Sap Lake']
}
const variants=(p:Place)=>[p.name,p.km,...(aliases[p.id]??[])]
const visible=(s:string)=>s.replace(/[\u200b\ufeff]/g,'')
export function search(list:Place[],query:string,category:string){
  const normalize=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
  const text=normalize(visible(query.trim()))
  return list.filter(p=>(category==='All'||p.category===category)&&
    normalize(visible([...variants(p),p.category].join(' '))).includes(text))
}

export function toggle(ids:string[],id:string){
  return ids.includes(id)?ids.filter(x=>x!==id):[...ids,id]
}

export function videoLink(raw:string){
 try {
  const u=new URL(raw.trim())
  if(u.protocol!=='https:'||u.username||u.password||u.port)return null
  const host=u.hostname.replace(/^www\./,'')
  const path=u.pathname
  const valid=(
    (['vm.tiktok.com','vt.tiktok.com'].includes(host)&&/^\/[\w-]+\/?$/.test(path))||
    (['tiktok.com','m.tiktok.com'].includes(host)&&/^\/(?:@[\w.-]+\/video\/\d+|t\/[\w-]+|v\/\d+\.html)\/?$/.test(path))||
    (host==='instagram.com'&&/^\/(?:reel|p)\/[\w-]+\/?$/.test(path))||
    (['facebook.com','m.facebook.com'].includes(host)&&(/^\/(?:reel|share\/r|share\/v|[\w.-]+\/videos)\/[\w-]+\/?$/.test(path)||(/^\/watch\/?$/.test(path)&&/^\d+$/.test(u.searchParams.get('v')||''))))||
    (host==='fb.watch'&&/^\/[\w-]+\/?$/.test(path))
  )
  return valid?u.href:null
 }catch{return null}
}

export function mentions(places:Place[],text:string){
 const clean=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const input=visible(text)
 const latin=(value:string)=>clean(value).replace(/[^a-z0-9]+/g,' ').trim()
 const tokens=' '+latin(input)+' '
 const khmer=input.replace(/\s/g,'')
 return places.filter(p=>{
  const localName=visible(p.km).replace(/\s/g,'')
  if(localName.length>=4 && khmer.includes(localName))return true
  return [p.name,...(aliases[p.id]??[])].some(value=>{
   const name=latin(value)
   if(!/[a-z]/.test(name) || name.length<4)return false
   if(p.id.startsWith('osm-') && /^(restaurant|hotel|coffee|cafe|guest house|guesthouse|pub|siem reap|angkor|temple|cambodia|market|museum|village|coffee shop|garden|central|shop)$/.test(name))return false
   // Single words such as Upstairs and Brown often occur in ordinary speech.
   if(p.id.startsWith('osm-') && !name.includes(' ') && tokens.trim()!==name){
    const category=latin(p.category)
    return tokens.includes(' '+category+' '+name+' ')||tokens.includes(' '+name+' '+category+' ')
   }
   return tokens.includes(' '+name+' ')||tokens.includes(' '+name.replaceAll(' ','')+' ')
  })
 })
}

export function groupMatches(places:Place[]){
 const groups=new Map<string,Place[]>()
 for(const place of places){
  const key=visible(place.name).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'')
  const group=groups.get(key)??[]
  group.push(place)
  groups.set(key,group)
 }
 return [...groups.values()]
}

export function tiktokPlayer(raw:string){
 const valid=videoLink(raw)
 if(!valid)return null
 const u=new URL(valid)
 if(!['www.tiktok.com','m.tiktok.com','tiktok.com'].includes(u.hostname))return null
 const id=u.pathname.match(/^\/(?:@[\w.-]+\/video\/|v\/)(\d{1,22})(?:\.html)?\/?$/)?.[1]
 return id?'https://www.tiktok.com/player/v1/'+id+'?description=1&autoplay=0':null
}
