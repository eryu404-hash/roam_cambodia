import {suggestions} from '../../../server/spellings.mjs'
import {apiOrigin} from '../../../server/api-origin.mjs'
import {readLink} from '../../../server/body.mjs'
import {extended} from '../../extended'
import sites from '../../sites.json'
import rows from '../../geonames.json'
import {appleNames,localNames} from '../../../server/local-names.mjs'
import venues from '../../venues.json'
import {transcript,lookupFailure,createJobStore} from '../../../server/transcript.mjs'
import {cafes,geoPlaces,nameHints,mentions,tiktokPlayer,type Place} from '../../catalog'
const jobs=createJobStore()
const national=geoPlaces(rows)
let requests:number[]=[]
type Result={ids:string[],evidence:Record<string,string|undefined>,hints:string[]}
const pending=new Map<string,Promise<Result>>()
const cache=new Map<string,{result:Result,expires:number}>()
async function find(url:string){
 const response=await fetch(apiOrigin+'/api/v1/places',{cache:'no-store',signal:AbortSignal.timeout(8000)}).catch(()=>null)
 if(!response?.ok)throw Error('Catalog unavailable')
 const places:Place[]=await response.json()
 const mode=process.env.ROAM_AUTO_SPEECH==='true'?'auto':'native'
 const {text}=await transcript(url,process.env.SUPADATA_API_KEY,mode,fetch,undefined,jobs)
 const [tags,model]=await Promise.all([appleNames(text),localNames(text,process.env.ROAM_LOCAL_MODEL)])
 const extra=[...tags,...(Array.isArray(model)?model:[])]
 const matches=mentions([...places,...venues,...sites,...cafes,...extended,...national],text,tags)
 const ids=matches.map(p=>p.id)
 const reviewed=await suggestions(text,ids).catch(()=>[])
 return {ids,evidence:Object.fromEntries(matches.map(p=>[p.id,p.evidence])),hints:[...new Set([...reviewed,...nameHints(text,matches,extra)])].slice(0,5)}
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
 const body=await readLink(req,size)
 const player=typeof body?.url==='string'&&tiktokPlayer(body.url)
 if(!player)return Response.json({error:'Enter a full TikTok video URL.'},{status:400})
 const hit=cache.get(player)
 if(hit&&hit.expires>Date.now())return Response.json(hit.result)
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
  const result=await task
  if(cache.size>=100)cache.delete(cache.keys().next().value!)
  cache.set(player,{result,expires:Date.now()+3600000})
  return Response.json(result)
 }catch(e){
  const [status,error]=lookupFailure(e)
  return Response.json({error},{status:Number(status)})
 }finally{pending.delete(player)}
}
