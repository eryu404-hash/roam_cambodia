import type {ReactNode} from 'react'
import type {ImportRow} from './history'
import {useEffect,useRef,useState} from 'react'

type Profile={history:ImportRow[],owner:string,email:string,saved:string[],reviews:Record<string,string[]>}
type Action='record'|'deleteImport'|'session'|'register'|'login'|'logout'|'save'|'remove'|'review'|'forget'
export function useAccount(){
 const [member,set]=useState<Profile|null>(null)
 const [busy,wait]=useState(true)
 const [error,warn]=useState('')
 const lock=useRef(false)
 const channel=useRef<BroadcastChannel|null>(null)
 async function request(action:Action,fields:Record<string,unknown>={}){
  if(lock.current)return false
  lock.current=true
  wait(true)
  warn('')
  try{
   const r=await fetch('/api/v1/account',{method:'POST',cache:'no-store',headers:{'Content-Type':'application/json'},
    body:JSON.stringify({...fields,owner:member?.owner,action})})
   const data=await r.json()
   if(action==='session'&&member&&r.ok&&data.owner!==member.owner){
    window.location.reload()
    return false
   }
   if(!r.ok){
    if(member&&(r.status===401||r.status===403))window.location.reload()
    warn(data.error||'Account request failed.')
    return false
   }
   set(data.owner?data:null)
   if(['login','register','logout'].includes(action))channel.current?.postMessage('account changed')
   return true
  }catch{
   warn('Accounts unavailable. Check the local API and retry.')
   return false
  }finally{lock.current=false;wait(false)}
 }
 useEffect(()=>{
  if(!member)return
  const expiry=Date.now()+30*60_000
  const check=()=>{if(Date.now()>=expiry)window.location.reload()}
  const timer=setTimeout(check,30*60_000+100)
  window.addEventListener('focus',check)
  return ()=>{clearTimeout(timer);window.removeEventListener('focus',check)}
 },[member])
 useEffect(()=>{
  void request('session')
  if(typeof BroadcastChannel==='undefined')return
  const bus=new BroadcastChannel('roam.account')
  channel.current=bus
  bus.onmessage=()=>window.location.reload()
  return ()=>bus.close()
 },[])
 return {member,busy,error,request}
}

export function Account({account,count,showSaved,reset,children}:{children?:ReactNode,account:ReturnType<typeof useAccount>,count:number,showSaved:()=>void,reset:()=>void}){
 const [register,mode]=useState(false)
 const {member,busy,error,request}=account
 return <section className="account">
  <small>{member?'My account':'Roam Cambodia'}</small>
  <h2>{member?'My places':register?'Create account':'Sign in'}</h2>
  {member?<><p>{member.email}</p>
   <p>{count} saved places · {Object.keys(member.reviews).length} video reviews</p>
   {children}
   <button className="pill" disabled={busy} onClick={()=>request('session')}>Refresh account</button>
   <button className="pill" disabled={busy} onClick={async()=>{if(await request('logout'))reset()}}>Sign out</button></>:
   <form key={String(register)} onSubmit={async e=>{
    e.preventDefault()
    const data=new FormData(e.currentTarget)
    if(await request(register?'register':'login',{email:data.get('email'),password:data.get('password')}))reset()
   }}>
    <p>Keep places and corrections in a private account on this Mac. Guest saves stay separate.</p>
    <label>Email<input required name="email" type="email" autoComplete="username" maxLength={254}/></label>
    <label>Password<input required name="password" type="password" minLength={12} maxLength={128}
     autoComplete={register?'new-password':'current-password'}/></label>
    {register&&<small>Use a unique password with 12–128 characters. This local beta has no email verification or password reset.</small>}
    <button className="pill" disabled={busy}>{register?'Create account':'Sign in'}</button>
    <button type="button" disabled={busy} onClick={()=>mode(!register)}>{register?'Already registered? Sign in':'New here? Create account'}</button>
   </form>}
  {error&&<p role="alert">{error}</p>}
  <button className="pill" onClick={showSaved}>{member?'View saved places':'Continue as guest · '+count+' saved'}</button>
  <p><a href="/testing">Test TikTok destination accuracy</a></p>
 </section>
}
