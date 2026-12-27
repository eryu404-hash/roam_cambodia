import venues from '../../venues.json'
import {transcript,lookupFailure} from '../../../server/transcript.mjs'
import {mentions,tiktokPlayer,type Place} from '../../catalog'
let requests:number[]=[]
const pending=new Map<string,Promise<string[]>>()
const cache=new Map<string,{ids:string[],expires:number}>()
async function find(url:string){
 const response=await fetch('http://127.0.0.1:8080/api/v1/places',{cache:'no-store',signal:AbortSignal.timeout(8000)}).catch(()=>null)
 if(!response?.ok)throw Error('Catalog unavailable')
 const places:Place[]=await response.json()
 const {text}=await transcript(url,process.env.SUPADATA_API_KEY)
 return mentions([...places,...venues],text).map(p=>p.id)
}
export async function POST(req:Request){
 const origin=req.headers.get('origin')
 if(!origin||!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)||new URL(origin).host!==req.headers.get('host'))
  return Response.json({error:'Use the local Roam website.'},{status:403})
 const size=Number(req.headers.get('content-length'))
 if(!Number.isSafeInteger(size)||size<=0||size>8192)
  return Response.json({error:'Use a shorter video URL.'},{status:413})
 if(req.headers.get('content-type')?.split(';')[0]!=='application/json')
  return Response.json({error:'Expected JSON.'},{status:415})
 const body=await req.json().catch(()=>null)
 const player=typeof body?.url==='string'&&tiktokPlayer(body.url)
 if(!player)return Response.json({error:'Enter a full TikTok video URL.'},{status:400})
 const hit=cache.get(player)
 if(hit&&hit.expires>Date.now())return Response.json({ids:hit.ids})
 try{
  if(!pending.has(player)){
   const now=Date.now()
   requests=requests.filter(time=>now-time<60000)
   if(requests.length>=6||pending.size>=2)
    return Response.json({error:'Too many new lookups. Try again in a minute.'},{status:429})
   requests.push(now)
  }
  const task=pending.get(player)??find(body.url)
  pending.set(player,task)
  const ids=await task
  if(cache.size>=100)cache.delete(cache.keys().next().value!)
  cache.set(player,{ids,expires:Date.now()+3600000})
  return Response.json({ids})
 }catch(e){
  const [status,error]=lookupFailure(e)
  return Response.json({error},{status:Number(status)})
 }finally{pending.delete(player)}
}
