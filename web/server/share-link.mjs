import {videoLink} from '../app/catalog.ts'

export async function expandTikTok(raw,request=fetch){
 if(typeof raw!=='string'||!videoLink(raw))return null
 let url=new URL(raw)
 const signal=AbortSignal.timeout(8000)
 for(let i=0;i<=3;i++){
  if(!videoLink(url.href))return null
  if(['www.tiktok.com','tiktok.com','m.tiktok.com'].includes(url.hostname)&&/^\/@[\w.-]+\/video\/\d{1,22}\/?$/.test(url.pathname))
   return 'https://www.tiktok.com'+url.pathname
  const short=['vt.tiktok.com','vm.tiktok.com'].includes(url.hostname)||
   (['tiktok.com','www.tiktok.com','m.tiktok.com'].includes(url.hostname)&&url.pathname.startsWith('/t/'))
  if(!short||i===3)return null
  const response=await request(url.origin+url.pathname,{redirect:'manual',signal,cache:'no-store'})
  await response.body?.cancel()
  const next=response.headers.get('location')
  if(!next||![301,302,303,307,308].includes(response.status))return null
  url=new URL(next,url)
 }
 return null
}
