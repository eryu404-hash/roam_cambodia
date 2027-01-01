import {useEffect,useRef,useState} from 'react'
import {mentions,type Place} from './catalog'

export default function TabAudio({places,showMap,language}:{language:string,places:Place[],showMap:(p:Place[])=>void}){
 const [phase,setPhase]=useState('ready')
 const [note,setNote]=useState('')
 const [text,setText]=useState('')
 const stop=useRef<(discard:boolean)=>void>(()=>{})
 const matches=mentions(places,text)
 useEffect(()=>()=>stop.current(true),[])

 async function start(){
  if(!navigator.mediaDevices?.getDisplayMedia||typeof MediaRecorder==='undefined'){
   setNote('Tab recording is unavailable here. Try desktop Chrome or Edge on localhost.');return
  }
  let stream:MediaStream|undefined, recorder:MediaRecorder|undefined
  let cancelled=false,timer:number|undefined
  const controller=new AbortController()
  const release=()=>{
   window.clearTimeout(timer)
   stream?.getTracks().forEach(track=>track.stop())
  }
  function finish(discard:boolean){
   if(discard){cancelled=true;controller.abort()}
   if(recorder?.state==='recording')recorder.stop()
   release()
  }
  stop.current=finish
  setPhase('waiting');setNote('');setText('')
  try{
   stream=await navigator.mediaDevices.getDisplayMedia({video:true,audio:true})
   if(cancelled){release();return}
   const video=stream.getVideoTracks()[0],audio=stream.getAudioTracks()[0]
   if(video?.getSettings().displaySurface!=='browser'||!audio){
    release();setPhase('ready');setNote('Choose a browser tab and enable Share tab audio. Window and screen sharing are not accepted.');return
   }
   const mimeType=['audio/webm;codecs=opus','audio/mp4'].find(t=>MediaRecorder.isTypeSupported(t))
   if(!mimeType)throw Error()
   recorder=new MediaRecorder(new MediaStream([audio]),{mimeType})
   const chunks:Blob[]=[]
   recorder.ondataavailable=e=>{if(e.data.size)chunks.push(e.data)}
   recorder.onerror=()=>{finish(true);setPhase('ready');setNote('Recording failed. Try a different browser.')}
   recorder.onstop=async()=>{
    release()
    if(cancelled)return
    setPhase('processing')
    try{
     const body=new Blob(chunks,{type:mimeType})
     if(!body.size)throw Error()
     const response=await fetch('/api/analyze',{method:'POST',body,signal:controller.signal,
      headers:{'x-roam-clip':'local','x-roam-source':'tab','x-roam-language':language}})
     const result=await response.json()
     if(cancelled)return
     setText(result.speech||'')
     setNote(result.error||result.warnings?.[0]||(result.speech?'Check the transcript for misheard names.':'No speech detected. Check playback and tab audio.'))
    }catch{if(!cancelled)setNote('Could not analyze audio. Check local media setup.')}
    finally{if(!cancelled)setPhase('ready')}
   }
   video.onended=audio.onended=()=>finish(false)
   recorder.start()
   setPhase('recording')
   timer=window.setTimeout(()=>finish(false),60000)
  }catch{
   release()
   if(!cancelled){setPhase('ready');setNote('Recording did not start. Allow tab audio in desktop Chrome or Edge, or use a local clip.')}
  }
 }
 return <section className="audioPanel">
 <strong>Find places from speech</strong>
 <p>Only record content you have permission to analyze. Choose the tab playing TikTok, enable Share tab audio, then play the video. The browser shares the tab, but Roam records only its audio for up to 60 seconds. Stopping sends audio to this local server for transcription.</p>
 {phase==='ready'?<button type="button" className="pill" onClick={start}>Record tab audio</button>:
 phase==='recording'?<><button type="button" className="pill" onClick={()=>stop.current(false)}>Stop and analyze</button>
 <button type="button" onClick={()=>{stop.current(true);setPhase('ready');setNote('Recording discarded.')}}>Discard recording</button></>:
 <p>{phase==='waiting'?'Waiting for tab selection…':'Transcribing locally…'}</p>}
 <div role="status">{note}</div>
 {text&&<><p>{text}</p>{matches.length?<button className="pill" type="button" onClick={()=>showMap(matches)}>Map possible matches · {matches.length}</button>:<p>No catalog matches. Correct the names in the caption field below.</p>}</>}
 </section>
}
