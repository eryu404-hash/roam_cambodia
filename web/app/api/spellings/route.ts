import {readLink} from '../../../server/body.mjs'
import {submit} from '../../../server/spellings.mjs'

let recent:number[]=[]
export async function POST(req:Request){
 const origin=req.headers.get('origin')
 if(!origin||!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)||origin!=='http://'+req.headers.get('host'))
  return new Response(null,{status:403})
 if(req.headers.get('content-type')!=='application/json')return new Response(null,{status:415})
 const now=Date.now()
 recent=recent.filter(time=>now-time<60000)
 if(recent.length>=10)return new Response(null,{status:429})
 recent.push(now)
 const data=await readLink(req,Number(req.headers.get('content-length')))
 try{
  await submit(data)
  return new Response(null,{status:202})
 }catch{return new Response(null,{status:422})}
}
