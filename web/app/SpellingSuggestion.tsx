import {useState} from 'react'
import type {Place} from './catalog'

export default function SpellingSuggestion({stops}:{stops:Place[]}){
 const [id,select]=useState('')
 const [alias,type]=useState('')
 const [message,note]=useState('')
 const [pending,wait]=useState(false)
 const place=stops.find(p=>p.id===id)
 return <details className="spelling">
  <summary>Suggest a public place spelling</summary>
  <p>Optional. Only the spelling and selected place ID go to the local reviewer. Approved spellings can help other travelers. Leave out personal information.</p>
  <form onSubmit={async e=>{
   e.preventDefault()
   if(!place||pending)return
   wait(true)
   try{
    const r=await fetch('/api/spellings',{method:'POST',credentials:'omit',headers:{'Content-Type':'application/json'},body:JSON.stringify({id,alias})})
    if(r.ok){type('');select('');note('Sent for review. Your private stops are unchanged.')}
    else note(r.status===429?'Please wait a minute.':'Could not submit. Check the place and spelling.')
   }catch{note('Review service unavailable.')}
   finally{wait(false)}
  }}>
   <label>Place<select required value={place?id:''} onChange={e=>{select(e.target.value);note('')}}>
    <option value="">Choose a stop</option>
    {stops.map(p=><option key={p.id} value={p.id}>{p.name} · {p.lat.toFixed(4)}, {p.lng.toFixed(4)}</option>)}
   </select></label>
   <label>Alternate spelling<input required value={alias} minLength={4} maxLength={60} onChange={e=>{type(e.target.value);note('')}}/></label>
   <button className="pill" disabled={pending||!place||alias.trim().length<4}>Submit spelling for review</button>
   <p role="status">{message}</p>
  </form>
 </details>
}
