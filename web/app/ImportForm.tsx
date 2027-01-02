import {correctionKey,restoreStops} from './corrections'
import TabAudio from './TabAudio'
import {useEffect,useRef,useState} from 'react'
import {orderedResults,nameHints,mentions,tiktokPlayer,videoLink,type Place} from './catalog'

export default function ImportForm({places,select,showMap,reviews,pending}:{reviews?:Record<string,string[]>,pending:boolean,places:Place[],showMap:(places:Place[],hints?:string[],video?:string,recalled?:boolean)=>void,select:(p:Place)=>void}){
 const active=useRef(true)
 useEffect(()=>{active.current=true;return ()=>{active.current=false}},[])
 const [link,setLink]=useState('')
 const [caption,setCaption]=useState('')
 const [message,setMessage]=useState('')
 const [hints,setHints]=useState<string[]>([])
 const [term,setTerm]=useState('')
 const [review,setReview]=useState(false)
 function present(found:Place[],suggestions:string[],video?:string){
  if(!active.current)return
  if(video)return showMap(found,suggestions,video)
  setResults(found)
  setReview(true)
  setHints(suggestions)
  setTerm(suggestions[0]??'')
  setMessage(found.length?'Possible matches · Check the names before saving.':'No local match. No pin added.')
 }
 const [results,setResults]=useState<Place[]>([])
 const [language,setLanguage]=useState('auto')
 const [clip,setClip]=useState<File>()
 const [busy,setBusy]=useState(false)
 const [report,setReport]=useState('')
 async function analyze(){
  if(!clip||busy)return
  clear();setBusy(true);setReport('')
  try{
   const res=await fetch('/api/analyze',{method:'POST',headers:{'x-roam-clip':'local','x-roam-language':language},body:clip})
   const data=await res.json()
   if(!res.ok){setReport(data.error);return}
   const text=[data.screen,data.speech].filter(Boolean).join('\n')
   if(text){
    const combined=[caption,text].filter(Boolean).join('\n')
    setCaption(combined)
    const found=mentions(places,combined)
    present(found,nameHints(combined,found))
   }
   setReport([text?'Extracted text added above. Check suggested names against the clip. Check the spelling of local names.':'No readable text detected. Enter a caption above.',...data.warnings].join(' '))
  }catch{setReport('Analysis unavailable. Try a smaller video or enter a caption.')}
  finally{setBusy(false)}
 }
 const [preview,setPreview]=useState('')
 useEffect(()=>()=>{if(preview)URL.revokeObjectURL(preview)},[preview])
 function clear(){setHints([]);setTerm('');setReview(false);setResults([]);setMessage('')}
 async function paste(){
  try{const value=await navigator.clipboard.readText();clear();setPlaying('');setLink(value.trim())}
  catch{setMessage('Paste directly into the video link field.')}
 }
 const url=videoLink(link)
 const player=tiktokPlayer(link)
 const [playing,setPlaying]=useState('')
 async function find(){
  if(pending)return
  clear()
  if(link.trim()&&!url)return setMessage('Use an HTTPS video or reel link from TikTok, Instagram or Facebook.')
  if(!places.length)return setMessage('Places are unavailable. Close this panel and retry loading the catalog.')
  if(!caption.trim()&&url&&new URL(url).hostname.endsWith('tiktok.com')){
   setBusy(true)
   setMessage('Looking for places mentioned in this video…')
   try{
    let full=url
    if(!player){
     const expanded=await fetch('/api/expand-link',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url})})
     if(!expanded.ok)return setMessage(expanded.status===429?'Wait a minute before trying again.':'Could not open the share link. Paste the full TikTok post address.')
     full=(await expanded.json()).url
     setLink(full)
    }
    const id=new URL(tiktokPlayer(full)!).pathname.split('/').pop()!
    if(!active.current)return
    try{
     const raw=reviews?(reviews[id]?JSON.stringify(reviews[id]):null):localStorage.getItem(correctionKey(id))
     const saved=restoreStops(places,raw)
     if(saved)return showMap(saved,[],id,true)
    }catch{/* Storage may be disabled. Continue with normal lookup. */}
    let response=await fetch('/api/transcript?id='+id)
    if(response.status===404&&active.current){
     response=await fetch('/api/find-places',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({url:full})})
     const result=await response.json()
     if(!response.ok)return setMessage(result.error)
     const matches=orderedResults(places,result.ids)
     return present(matches.map(p=>({...p,evidence:result.evidence?.[p.id]})),result.hints??[],id)
    }
    if(!response.ok)throw Error()
    const {text,tags,reviewed=[]}=await response.json()
    const found=mentions(places,text,tags)
    const hints=reviewed.filter((name:string)=>!found.some(p=>p.name===name))
    return present(found,[...new Set<string>([...hints,...nameHints(text,found,tags)])].slice(0,5),id)
   }catch{setMessage('Transcript lookup failed. Try again.')}
   finally{setBusy(false)}
   return
  }
  if(!caption.trim())return setMessage('Use a full TikTok video link or enter place names.')
  const found=mentions(places,caption)
  present(found,nameHints(caption,found))
 }
 return <section className="import">
 <small>Import</small><h2>Find destinations</h2>
 <form onSubmit={e=>{e.preventDefault();find()}}>
 <label>Local video and tab speech <select disabled={busy} value={language} onChange={e=>setLanguage(e.target.value)}>
 <option value="auto">Auto detect</option><option value="km">Khmer · ខ្មែរ</option></select></label>
 <label htmlFor="video">TikTok, Instagram or Facebook link</label>
 <div className="url"><input disabled={busy} id="video" inputMode="url" autoComplete="off" placeholder="Paste video URL" value={link} onChange={e=>{clear();setPlaying('');setLink(e.target.value)}}/><button type="button" disabled={busy} onClick={paste}>Paste</button></div>
 {url&&<a target="_blank" rel="noopener noreferrer" href={url}>Open original to copy caption ↗</a>}
 {player&&(playing===player?
  <><iframe title="TikTok preview" src={player} width="100%" height="360" allowFullScreen/><TabAudio language={language} places={places} showMap={showMap}/><button type="button" onClick={()=>setPlaying('')}>Close preview</button></>:
  <p><button type="button" className="pill" onClick={()=>setPlaying(player)}>Load TikTok preview</button>Loads content from TikTok. Copy any place names below.</p>)}
 {url&&!player&&new URL(url).hostname.endsWith('tiktok.com')&&<p>Choose Find destinations to resolve this TikTok share link.</p>}
 <p>Paste a TikTok post or share link to find places mentioned in its transcript. Entering text overrides transcript lookup. For a video you own or can analyze, choose a local file below.</p>
 {reviews&&<p>Successful TikTok lookups appear in your private import history under Me. Only the latest 20 are kept.</p>}
 <label htmlFor="caption">Caption or place names</label>
 <textarea disabled={busy} id="caption" rows={3} maxLength={5000} placeholder="e.g. Angkor Wat and ភ្នំគូលែន" value={caption} onChange={e=>{clear();setCaption(e.target.value)}}/>
 <button className="pill" disabled={busy||pending}>Find destinations</button>
 </form>
 <div role="status">{message}</div>
 {results.length>0&&<button className="pill" onClick={()=>showMap(results,hints)}>Show matches on map</button>}
 {results.map(p=><button className="match" key={p.id} onClick={()=>select(p)}>{p.name} {p.km} {p.evidence} {(p.id.startsWith('osm-')||p.id.startsWith('geo-'))&&p.lat.toFixed(5)+', '+p.lng.toFixed(5)} ↗</button>)}
 {review&&<details open={hints.length>0||!results.length}>
  <summary>Missing a place? Search beyond Roam</summary>
  <p>Low confidence · Check the spelling. Suggestions stay unpinned.</p>
  {hints.map(name=><button type="button" className="match" key={name} onClick={()=>setTerm(name)}>{name}</button>)}
  <label htmlFor="map-term">Public place name</label>
  <input id="map-term" maxLength={80} value={term} onChange={e=>setTerm(e.target.value)}/>
  <p>Opening the search shares this name and “Cambodia” with OpenStreetMap. Remove any personal details first.</p>
  {term.trim()&&<a href={'https://www.openstreetmap.org/search?'+new URLSearchParams({query:term.trim()+', Cambodia'})} target="_blank" rel="noreferrer">Search OpenStreetMap ↗</a>}
 </details>}
 <details><summary>Analyze a local video</summary>
 <input aria-label="Choose a local video" disabled={busy} type="file" accept="video/mp4,video/quicktime,video/webm" onChange={e=>{const file=e.target.files?.[0];clear();setReport('');setClip(undefined);setPreview('');if(!file)return;if(file.size>15*1024*1024)return setReport('Choose a video up to 15 MB.');setClip(file);setPreview(URL.createObjectURL(file))}}/>
 {preview&&<video controls playsInline src={preview}/>}
 <p>MP4, MOV or WebM · 15 MB · 60 seconds · 1080p. Analysis sends a temporary copy to the local server on this computer.</p>
 {clip&&<button className="pill" disabled={busy} onClick={analyze}>{busy?'Analyzing…':'Analyze video'}</button>}
 <p role="status">{report}</p></details>
 </section>
}
