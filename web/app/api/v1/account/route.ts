import {apiOrigin} from '../../../../server/api-origin.mjs'
import {readLimited} from '../../../../server/body.mjs'

const headers={'Cache-Control':'no-store'}
const error=(status:number,message:string)=>Response.json({error:message},{status,headers})

export async function POST(req:Request){
 const origin=req.headers.get('origin')
 if(!origin||!/^http:\/\/(127\.0\.0\.1|localhost):\d+$/.test(origin)||origin!=='http://'+req.headers.get('host'))
  return error(403,'Use the local website.')
 if(req.headers.get('content-type')?.split(';')[0]!=='application/json')return error(415,'JSON required.')
 const bytes=await readLimited(req.body,Number(req.headers.get('content-length')),8192)
 if(!bytes)return error(413,'Request too large or incomplete.')
 try{
  const cookie=req.headers.get('cookie')?.split(';').map(c=>c.trim()).find(c=>/^roam_session=[a-zA-Z0-9._-]+$/.test(c))
  const r=await fetch(apiOrigin+'/api/v1/account',{
   method:'POST',cache:'no-store',redirect:'error',signal:AbortSignal.timeout(12000),
   headers:{'Content-Type':'application/json','X-Roam-Local':'1',...(cookie?{cookie}:{})},body:bytes
  })
  const data=await r.json()
  const response=Response.json(r.ok?data:{error:data.error||'Account request failed.'},{status:r.status,headers})
  for(const set of r.headers.getSetCookie()){
   if(set.startsWith('roam_session='))response.headers.append('Set-Cookie',set)
  }
  return response
 }catch{return error(503,'Start the local accounts API and retry.')}
}
