import {useEffect,useRef,useState} from 'react'
import {pinEvidence,type Place} from './catalog'

export default function MapView({places,open}:{places:Place[],open:(p:Place)=>void}){
 const el=useRef<HTMLDivElement>(null)
 const [failed,fail]=useState(false)
 useEffect(()=>{
  let stopped=false,cleanup=()=>{}
  fail(false)
  import('maplibre-gl').then(({Map,Marker,LngLatBounds,NavigationControl,setWorkerUrl})=>{
   if(stopped||!el.current)return
   setWorkerUrl("/maplibre/maplibre-gl-worker.mjs")
   const bounds=new LngLatBounds()
   const map=new Map({container:el.current,center:[103.86,13.4],zoom:10,style:{
    version:8,sources:{osm:{type:'raster',tiles:['https://tile.openstreetmap.org/{z}/{x}/{y}.png'],tileSize:256,maxzoom:19,attribution:'© <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'}},
    layers:[{id:'osm',type:'raster',source:'osm'}]}})
   const timer=setTimeout(()=>{if(!stopped && !map.isSourceLoaded('osm'))fail(true)},9000)
   map.on('idle',()=>{if(!stopped && map.isSourceLoaded('osm'))clearTimeout(timer)})
   cleanup=()=>{clearTimeout(timer);map.remove()}
   map.on('error',()=>{if(!stopped)fail(true)})
   map.addControl(new NavigationControl({showCompass:false}))
   places.forEach((p,i)=>{
    const pin=document.createElement('button')
    const inferred=p.evidence?.startsWith('Inferred')
    pin.className=inferred?'pin inferred':'pin';pin.textContent=String(i+1);pin.title=[p.name,pinEvidence(p)].filter(Boolean).join(' · ')
    pin.setAttribute('aria-label',pin.title);pin.onclick=()=>open(p)
    new Marker({element:pin}).setLngLat([p.lng,p.lat]).addTo(map)
    bounds.extend([p.lng,p.lat])
   })
   map.fitBounds(bounds,{padding:52,maxZoom:13,duration:0})
  }).catch(()=>{if(!stopped)fail(true)})
  return ()=>{stopped=true;cleanup()}
 },[places,open])
 return <section>{places.some(p=>p.evidence?.startsWith('Inferred'))&&<p className="pinLegend">Green pins match a name. Amber pins are inferred from clues.</p>}<div ref={el} className="map"/><p><a href={`https://www.openstreetmap.org/#map=12/${places[0].lat}/${places[0].lng}`} target="_blank" rel="noreferrer">Open {places[0].name} in OpenStreetMap ↗</a></p><small>{failed?'Map unavailable. Use the list below.':'Suggested locations · Approximate only'}</small></section>
}
