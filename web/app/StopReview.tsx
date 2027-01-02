import SpellingSuggestion from './SpellingSuggestion'
import {useState} from 'react'
import {search,type Place} from './catalog'
import {correctionKey,encodeStops,restoreStops} from './corrections'

export default function StopReview({video,places,stops,change,recalled,onStore,busy}:{
 busy:boolean,onStore?:(ids:string[]|null)=>Promise<boolean>,
 video:string,places:Place[],stops:Place[],change:(next:Place[])=>void,recalled:boolean
}){
 const [term,setTerm]=useState('')
 const [notice,notify]=useState('')
 const [saved,setSaved]=useState<string|null>(recalled?encodeStops(stops):null)
 const [expanded,setExpanded]=useState(!stops.length)
 const options=term.trim().length>=2?search(places,term,'All').filter(p=>!stops.some(s=>s.id===p.id)).slice(0,12):[]
 async function save(){
  try{
   const raw=encodeStops(stops)
   if(!restoreStops(places,raw))throw Error()
   if(onStore){
    if(!await onStore(stops.map(p=>p.id)))return notify('Account review was not saved.')
   }else localStorage.setItem(correctionKey(video),raw)
   setSaved(raw)
   notify(onStore?'Saved to your account.':'Saved on this browser. Reopening this link will use your list.')
  }catch{notify('Could not save locally. Check browser storage.')}
 }
 async function forget(){
  try{
   if(onStore){
    if(!await onStore(null))return notify('Could not forget this review.')
   }else localStorage.removeItem(correctionKey(video))
   setSaved(null)
   notify('Forgot this review. Import the video again for a fresh lookup.')
  }catch{notify('Could not clear browser storage.')}
 }
 return <section className="reviewHints">
  {recalled&&<p>Opened your saved stops without a new transcript lookup.</p>}
  <details open={expanded} onToggle={e=>setExpanded(e.currentTarget.open)}>
   <summary>Correct stops · {stops.length} on this list</summary>
   <p>Review the full list before saving. {onStore?'These stops will be saved to your account.':'These stops will be saved on this browser. Anyone using this browser profile can see them.'}</p>
   {stops.map((p,i)=><div key={p.id}>
    <b>{i+1}. {p.name} {p.km}</b>
    <button className="pill" aria-label={'Remove '+p.name} onClick={()=>change(stops.filter(s=>s.id!==p.id))}>Remove</button>
   </div>)}
   <label>Add a missed stop<input type="search" maxLength={80} value={term} placeholder="English or Khmer name" onChange={e=>setTerm(e.target.value)}/></label>
   {options.map(p=><div key={p.id}>
    <b>{p.name} {p.km} · {p.category} · {p.lat.toFixed(5)}, {p.lng.toFixed(5)}</b>
    <button className="pill" onClick={()=>{change([...stops,{...p,evidence:'Added by you'}]);setTerm('')}}>Add stop</button>
   </div>)}
   {term.trim().length>=2&&!options.length&&<p>No additional catalog matches. Try another spelling.</p>}
   <div><button className="pill" disabled={busy} onClick={save}>{stops.length?'Remember these stops':'Remember no stops'}</button>
   <button className="pill" disabled={busy} onClick={forget}>Forget review</button></div>
   <p role="status">{saved!==null&&saved!==encodeStops(stops)?'Changes not saved. Remember the list again to update it.':notice}</p>
   {stops.length>0&&<SpellingSuggestion stops={stops}/>}
  </details>
 </section>
}
