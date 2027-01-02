import {useMemo,useState} from 'react'
import type {Place} from './catalog'
import {replay,type ImportRow} from './history'

export default function ImportHistory({rows,reviews,catalog,disabled,remove,reopen}:{
 rows:ImportRow[],reviews:Record<string,string[]>,catalog:Place[],disabled:boolean,
 remove:(video:string)=>Promise<boolean>,reopen:(places:Place[],video:string,corrected:boolean)=>void
}){
 const [confirm,setConfirm]=useState('')
 const byId=useMemo(()=>new Map(catalog.map(p=>[p.id,p])),[catalog])
 return <details className="imports">
  <summary>Import History ({rows.length})</summary>
  <p>{rows.length?'Reopen a map without a new transcript lookup. Saved corrections take priority.':'Your next successful TikTok lookup will appear here.'}</p>
  {rows.map(row=>{
   const ids=reviews[row.video]??row.ids.map(id=>id.slice(1))
   const names=[...new Set(ids.map(id=>byId.get(id)?.name))]
   const stale=names.includes(undefined)
   return <article key={row.video}>
    <small>{new Date(row.time).toLocaleString()} · TikTok …{row.video.slice(-6)}</small>
    <strong>{stale?'Some places are no longer available':names.join(' · ')||'No stops'}</strong>
    {reviews[row.video]&&<small>Saved correction</small>}
    {confirm===row.video?<div>
     <p>Remove this history entry? Favorites and corrections will stay saved.</p>
     <button disabled={disabled} onClick={()=>setConfirm('')}>Cancel</button>
     <button disabled={disabled} onClick={async()=>{if(await remove(row.video))setConfirm('')}}>Confirm removal</button>
    </div>:<div>
     <button className="pill" disabled={disabled||stale} onClick={()=>{
      const result=replay(row,catalog,reviews)
      if(result)reopen(result.places,row.video,result.corrected)
     }}>Reopen map</button>
     <button disabled={disabled} onClick={()=>setConfirm(row.video)}>Remove</button>
    </div>}
   </article>
  })}
 </details>
}
