export type Place={evidence?:string;id:string;name:string;km:string;category:string;description:string;lng:number;lat:number}

const aliases:Record<string,string[]>={
 'osm-way-227968458':['Banteay Srei','Banteay Srey','Bantey Srei','Bantey Srey','បន្ទាយស្រី'],
 'osm-way-572405613':['Beng Mealea Temple','Bung Mealea','Boeng Mealea','បឹងមាលា'],
 'osm-relation-6987295':['Banteay Kdey','បន្ទាយក្តី','បន្ទាយក្ដី'],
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
 const found:Place[]=[]
 for(const p of places){
  const localName=visible(p.km).replace(/\s/g,'')
  if(localName.length>=4 && khmer.includes(localName)){
   found.push({...p,evidence:'Khmer name · '+p.km})
   continue
  }
  const match=[p.name,...(aliases[p.id]??[])].find(value=>{
   if(/[ក-៿]/.test(value)&&khmer.includes(visible(value).replace(/\s/g,'')))return true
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
  if(match)found.push({...p,evidence:(match===p.name?'Name':'Spelling variant')+' · '+match})
 }
 const seen=new Set<string>()
 return found.filter(p=>{
  const key=JSON.stringify([p.name,p.lat,p.lng])
  if(seen.has(key))return false
  seen.add(key)
  return true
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

// Return short, literal name candidates only. Never treat a suggestion as a pin.
export function nameHints(text:string,matched:Place[],extra:unknown=[]){
 const source=visible(text.slice(0,12000)).normalize('NFC')
 const hints=new Set<string>()
 function add(raw:unknown){
  if(typeof raw!=='string'||hints.size>=5)return
  const name=raw.trim().normalize('NFC')
  if(name.length<4||name.length>64||!source.includes(name)||!/^\p{L}[\p{L}\p{M} '’-]+$/u.test(name))return
  if(name.split(' ').length>6||mentions(matched,name).length)return
  hints.add(name)
 }
 if(Array.isArray(extra))extra.slice(0,5).forEach(add)
 for(const m of source.matchAll(/(?:📍\s*|#|\b(?:at|to|visit|visiting|near|from)\s+)([A-Z][\p{L}’'-]+(?: [A-Z][\p{L}’'-]+){0,4})/gu))add(m[1])
 for(const m of source.matchAll(/(?:ប្រាសាទ|ទឹកធ្លាក់|វត្ត|ភ្នំ|ផ្សារ|សណ្ឋាគារ)[\u1780-\u17d3]{2,36}/gu))add(m[0])
 return [...hints]
}
