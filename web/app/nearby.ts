import type {Place} from './catalog'

export const nearbyFilters=['All','Food','Cafés','Sights'] as const
export type NearbyFilter=typeof nearbyFilters[number]

function category(place:Place){
 if(/^(Restaurant|Fast Food|Restaurants)$/i.test(place.category))return 'Food'
 if(/^(Cafe|Café)$/i.test(place.category))return 'Cafés'
 if(/^(Temples?|Nature|Villages?|Landmarks?|Attraction|Place Of Worship|Viewpoint|Museum|Artwork|Marketplace)$/i.test(place.category))return 'Sights'
}
const radians=Math.PI/180
function distance(a:Place,b:Place){
 const lat=Math.sin((a.lat-b.lat)*radians/2)
 const lng=Math.sin((a.lng-b.lng)*radians/2)
 return 12742000*Math.asin(Math.sqrt(lat*lat+Math.cos(a.lat*radians)*Math.cos(b.lat*radians)*lng*lng))
}
const same=(a:Place,b:Place)=>a.name.trim().toLowerCase()===b.name.trim().toLowerCase()&&distance(a,b)<100
export function nearby(origin:Place,places:Place[],filter:NearbyFilter){
 const results:{place:Place,metres:number}[]=[]
 for(const place of places){
  const group=category(place)
  if(!group||place.id===origin.id||(filter!=='All'&&group!==filter))continue
  const metres=distance(origin,place)
  if(metres<=5000&&!same(place,origin))results.push({place,metres})
 }
 results.sort((a,b)=>a.metres-b.metres)
 const unique:typeof results=[]
 for(const row of results){
  if(!unique.some(r=>same(r.place,row.place)))unique.push(row)
  if(unique.length===6)break
 }
 return unique
}
