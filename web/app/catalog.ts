export type Place={source?:string;evidence?:string;id:string;name:string;km:string;category:string;description:string;lng:number;lat:number}

const aliases:Record<string,string[]>={
 'osm-way-227968458':['Banteay Srei','Banteay Srey','Bantey Srei','Bantey Srey','បន្ទាយស្រី'],
 'osm-way-572405613':['Beng Mealea Temple','Bung Mealea','Boeng Mealea','បឹងមាលា'],
 'osm-relation-6987295':['Banteay Kdey','បន្ទាយក្តី','បន្ទាយក្ដី'],
 'food-ptes-kbeung':['Pteah Kbeung Siem Reap','Ptes Kbeung Siem Reap'],
 'osm-way-1315431760':['ព្រះបរមរាជវាំង'],
 'angkor-wat':['Angkor Vat','Angkorwat','អង្គរវត្ដ','អង្គរវត'],
 'phnom-kulen':['Phnom Koulen','Kulen Mountain'],
 'kampong-phluk':['Kompong Phluk','Kampong Pluk','Kompong Pluk'],
 'ta-prohm':['Ta Prom','Taprohm'],
 'tonle-sap':['Tonlesap','Tonle Sap Lake']
}
const variants=(p:Place)=>[p.name,p.km,...(aliases[p.id]??[])]
const visible=(s:string)=>s.normalize('NFC').replace(/[\u200b-\u200d\u2060\ufeff]/g,'').replace(/([ក-៿])\s+([្ំះ])/gu,'$1$2')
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

// These words also occur in everyday speech. Require a nearby venue cue.
const genericKhmer=new Set(['អរគុណ','ធម្មជាតិ','ឋានសួគ៌','ព្រះវិហា','ព្រះវិហារ','ព្រះពុទ្ធ','សម័យអង្គរ'])
const venueCues=['ហាង','ភោជនីយដ្ឋាន','សណ្ឋាគារ','ផ្ទះសំណាក់','កាហ្វេ','ឈ្មោះ']
function khmerMatch(source:string,name:string){
 if(name.length<4||!source.includes(name))return false
 if(!genericKhmer.has(name))return true
 return venueCues.some(cue=>source.includes(cue+name))
}

// URL paths and search terms are not evidence of a visit.
const evidenceText=(text:string)=>text.replace(/(?:https?:\/\/|www\.)\S+/gi,' ')

export function mentions(places:Place[],text:string,tags:unknown=[]){
 text=evidenceText(text)
 const clean=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'')
 const input=visible(text.slice(0,30000))
 const latin=(value:string)=>clean(value).replace(/[^a-z0-9]+/g,' ').trim()
 const tokens=' '+latin(input.replace(/[ក-៿]+/gu,' _km_ '))+' '
 const khmer=input.replace(/\s/g,'')
 const hotelNames=new Set(Array.from(clean(input).matchAll(/សណ្ឋាគារ\s*([a-z0-9]+)/gu),m=>m[1]))
 const found:Place[]=[]
 for(const p of places){
  if(p.id.startsWith('geo-'))continue
  const localName=visible(p.km).replace(/\s/g,'')
  if(khmerMatch(khmer,localName)){
   found.push({...p,evidence:'Khmer name · '+p.km})
   continue
  }
  const match=[p.name,...(aliases[p.id]??[])].find(value=>{
   if(/[ក-៿]/.test(value)){
    const script=visible(value).replace(/\s/g,'')
    return khmerMatch(khmer,script)
   }
   const name=latin(value)
   if(!/[a-z]/.test(name) || name.length<4)return false
   if(p.id.startsWith('osm-') && /^(restaurant|hotel|coffee|cafe|guest house|guesthouse|pub|siem reap|angkor|temple|cambodia|market|museum|village|coffee shop|garden|central|shop)$/.test(name))return false
   // Single words such as Upstairs and Brown often occur in ordinary speech.
   if(p.id.startsWith('osm-') && !name.includes(' ') && tokens.trim()!==name){
    const category=latin(p.category)
    if(category==='hotel'&&([' stayed at ',' staying at '].some(cue=>tokens.includes(cue+name+' '))||
      hotelNames.has(name)))return true
    return tokens.includes(' '+category+' '+name+' ')||tokens.includes(' '+name+' '+category+' ')
   }
   return tokens.includes(' '+name+' ')||tokens.includes(' '+name.replaceAll(' ','')+' ')
  })
  if(match){
   const hotel=p.category==='Hotel'&&!latin(match).includes(' ')&&p.id.startsWith('osm-')
   found.push({...p,evidence:(hotel?'Inferred · hotel name':match===p.name?'Name':'Spelling variant')+' · '+match})
  }
 }
 const offsets=new Map<string,number>()
 found.push(...geocode(places.filter(p=>p.id.startsWith('geo-')),input,found,tags,offsets))
 const seen=new Set<string>()
 const compact=normalize(input).replaceAll(' ','')
 function locate(name:string){
  const at=compact.indexOf(normalize(name).replaceAll(' ',''))
  return at<0?Infinity:at
 }
 for(const p of found){
  if(offsets.has(p.id))continue
  if(p.id.startsWith('osm-')&&p.category==='Hotel'&&/^[a-z0-9]+$/i.test(p.name)&&p.evidence?.startsWith('Inferred')){
   const name=normalize(p.name)
   const words=' '+normalize(input)+' '
   const cues=['hotel '+name,name+' hotel','stayed at '+name,'staying at '+name]
   const positions=cues.map(cue=>words.indexOf(' '+cue+' ')).filter(at=>at>=0)
   if(positions.length){
    offsets.set(p.id,words.slice(0,Math.min(...positions)).replaceAll(' ','').length)
    continue
   }
  }
  const candidates=[...(aliases[p.id]??[]),p.name,p.km,p.evidence?.split(' · ')[1]].filter(Boolean)
  offsets.set(p.id,Math.min(...candidates.map(locate)))
 }
 function infer(id:string,clue:string,why:string){
  const place=places.find(p=>p.id===id)
  if(!place||found.some(p=>p.id===id))return
  offsets.set(id,locate(clue))
  found.push({...place,evidence:'Inferred · '+why})
 }
 if(/(?:ទៅ|ឡើង|នៅ)គូលែន/u.test(khmer))
  infer('phnom-kulen','គូលែន','គូលែន · short name in a travel phrase')
 if(/siem[ -]?reap|សៀមរាប/i.test(input)){
  if(/matcha interior[\s\S]{0,160}(?:block of cheese|yellow building)/i.test(input))
   infer('cafe-matcha-atelier','matcha interior','Matcha café with a distinctive yellow interior')
  if(/ក្បឿងសៀមរាប.{0,80}សាច់អាំង/u.test(khmer)&&/pte[ch]+\s+ka(?:boom|beung)/i.test(input))
   infer('food-ptes-kbeung','ក្បឿងសៀមរាប','Khmer tile barbecue and restaurant name in Siem Reap')
 }
 found.sort((a,b)=>offsets.get(a.id)!-offsets.get(b.id)!)
 // Use city context only when exactly one branch is nearby and all others are distant.
 const cities=found.filter(p=>p.category==='City')
 const exclude=new Set<string>()
 if(cities.length===1){
  const city=cities[0]
  for(const group of groupMatches(found)){
   if(group.length<2||group.some(p=>!p.id.startsWith('osm-')))continue
   const km=(p:Place)=>Math.hypot(111*(p.lat-city.lat),108*(p.lng-city.lng))
   const close=group.filter(p=>km(p)<15)
   if(close.length!==1||group.some(p=>p!==close[0]&&km(p)<60))continue
   for(const p of group)if(p!==close[0])exclude.add(p.id)
   close[0].evidence='Inferred · '+close[0].name+' near '+city.name
  }
 }
 // A landmark and a business may share the same spoken name.
 const landmarks=found.filter(p=>/^Landmarks?$|^Temples$/.test(p.category))
 for(const p of found){
  if(!/^(Hotel|Guest House|Restaurant|Cafe)$/.test(p.category))continue
  if(!landmarks.some(q=>normalize(q.name)===normalize(p.name)))continue
  if(!venueCues.some(cue=>p.km&&khmer.includes(cue+visible(p.km)))&&
   !tokens.includes(' '+latin(p.name)+' '+latin(p.category)+' ')&&
   !tokens.includes(' '+latin(p.category)+' '+latin(p.name)+' '))exclude.add(p.id)
 }
 const siemReapCafe=found.some(p=>p.id.startsWith('cafe-')||p.id==='food-ptes-kbeung')
 return found.filter(p=>{
  if(exclude.has(p.id))return false
  if(siemReapCafe&&p.id==='geo-1822214')return false
  if(p.id.startsWith('osm-')&&found.some(q=>{
   if(q===p||!q.id.startsWith('osm-'))return false
   const meters=Math.hypot(111000*(p.lat-q.lat),108000*(p.lng-q.lng))
   if(meters<10&&normalize(p.name)===normalize(q.name))return found.indexOf(q)<found.indexOf(p)
   return meters<150&&p.km&&q.km.length>p.km.length&&q.km.endsWith(p.km)&&
    p.evidence?.startsWith('Khmer name')&&q.evidence?.startsWith('Khmer name')&&khmer.split(p.km).length===2
  }))return false
  const key=JSON.stringify([p.name,p.lat,p.lng])
  if(seen.has(key))return false
  seen.add(key)
  return true
 })
}

export function groupMatches(places:Place[]){
 const groups=new Map<string,Place[]>()
 for(const place of places){
  const label=place.evidence?.startsWith('Khmer name')&&place.km?place.km:place.name
  const key=visible(label).normalize('NFC').toLowerCase().replace(/[^\p{L}\p{M}\p{N}]/gu,'')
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
 text=evidenceText(text)
 const source=visible(text.slice(0,12000)).normalize('NFC')
 const hints=new Set<string>()
 function add(raw:unknown){
  if(typeof raw!=='string'||hints.size>=5)return
  const name=raw.trim().normalize('NFC')
  if(/[ក-៿]/.test(name)&&(name.length>28||/ហើយ|ហ្នឹង|ដែរគឺ|ទាំងអស់|នេះគឺ|អត់សូវ/.test(name)))return
  if(name.length<4||name.length>64||!source.includes(name)||!/^\p{L}[\p{L}\p{M} '’-]+$/u.test(name))return
  if(name.split(' ').length>6||mentions(matched,name).length)return
  if(matched.some(p=>p.id.startsWith('cafe-')||p.id==='food-ptes-kbeung')&&/^(siem reap|សៀមរាប|kyoto)$/i.test(name))return
  if(matched.some(p=>p.source&&normalize(p.name).startsWith(normalize(name)+' ')))return
  if((hints.has('ផ្ទះក្បឿងសៀមរាប')||matched.some(p=>p.id==='food-ptes-kbeung'))&&/^Ptech Kaboom( Siem Reap)?$/i.test(name))return
  hints.add(name)
 }
 // Possible transcription corrections require additional clues and never create pins.
 if(/siem[ -]?reap|សៀមរាប/i.test(source)){
  if(/matcha interior/i.test(source)&&/block of cheese|yellow building/i.test(source)&&!matched.some(p=>p.id==='cafe-matcha-atelier'))hints.add('Matcha Atelier')
  if(!matched.some(p=>p.id==='food-ptes-kbeung')&&/ក្បឿងសៀមរាប/.test(source)&&/សាច់អាំង/.test(source))hints.add('ផ្ទះក្បឿងសៀមរាប')
 }
 for(const m of source.matchAll(/(?:called|stop is|stop was)\s+([A-Z][\p{L}’'-]+(?: [A-Z][\p{L}’'-]+){0,4})/gu))add(m[1])
 if(Array.isArray(extra))extra.slice(0,5).forEach(add)
 for(const m of source.matchAll(/(?:📍\s*|#|\b(?:[Aa]t|[Tt]o|[Vv]isit|[Vv]isiting|[Nn]ear|[Ff]rom)\s+)([A-Z][\p{L}’'-]+(?: [A-Z][\p{L}’'-]+){0,4})/gu))add(m[1])
 // Khmer route transitions can join consecutive venue names without spaces.
 for(const stop of source.split(/រួចទៅ|បន្ទាប់មក(?:ទៅ)?|ហើយទៅ|បន្តទៅ/u)){
  for(const m of stop.matchAll(/(?:ហាងកាហ្វេ|ភោជនីយដ្ឋាន|ផ្ទះសំណាក់|ប្រាសាទ|ទឹកធ្លាក់|វត្ត|ភ្នំ|ផ្សារ|សណ្ឋាគារ)[\u1780-\u17d3]{2,36}/gu))add(m[0])
 }
 return [...hints]
}


const normalize=(text:string)=>text.toLowerCase().normalize('NFD')
 .replace(/[\u0300-\u036f\u200b\ufeff]/g,'').replace(/[^\p{L}\p{M}\p{N}]+/gu,' ').trim()

export function geoPlaces(rows:(string|number)[][]):Place[]{
 return rows.map(([id,name,km,category,lat,lng])=>({
  id:'geo-'+id,name:String(name),km:String(km),category:String(category),lat:Number(lat),lng:Number(lng),
  description:'GeoNames · Cambodia · Approximate '+String(category).toLowerCase()+' location'
 }))
}

// Match complete names, keeping only the longest overlapping span.
// Preserve ties so a traveler can choose between same-name locations.
export function geocode(places:Place[],text:string,known:Place[],tags:unknown=[],offsets=new Map<string,number>()){
 text=evidenceText(text)
 const input=' '+normalize(text.slice(0,12000)).replace(/សណ្ឋាគារ(?=[a-z])/g,'សណ្ឋាគារ ')+' '
 const compact=input.replaceAll(' ','')
 const existing=new Set(known.map(p=>normalize(p.name)))
 const extracted=new Set(Array.isArray(tags)?tags.filter(t=>typeof t==='string'&&text.includes(t)).map(normalize):[])
 const spans:{start:number,end:number,km:boolean,p:Place,term:string,hotelCue:boolean}[]=[]
 for(const p of places){
  if(existing.has(normalize(p.name)))continue
  const names=[p.name,p.km]
  if(p.id==='geo-1822390')names.push('Koh Rong Samloem','កោះរុងសំឡឹម')
  if(p.id==='geo-1822396')names.push('កោះរុង')
  for(const name of names){
   if(!name)continue
   const term=normalize(name)
   const km=/[ក-៿]/.test(term)
   const singleHotel=!km&&p.category==='Hotel'&&!term.includes(' ')
   if(!singleHotel&&!km&&p.category!=='City'&&p.category!=='Town'&&!term.includes(' ')&&!extracted.has(term)&&input.trim()!==term)continue
   if(term==='សួង'&&compact!==term&&!/(?:ក្រុង|ទីក្រុង|ទៅ|នៅ)សួង/.test(compact))continue
   const source=km?compact:input
   const needle=km?term:' '+term+' '
   if(!term)continue
   for(let start=source.indexOf(needle);start>=0;start=source.indexOf(needle,start+1)){
    // Only the occurrence beside the lodging clue supports a hotel match.
    const hotelCue=singleHotel&&(
     input.endsWith(' hotel',start)||input.endsWith('សណ្ឋាគារ',start)||
     input.endsWith(' stayed at',start)||input.endsWith(' staying at',start)||
     input.startsWith('hotel ',start+needle.length))
    if(singleHotel&&!hotelCue&&input.trim()!==term)continue
    spans.push({start,end:start+needle.length,km,p,term:name,hotelCue})
   }
  }
 }
 // Map Latin token positions to the same space-free offsets as Khmer.
 const positions=new Uint32Array(input.length+1)
 for(let i=0;i<input.length;i++)positions[i+1]=positions[i]+Number(input[i]!==' ')
 const result=new Map<string,Place>()
 // Process longer names first at a shared start and skip enclosed spans.
 spans.sort((a,b)=>a.start-b.start||b.end-a.end)
 const last=[{start:-1,end:-1},{start:-1,end:-1}]
 for(const s of spans){
  const index=Number(s.km)
  const prev=last[index]
  if(s.end<=prev.end&&(s.start!==prev.start||s.end!==prev.end))continue
  last[index]=s
  const at=s.km?s.start:positions[s.start]
  if((offsets.get(s.p.id)??Infinity)<=at)continue
  offsets.set(s.p.id,at)
  const label=s.hotelCue?'Inferred · hotel name':extracted.has(normalize(s.term))?'Detected name':'Name'
  result.set(s.p.id,{...s.p,evidence:label+' · '+s.term+' · GeoNames'})
 }
 return [...result.values()]
}


export const cafes:Place[]=[
 {id:'food-ptes-kbeung',name:'Ptes Kbeung Siem Reap',km:'ផ្ទះក្បឿងសៀមរាប',category:'Restaurant',lat:13.36567,lng:103.854453,description:'Siem Reap · Tile barbecue. Approximate location from Wanderlog.',source:'https://wanderlog.com/place/details/8336417/ផ្ទះក្បឿងសៀមរាប'},
 {id:'cafe-kyoto-matcha-house',name:'Kyoto Matcha House',km:'',category:'Cafe',lat:13.36414,lng:103.84068,description:'Bakheng Road, Siem Reap · Inside the water park grounds. Approximate location from MatchaDB.',source:'https://studiomatcha.co/kyoto-matcha-house'},
 {id:'cafe-matcha-atelier',name:'Matcha Atelier',km:'',category:'Cafe',lat:13.36222,lng:103.84403,description:'Bakheng Road, Siem Reap · Yellow building. Approximate location from MatchaDB.',source:'https://studiomatcha.co/matcha-atelier'}
]


export function orderedResults(places:Place[],ids:string[]){
 const byId=new Map(places.map(p=>[p.id,p]))
 return ids.map(id=>byId.get(id)).filter((p):p is Place=>!!p)
}


export function pinEvidence(p:Place){
 if(!p.evidence)return ""
 const kind=p.evidence.startsWith('Inferred')?'Check this suggestion':
  p.evidence.startsWith('Added by you')?'Selected by you':
  p.id.startsWith('geo-')?'Area match':
  p.source||p.id.startsWith('osm-')?'Approximate location':'Name match'
 return [kind,p.evidence].join(' · ')
}


export function chooseBranch(current:Place[],stops:Place[][],branch:Place[],id:string){
 const selected=new Map(current.map(p=>[p.id,p]))
 for(const candidate of branch)selected.delete(candidate.id)
 const choice=branch.find(p=>p.id===id)
 if(choice)selected.set(id,choice)
 const ordered:Place[]=[]
 for(const stop of stops){
  for(const p of stop){
   const match=selected.get(p.id)
   if(match){ordered.push(match);selected.delete(p.id)}
  }
 }
 return [...ordered,...selected.values()]
}
