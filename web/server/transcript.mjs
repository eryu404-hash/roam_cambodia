import {setTimeout as wait} from 'node:timers/promises'
import {tiktokPlayer} from '../app/catalog.ts'
const endpoint='https://api.supadata.ai/v1/transcript'

export function createJobStore(clock=Date.now){
 const jobs=new Map()
 return {
  get(id){
   const now=clock()
   for(const [key,value] of jobs)if(value.expires<=now)jobs.delete(key)
   return jobs.get(id)?.job
  },
  set(id,job){
   if(jobs.size>=100)jobs.delete(jobs.keys().next().value)
   jobs.set(id,{job,expires:clock()+15*60000})
  },
  delete(id){jobs.delete(id)}
 }
}

export async function transcript(raw,key,mode='native',request=fetch,pause=wait,store=createJobStore()){
 if(!tiktokPlayer(raw))throw Error('Use a full TikTok post URL.')
 const path=new URL(raw).pathname
 if(!/^\/@[\w.-]+\/video\/\d+\/?$/.test(path))throw Error('Expected /@creator/video/id')
 if(!key)throw Error('Missing SUPADATA_API_KEY. No request made.')
 if(!['native','auto'].includes(mode))throw Error('Choose native or auto.')
 const params=new URLSearchParams({url:'https://www.tiktok.com'+path,text:'true',mode})
 const id=mode+':'+tiktokPlayer(raw)
 let job=store?.get(id)??''
 for(let n=0;n<31;n++){
  if(n)await pause(3000)
  const r=await request(job?endpoint+'/'+job:endpoint+'?'+params,{
    headers:{'x-api-key':key},redirect:'error',signal:AbortSignal.timeout(job ? 15000 : 60000),cache:'no-store'})
  if(job&&[404,410,206].includes(r.status))store?.delete(id)
  if(r.status===206)throw Error('Transcript unavailable or incomplete.')
  if(!r.ok)throw Error('Provider HTTP '+r.status)
  const body=await r.json()
  if(body.status==='failed'){store?.delete(id);throw Error('Transcription failed.')}
  if(!job&&r.status===202){
   if(typeof body.jobId!=='string'||!/^[-\w]+$/.test(body.jobId))throw Error('Invalid job ID.')
   job=body.jobId
   store?.set(id,job)
   continue
  }
  if(job&&(r.status===202||['queued','processing','pending','active'].includes(body.status)))continue
  store?.delete(id)
  const data=body.result??body
  const text=typeof data.content==='string'?data.content:
    Array.isArray(data.content)?data.content.map(c=>c.text).join(' '):''
  if(!text.trim())throw Error('No usable transcript.')
  return {text,language:data.lang??'unknown'}
 }
 throw Error('Polling timed out. Check provider dashboard before retrying.')
}

export function lookupFailure(error){
 const message=error instanceof Error ? error.message : ''
 if(error?.name==='TimeoutError'||message.startsWith('Polling timed out'))
  return [504,'Supadata took too long. Retry in a minute or enter a caption.']
 if(message==='Catalog unavailable')
  return [503,'The destination catalog is offline. Check the local API on port 8080.']
 if(message.startsWith('Missing SUPADATA_API_KEY'))
  return [503,'Set SUPADATA_API_KEY in web/.env.local and restart Roam.']
 if(message.includes('unavailable or incomplete')||message==='No usable transcript.'||message==='Provider HTTP 404')
  return [422,'No usable captions were returned. Try a caption or local video.']
 if(message.startsWith('Expected /@'))
  return [400,'Paste the full TikTok address with the creator name and video ID.']
 if(message==='Provider HTTP 401'||message==='Provider HTTP 403')
  return [502,'Supadata denied access. Check the server key and account permissions.']
 if(message==='Provider HTTP 402')
  return [502,'Supadata requires billing or credits. Check the account dashboard.']
 if(message==='Provider HTTP 429')
  return [429,'Supadata limited this request. Wait a minute before trying again.']
 if(message==='fetch failed')
  return [502,'Could not reach Supadata. Check the server network connection.']
 return [502,'Supadata could not return this transcript. Try again later or enter a caption.']
}
