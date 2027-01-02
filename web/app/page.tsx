'use client'
import {useCallback,useEffect,useMemo,useRef,useState} from 'react'
import {House,Map as MapIcon,Plus,Heart,UserRound,Search,X,MapPin,Sun} from 'lucide-react'
import {extended} from './extended'
import sites from './sites.json'
import venues from "./venues.json"
import rows from './geonames.json'
import {cafes,chooseBranch,geoPlaces,groupMatches,pinEvidence,search,toggle,type Place} from './catalog'
import {historyIds} from './history'
import ImportHistory from './ImportHistory'
import ImportForm from './ImportForm'
import {Account,useAccount} from './Account'
import StopReview from './StopReview'
import Nearby from './NearbyPanel'
import MapView from './MapView'

const national=geoPlaces(rows)
const tabs=['Home','Explore','Import','Saved','Me']
const icons=[House,MapIcon,Plus,Heart,UserRound]
const key='roam.saved.v2'
type Panel=Place|'Import'|'Me'|null

export default function Home(){
 const [data,setData]=useState<Place[]>([])
 const [status,setStatus]=useState('Loading places…')
 const [tab,setTab]=useState('Home')
 const [query,setQuery]=useState('')
 const [category,setCategory]=useState('All')
 const account=useAccount()
 const [guest,setSaved]=useState<string[]>([])
 const saved=account.member?.saved??guest
 const [temporary,setTemporary]=useState(false)
 const [panel,setPanel]=useState<Panel>(null)
 const [previous,back]=useState<Place[]>([])
 const open=useCallback((next:Panel)=>{
  back([])
  setPanel(next)
 },[])
 const modal=useRef<HTMLDialogElement>(null)
 useEffect(()=>{
  fetch('/api/v1/places').then(r=>{if(!r.ok)throw Error();return r.json()})
   .then(rows=>{setData(rows);setStatus('')})
   .catch(()=>setStatus('Could not reach the places API.'))
  try{
   const ids=JSON.parse(localStorage.getItem(key)||'[]')
   if(!Array.isArray(ids)||!ids.every(x=>typeof x==='string'))throw Error()
   setSaved(ids)
  }catch{setTemporary(true)}
 },[])
 useEffect(()=>{if(panel)modal.current?.showModal();else modal.current?.close()},[panel])
 function save(id:string){
  if(account.busy)return
  if(account.member){
   void account.request(saved.includes(id)?'remove':'save',{place:id})
   return
  }
  const next=toggle(saved,id)
  setSaved(next)
  if(!temporary)try{localStorage.setItem(key,JSON.stringify(next))}catch{setTemporary(true)}
 }
 const catalog=useMemo(()=>[...data,...venues,...sites,...cafes,...extended,...national],[data])
 const [stops,setStops]=useState<Place[][]>([])
 const branches=stops.filter(group=>group.length>1)
 const [suggestions,setSuggestions]=useState<string[]>([])
 const [reviewed,setReviewed]=useState({video:'',recalled:false})
 function review(found:Place[],hints:string[]=[],video='',recalled=false){
  const groups=recalled?found.map(p=>[p]):groupMatches(found)
  open(null)
  visit('Explore')
  setReviewed({video,recalled})
  setSuggestions(hints)
  setStops(groups)
  setMatches(groups.filter(group=>group.length===1).flat())
 }
 const [matches,setMatches]=useState<Place[]|null>(null)
 function visit(name:string){
  if(name==='Import'||name==='Me'){open(name);return}
  setReviewed({video:'',recalled:false});setSuggestions([]);setStops([]);setMatches(null);setTab(name);setQuery('');setCategory('All');window.scrollTo(0,0)
 }
 const list=useMemo(()=>search(matches??(tab==='Saved'?catalog.filter(p=>saved.includes(p.id)):data),query,category),
  [data,catalog,saved,tab,query,category,matches])
 const place=typeof panel==='object'?panel:null

 return <>
 <header><button className="brand" onClick={()=>visit('Home')}><Sun/>Roam</button><span><MapPin size={16}/> Siem Reap, KH</span></header>
 <main>
 {tab==='Home'?<section className="hero">
 <small>CAMBODIA &nbsp; / &nbsp; FIELD GUIDE</small>
 <h1>Explore<br/><i>Siem Reap</i></h1>
 </section>:<h1>{tab==='Saved'?'Saved places':matches?'Possible destinations':'Explore the map'}</h1>}
 <label className="search"><Search size={20}/><input type="search" aria-label="Search places" placeholder="Search in English or Khmer" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 {matches&&<p>Check names and locations before saving. Places outside our catalog may be missing. <button className="pill" onClick={()=>visit('Explore')}>Show all places</button></p>}
 {matches&&reviewed.video&&<StopReview key={reviewed.video} video={reviewed.video} recalled={reviewed.recalled}
  busy={account.busy} onStore={account.member?ids=>ids===null?account.request('forget',{video:reviewed.video}):account.request('review',{video:reviewed.video,ids}):undefined}
  places={catalog} stops={matches} change={next=>{setMatches(next);setQuery('');setCategory('All')}}/>}
 {matches?.length===1&&matches[0].category==='City'&&<p>City only · This pin shows the city center. No specific venue was identified.</p>}
 {suggestions.length>0&&<details className="reviewHints" open>
  <summary>Unconfirmed stops ({suggestions.length}) · Review before adding</summary>
  {suggestions.map(name=>{
   const candidates=catalog.filter(p=>[p.name,p.km].some(n=>n&&n.toLowerCase()===name.toLowerCase()))
   return <div key={name}><b>{name}</b>
    {candidates.length===1?<button className="pill" onClick={()=>{
     const p=candidates[0]
     setMatches(old=>[...(old??[]).filter(q=>q.id!==p.id),{...p,evidence:'Added by you'}])
     setSuggestions(old=>old.filter(n=>n!==name))
     setQuery('');setCategory('All')
    }}>Confirm and add pin</button>:<a target="_blank" rel="noreferrer" href={'https://www.openstreetmap.org/search?'+new URLSearchParams({query:name+', Cambodia'})}>Search OpenStreetMap ↗</a>}
    <button onClick={()=>setSuggestions(old=>old.filter(n=>n!==name))}>Dismiss</button>
   </div>
  })}
 </details>}
 {branches.map(group=><label key={group[0].id} className="branch">
  {group[0].evidence?.startsWith('Khmer name')?group[0].km:group[0].name} · Ambiguous match · Choose a location
  <select value={group.find(p=>matches?.some(m=>m.id===p.id))?.id??''} onChange={event=>{
   const id=event.target.value
   setMatches(current=>chooseBranch(current??[],stops,group,id))
  }}>
   <option value="">Leave unpinned</option>
   {group.map(p=><option key={p.id} value={p.id}>{p.name} · {p.category} · {p.lat.toFixed(5)}, {p.lng.toFixed(5)}</option>)}
  </select>
  {group.map(p=><a key={p.id} href={p.id.startsWith('geo-')?'https://www.geonames.org/'+p.id.slice(4):'https://www.openstreetmap.org/'+p.id.slice(4).replace('-','/')} target="_blank" rel="noreferrer">View {p.lat.toFixed(5)}, {p.lng.toFixed(5)} ↗ </a>)}
 </label>)}
 <div className="filters">{['All','Temples','Nature','Villages'].map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
 {account.error&&panel!=='Me'&&<p role="alert">{account.error}</p>}
 {account.member?(tab==='Saved'&&<p>Saved to your account.</p>):temporary?<p>Browser storage unavailable. Saves last for this session only.</p>:tab==='Saved'&&<p>Saved privately in this browser.</p>}
 {status?<p role="status">{status} {status.startsWith('Could')&&<button className="pill" onClick={()=>location.reload()}>Retry</button>}</p>:
 !list.length&&branches.length>0?<p>Choose a location above to add a pin.</p>:
 !list.length?<p>No places here yet. <button className="pill" onClick={()=>visit('Home')}>Browse all</button></p>:
 <div className={tab==='Explore'?'split':''}>
 {tab==='Explore'&&<MapView places={list} open={open}/>}
 <section><div className="heading"><h2>{tab==='Home'?'Places to discover':'Places'}</h2><small>{list.length} / {matches?.length??(tab==='Saved'?saved.length:data.length)}</small></div>
 <div className="grid">{list.map((p,i)=><article key={p.id}>
 <button className="tile" onClick={()=>open(p)}>
 {p.id.startsWith('geo-')?<div className="venue"><MapPin/>Cambodia</div>:(p.id.startsWith('osm-')||p.source)?<div className="venue"><MapPin/>{p.id.startsWith('osm-')?'Cambodia':'Siem Reap'}</div>:<img src={'/'+p.id+'.svg'} alt=""/>}
 <div><small>{tab==='Explore'&&String(i+1)+' · '}{p.category}</small><h3>{p.name}</h3>{p.evidence&&<small>{pinEvidence(p)}</small>} {!p.evidence?.startsWith('Khmer name')&&<span lang="km">{p.km}</span>}</div>
 </button>
 <button disabled={account.busy} className="heart" aria-label={'Save '+p.name} aria-pressed={saved.includes(p.id)} onClick={()=>save(p.id)}><Heart size={19} fill={saved.includes(p.id)?'currentColor':'none'}/></button>
 {matches&&p.evidence?.startsWith('Inferred')&&<button className="removeInference" onClick={()=>setMatches(current=>current?.filter(item=>item.id!==p.id)??null)}>Remove suggested pin</button>}
 </article>)}</div></section></div>}
 <p><a href="https://www.openstreetmap.org/copyright">Venue data © OpenStreetMap contributors · ODbL</a> · <a href="https://www.geonames.org/">GeoNames</a> · <a href="https://creativecommons.org/licenses/by/4.0/">CC BY 4.0</a></p>
 </main>
 <nav>{tabs.map((name,i)=>{const Icon=icons[i];return <button key={name} aria-current={tab===name?'page':undefined} onClick={()=>visit(name)}><Icon/>{name}</button>})}</nav>
 <dialog ref={modal} onCancel={()=>open(null)} aria-label={panel==='Import'?'Import':'Details'}>
 <button className="heart" aria-label="Close" onClick={()=>open(null)}><X/></button>
 {place&&previous.length>0&&<button className="backNearby" onClick={()=>{
  setPanel(previous[previous.length-1]);back(previous.slice(0,-1));modal.current?.scrollTo(0,0)
 }}>← {previous[previous.length-1].name}</button>}
 {place?<>{place.id.startsWith('geo-')?<div className="venue"><MapPin/>Cambodia</div>:(place.id.startsWith('osm-')||place.source)?<div className="venue"><MapPin/>{place.id.startsWith('osm-')?'Cambodia':'Siem Reap'}</div>:<img src={'/'+place.id+'.svg'} alt=""/>}<section><small>{place.category}</small><h2>{place.name}</h2><span lang="km">{place.km}</span><p>{place.description}</p>{place.source&&<a href={place.source} target="_blank" rel="noreferrer">Location source ↗</a>}{place.evidence&&<p>{pinEvidence(place)}</p>}
 <button disabled={account.busy} className="pill" onClick={()=>save(place.id)}>{saved.includes(place.id)?'Remove from saved':'Save place'}</button>
 <Nearby key={place.id} origin={place} places={catalog} select={next=>{
  back([...previous.slice(-9),place]);setPanel(next);modal.current?.scrollTo(0,0)
 }}/></section></>:
 panel==='Import'?<ImportForm reviews={account.member?.reviews} pending={account.busy} places={catalog} select={open} showMap={(found,hints,video,recalled)=>{
  if(video&&account.member&&!recalled)void account.request('record',{video,ids:historyIds(found)})
  review(found,hints,video,recalled)
 }}/>:
 <Account account={account} count={saved.length} showSaved={()=>{open(null);visit('Saved')}} reset={()=>{visit('Home')}}>
  {account.member&&<ImportHistory rows={account.member.history??[]} reviews={account.member.reviews}
   catalog={catalog} disabled={account.busy||!data.length}
   remove={video=>account.request('deleteImport',{video})}
   reopen={(places,video,corrected)=>review(places,[],video,corrected)}/>}
 </Account>}
 {place&&account.error&&<p role="alert">{account.error}</p>}
 </dialog></>
}
