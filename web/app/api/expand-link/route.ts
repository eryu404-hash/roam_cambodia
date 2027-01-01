import {readLink} from '../../../server/body.mjs'
import {expandTikTok} from '../../../server/share-link.mjs'
let recent:number[]=[]
export async function POST(req:Request){
 const origin=req.headers.get('origin')
 if(!origin||!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)||origin!=='http://'+req.headers.get('host'))
  return new Response(null,{status:403})
 const size=Number(req.headers.get('content-length'))
 if(!size||size>8192||req.headers.get('content-type')!=='application/json')return new Response(null,{status:400})
 const now=Date.now()
 recent=recent.filter(t=>now-t<60000)
 if(recent.length>=6)return new Response(null,{status:429})
 recent.push(now)
 const body=await readLink(req,size)
 const url=await expandTikTok(body?.url).catch(()=>null)
 return url?Response.json({url}):new Response(null,{status:422})
}
