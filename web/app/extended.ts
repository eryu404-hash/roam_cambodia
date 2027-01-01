import rows from './extra-places.json'
import type {Place} from './catalog'
export const extended:Place[]=rows.map(([id,name,km,category,lat,lng])=>({
 id:String(id),name:String(name),km:String(km),category:String(category),
 lat:Number(lat),lng:Number(lng),description:'OpenStreetMap · Cambodia · Approximate location',
 source:'https://www.openstreetmap.org/'+String(id).slice(4).replace('-','/')
}))
