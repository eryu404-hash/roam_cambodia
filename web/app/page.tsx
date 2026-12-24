'use client'
import {useEffect,useMemo,useRef,useState} from 'react'
import {House,Map as MapIcon,Plus,Heart,UserRound,Search,X,MapPin,Sun} from 'lucide-react'
import {search,toggle,type Place} from './catalog'
import ImportForm from './ImportForm'
import MapView from './MapView'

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
 const [saved,setSaved]=useState<string[]>([])
 const [temporary,setTemporary]=useState(false)
 const [panel,open]=useState<Panel>(null)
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
  const next=toggle(saved,id)
  setSaved(next)
  if(!temporary)try{localStorage.setItem(key,JSON.stringify(next))}catch{setTemporary(true)}
 }
 const [matches,setMatches]=useState<Place[]|null>(null)
 function visit(name:string){
  if(name==='Import'||name==='Me'){open(name);return}
  setMatches(null);setTab(name);setQuery('');setCategory('All');window.scrollTo(0,0)
 }
 const list=useMemo(()=>search(matches??(tab==='Saved'?data.filter(p=>saved.includes(p.id)):data),query,category),
  [data,saved,tab,query,category,matches])
 const place=typeof panel==='object'?panel:null

 return <>
 <header><button className="brand" onClick={()=>visit('Home')}><Sun/>Roam</button><span><MapPin size={16}/> Siem Reap, KH</span></header>
 <main>
 {tab==='Home'?<section className="hero">
 <small>CAMBODIA &nbsp; / &nbsp; FIELD GUIDE</small>
 <h1>Explore<br/><i>Siem Reap</i></h1>
 </section>:<h1>{tab==='Saved'?'Saved places':matches?'Possible destinations':'Explore the map'}</h1>}
 <label className="search"><Search size={20}/><input type="search" aria-label="Search places" placeholder="Search in English or Khmer" value={query} onChange={e=>setQuery(e.target.value)}/></label>
 {matches&&<p>Check these possible matches before saving. <button className="pill" onClick={()=>visit('Explore')}>Show all places</button></p>}
 <div className="filters">{['All','Temples','Nature','Villages'].map(c=><button key={c} aria-pressed={category===c} onClick={()=>setCategory(c)}>{c}</button>)}</div>
 {temporary?<p>Browser storage unavailable. Saves last for this session only.</p>:tab==='Saved'&&<p>Saved privately in this browser.</p>}
 {status?<p role="status">{status} {status.startsWith('Could')&&<button className="pill" onClick={()=>location.reload()}>Retry</button>}</p>:
 !list.length?<p>No places here yet. <button className="pill" onClick={()=>visit('Home')}>Browse all</button></p>:
 <div className={tab==='Explore'?'split':''}>
 {tab==='Explore'&&<MapView places={list} open={open}/>}
 <section><div className="heading"><h2>{tab==='Home'?'Places to discover':'Places'}</h2><small>{list.length} / {data.length}</small></div>
 <div className="grid">{list.map((p,i)=><article key={p.id}>
 <button className="tile" onClick={()=>open(p)}>
 <img src={'/'+p.id+'.svg'} alt=""/>
 <div><small>{tab==='Explore'&&String(i+1)+' · '}{p.category}</small><h3>{p.name}</h3><span lang="km">{p.km}</span></div>
 </button>
 <button className="heart" aria-label={'Save '+p.name} aria-pressed={saved.includes(p.id)} onClick={()=>save(p.id)}><Heart size={19} fill={saved.includes(p.id)?'currentColor':'none'}/></button>
 </article>)}</div></section></div>}
 </main>
 <nav>{tabs.map((name,i)=>{const Icon=icons[i];return <button key={name} aria-current={tab===name?'page':undefined} onClick={()=>visit(name)}><Icon/>{name}</button>})}</nav>
 <dialog ref={modal} onCancel={()=>open(null)} aria-label={panel==='Import'?'Import':'Details'}>
 <button className="heart" aria-label="Close" onClick={()=>open(null)}><X/></button>
 {place?<><img src={'/'+place.id+'.svg'} alt=""/><section><small>{place.category}</small><h2>{place.name}</h2><span lang="km">{place.km}</span><p>{place.description}</p>
 <button className="pill" onClick={()=>save(place.id)}>{saved.includes(place.id)?'Remove from saved':'Save place'}</button></section></>:
 panel==='Import'?<ImportForm places={data} select={open} showMap={found=>{open(null);visit('Explore');setMatches(found)}}/>: <section><small>Guest profile</small><h2>Travel as a guest</h2><p>{saved.length} saved here. Accounts and cross-device sync are coming later.</p><button className="pill" onClick={()=>{open(null);visit('Saved')}}>View saved places</button></section>}
 </dialog></>
}
