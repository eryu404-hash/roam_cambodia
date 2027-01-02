import {useState} from 'react'
import type {Place} from './catalog'
import {nearby,nearbyFilters,type NearbyFilter} from './nearby'

export default function Nearby({origin,places,select}:{origin:Place,places:Place[],select:(p:Place)=>void}){
 const [filter,setFilter]=useState<NearbyFilter>('All')
 const results=nearby(origin,places,filter)
 return <div className="nearby">
  <h3>Nearby places</h3>
  <small>Within 5 km · straight-line distance from this pin</small>
  <div className="filters">{nearbyFilters.map(f=><button key={f} aria-pressed={filter===f} onClick={()=>setFilter(f)}>{f}</button>)}</div>
  {!results.length&&<p>No nearby matches in this category.</p>}
  {results.map(({place,metres})=><button className="neighbor" key={place.id} onClick={()=>select(place)}>
   <span><b>{place.name}</b><br/><small>{place.km} {place.category}</small></span>
   <span>{metres<1000?Math.max(1,Math.round(metres))+' m':(metres/1000).toFixed(1)+' km'} ↗</span>
  </button>)}
 </div>
}
