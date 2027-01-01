// Content-Length is an early check. Enforce the bound on the stream as well.
export async function readLimited(stream,size,limit){
 if(!stream||!Number.isSafeInteger(size)||size<1||size>limit)return null
 const reader=stream.getReader()
 const bytes=new Uint8Array(size)
 let offset=0
 let expired=false
 const timer=setTimeout(()=>{expired=true;void reader.cancel().catch(()=>{})},15000)
 let complete=false
 try{
  while(true){
   const {done,value}=await reader.read()
   if(done){
    complete=true
    return !expired&&offset===size?bytes:null
   }
   if(value.byteLength>size-offset)return null
   bytes.set(value,offset)
   offset+=value.byteLength
  }
 }catch{return null}
 finally{
  clearTimeout(timer)
  if(!complete)void reader.cancel().catch(()=>{})
  reader.releaseLock()
 }
}

export async function readLink(req,size){
 const bytes=await readLimited(req.body,size,8192)
 if(!bytes)return null
 try{return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes))}
 catch{return null}
}
