'use client'
import {useRef,useState} from 'react'
import {ArrowLeft,FlaskConical,Play,Download} from 'lucide-react'
import {cafes,orderedResults,nameHints,geoPlaces,groupMatches,mentions,type Place} from '../catalog'
import {parseBatch,missRate,pinMetrics,grade,type Case} from './score'
import {extended} from '../extended'
import sites from '../sites.json'
import venues from '../venues.json'
import rows from '../geonames.json'
import './testing.css'

const local=[...sites,...cafes,...extended,...venues,...geoPlaces(rows)]
const pause=(ms:number,signal:AbortSignal)=>new Promise<void>(resolve=>{
 const timer=setTimeout(resolve,ms)
 signal.addEventListener('abort',()=>{clearTimeout(timer);resolve()},{once:true})
})
export default function Testing(){
 const [input,type]=useState('')
 const [batch,set]=useState<Case[]>([])
 const [message,note]=useState('')
 const [active,start]=useState(-1)
 const [prepared,remember]=useState('')
 const [demo,example]=useState(false)
 const controller=useRef<AbortController|null>(null)
 const busy=active!==-1
 const scores=batch.map(grade).filter(Boolean)
 const exact=scores.filter(s=>s.exact).length
 const pins=pinMetrics(batch)
 const missed=missRate(batch)
 const metrics=[
  ['Missed expected stops',missed===null?'—':missed.toFixed(1)+'%'],
  ['Wrong among reviewed',pins.wrongPercent===null?'—':pins.wrongPercent.toFixed(1)+'%'],
  ['Pins to review',pins.pending],
  ['Link P90 · '+pins.timed+' timed',pins.p90===null?'—':(pins.p90/1000).toFixed(2)+' s'],
  ['Exact name sets',scores.length?Math.round(100*exact/scores.length)+'%':'—'],
  ['Correct names',scores.reduce((n,s)=>n+s.correct,0)],
  ['Missing',scores.reduce((n,s)=>n+s.missing.length,0)],
  ['Extra',scores.reduce((n,s)=>n+s.extra.length,0)],
  ['Failed lookups',batch.filter(r=>r.error).length]
 ]
 function prepare(){
  try{const next=parseBatch(input);set(next);remember(input);example(false);note('Check expected names before running.')}
  catch(e){note((e as Error).message)}
 }
 function sample(){
  const cases=[['Koh Rong Sanloem','Koh Rong Sanloem'],['Battambang, Kep','We visited Battambang and Kampot.'],['ប្រាសាទបន្ទាយស្រី','Visit Banteay Srey']]
  set(cases.map(([expected,text],i)=>({url:'Example '+(i+1),expected,source:'Demo caption',found:mentions(local,text)})))
  example(true);note('Demo only · Synthetic captions, including one intentional mismatch. No provider requests.')
 }
 async function run(){
  if(controller.current)return
  const abort=new AbortController()
  const {signal}=abort
  controller.current=abort
  start(0)
  let next=0
  try{
   note('Loading the local catalog…')
   const catalog=await fetch('/api/v1/places',{signal})
   if(!catalog.ok)throw Error('Start the local places API on port 8080 and retry.')
   const places:Place[]=[...await catalog.json(),...local]
   for(const [i,row] of batch.entries()){
    if(row.found||signal.aborted)continue
    start(i)
    const update=(patch:Partial<Case>)=>set(prev=>prev.map((r,j)=>i===j?{...r,...patch}:r))
    update({error:undefined})
    const id=new URL(row.url).pathname.split('/')[3]
    let began=performance.now()
    try{
     note('Checking approved captions…')
     const res=await fetch('/api/transcript?id='+id,{signal})
     if(res.ok){
      const {text,tags}=await res.json()
      const found=mentions(places,text,tags)
      update({found,hints:nameHints(text,found,tags),source:'Approved caption',ms:Math.round(performance.now()-began)})
     }else if(res.status===404){
      if(next>Date.now()){
       note('Waiting for the next lookup slot…')
       await pause(next-Date.now(),signal)
      }
      if(signal.aborted)break
      note('Looking up destinations…')
      next=Date.now()+10200
      began=performance.now()
      const response=await fetch('/api/find-places',{method:'POST',signal,headers:{'Content-Type':'application/json'},body:JSON.stringify({url:row.url})})
      const data=await response.json()
      if(!response.ok){
       update({error:data.error||'Lookup failed'})
       if(response.status!==422){note('Paused after a lookup error. Check the failed row before retrying.');return}
       continue
      }
      const found=orderedResults(places,data.ids).map(p=>({...p,evidence:data.evidence?.[p.id]}))
      if(new Set(found.map(p=>p.id)).size!==new Set(data.ids).size)throw Error('Catalog changed. Reload the page.')
      update({found,hints:data.hints,source:'Link lookup',ms:Math.round(performance.now()-began)})
     }else throw Error('Local caption lookup failed.')
    }catch(e){
     if(signal.aborted)break
     update({error:(e as Error).message})
     note('Paused. Check the connection and retry.')
     return
    }
   }
   note(signal.aborted?'Stopped. Completed rows are preserved.':'Run complete. Review any missing or extra names.')
  }catch(e){note(signal.aborted?'Stopped.':(e as Error).message)}
  finally{controller.current=null;start(-1)}
 }
 function download(){
  const data=batch.map(r=>({video:demo?r.url:new URL(r.url).pathname.split('/')[3],expected:r.expected,hints:r.hints,source:r.source,ms:r.ms,error:r.error,results:r.found?.map(({id,name,km,evidence,lat,lng})=>({id,name,km,evidence,lat,lng,review:r.review?.[id]})),score:grade(r)}))
  const link=document.createElement('a')
  link.href=URL.createObjectURL(new Blob([JSON.stringify(data,null,2)],{type:'application/json'}))
  link.download='roam-results.json';link.click();setTimeout(()=>URL.revokeObjectURL(link.href),1000)
 }
 return <main className="bench">
 <a href="/"><ArrowLeft size={16}/> Back to Roam</a>
 <section className="intro"><small>Roam / Field tests</small><h1>Destination accuracy</h1>
 <p>Compare the places mentioned in TikTok posts with the names Roam finds.</p></section>
 <section className="entry">
 <label htmlFor="links">TikTok links · up to 20</label>
 <p>One post per line. Add | and the expected names, separated by commas. Use a single hyphen (-) for no destination. Blank expectations stay unscored.</p>
 <textarea id="links" rows={4} maxLength={40000} disabled={busy} placeholder="https://www.tiktok.com/@creator/video/123 | Angkor Wat, Bayon" value={input} onChange={e=>{type(e.target.value);note('')}}/>
 <div className="actions"><button className="pill" disabled={busy} onClick={prepare}>Prepare links</button>
 <button disabled={busy} onClick={sample}><FlaskConical size={16}/> Try demo</button></div>
 <p>Preparing links or loading the demo replaces the current results. Results stay in this tab until you leave or reload. Export to keep them.</p>
 </section>
 <div className="metrics">{metrics.map(([label,value])=><div key={label}><strong>{value}</strong>{label}</div>)}</div>
 <p>{exact} exact out of {scores.length} scored · {batch.filter(r=>r.found).length} of {batch.length} lookups succeeded. Scores compare names only. Check branch coordinates separately.</p>
 {!!batch.length&&<div className="actions">
 {!demo&&(busy?<button className="pill" onClick={()=>controller.current?.abort()}>Stop run</button>:<button className="pill" disabled={prepared!==input||batch.every(r=>r.found)} onClick={run}><Play size={15}/> Run pending &amp; failed ({batch.filter(r=>!r.found).length})</button>)}
 <button disabled={busy} onClick={download}><Download size={16}/> Export JSON</button>
 <button disabled={busy} onClick={()=>{set([]);type('');note('')}}>Clear</button></div>}
 {!!batch.length&&!demo&&<p>{prepared!==input&&<b>Links changed. Prepare the new batch before running. </b>}Running may use Supadata credits. Approved captions are checked first. Stopping cannot refund a request already sent.</p>}
 {!!batch.length&&<p>{pins.right} correct and {pins.wrong} wrong candidate pins reviewed. Verify each branch independently. P90 covers successful link requests including cache hits, excluding queue waits.</p>}
 <p role="status">{message}</p>
 {batch.map((r,i)=>{
  const score=grade(r)
  return <section className="case" key={r.url}>
   <div className="heading"><b>{String(i+1).padStart(2,'0')} · {demo?r.url:<a href={r.url} target="_blank" rel="noreferrer">{new URL(r.url).pathname}</a>}</b>
   <strong>{active===i?'Checking':r.error?'Failed':!r.found?'Pending':!score?'Unscored':score.exact?'Exact names':'Mismatch'}</strong></div>
   <label>Expected destinations<input disabled={busy} value={r.expected} placeholder="English or Khmer names" onChange={e=>set(batch.map((item,j)=>i===j?{...item,expected:e.target.value}:item))}/></label>
   {r.error&&<p className="problem">{r.error}</p>}
   {r.found&&<><p>{r.source} {r.ms!=null&&'· '+r.ms+' ms'} · {r.found.length?'Detected places':'No matches'}</p>
   {groupMatches(r.found).map(group=><div key={group[0].id}><b>{group[0].name}</b> {group[0].km} {group.length>1&&<strong className="problem">Review {group.length} locations</strong>}
    {group.map(p=><div key={p.id}>{p.evidence} · {p.category} · {p.lat.toFixed(5)}, {p.lng.toFixed(5)}
     <label> Check coordinates for {p.name} <select disabled={busy} value={r.review?.[p.id]??''}
      onChange={e=>set(batch.map((item,j)=>i===j?{...item,review:{...item.review,[p.id]:e.target.value}}:item))}>
      <option value="">Unverified</option><option value="right">Correct pin</option><option value="wrong">Wrong pin</option>
     </select></label></div>)}</div>)}</>}
   {r.found?.length===1&&r.found[0].category==='City'&&<p className="problem">City only · No specific stop identified.</p>}
   {!!r.hints?.length&&<p className="problem">Unconfirmed · Excluded from scoring and pins · {r.hints.join(' / ')}</p>}
   {!!score?.missing.length&&<p className="problem">Missing · {score.missing.join(', ')}</p>}
   {!!score?.extra.length&&<p className="problem">Extra · {score.extra.join(', ')}</p>}
  </section>
 })}
 </main>
}
