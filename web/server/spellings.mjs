import {readFile,mkdir,readdir,writeFile,rename,unlink} from 'node:fs/promises'
import {join} from 'node:path'
import {createHash} from 'node:crypto'
import {cafes} from '../app/catalog.ts'

const root=join(process.cwd(),'.roam-data','spellings')
const normalize=s=>s.normalize('NFC').replace(/[\u200b-\u200d\ufeff]/g,'').toLowerCase().replace(/\s+/gu,' ').trim()
let catalog
async function load(){
 const read=async path=>JSON.parse(await readFile(join(process.cwd(),path),'utf8'))
 const places=[...await read('../api/src/main/resources/places.json'),...cafes,...await read('app/sites.json'),...await read('app/venues.json')]
 for(const [id,name,km] of await read('app/extra-places.json'))places.push({id,name,km})
 for(const [id,name,km] of await read('app/geonames.json'))places.push({id:'geo-'+id,name,km})
 return new Map(places.map(({id,name,km})=>[id,{name,km}]))
}
async function names(){return catalog??=await load()}
async function files(dir){
 try{return (await readdir(dir)).filter(f=>/^[a-f0-9]{64}\.(pending|approved)$/.test(f))}
 catch(e){if(e.code==='ENOENT')return [];throw e}
}
export async function submit(item,dir=root){
 if(!item||Object.keys(item).sort().join()!=='alias,id'||typeof item.alias!=='string')throw Error('Invalid fields')
 const alias=normalize(item.alias),id=item.id
 if(!/^[\p{L}][\p{L}\p{M} ’'-]{3,59}$/u.test(alias)||!(await names()).has(id))throw Error('Invalid place or spelling')
 const token=createHash('sha256').update(JSON.stringify([alias,id])).digest('hex')
 await mkdir(dir,{recursive:true,mode:0o700})
 const list=await files(dir)
 if(list.includes(token+'.approved')||list.includes(token+'.pending'))return token
 if(list.length>=500)throw Error('Queue full')
 await writeFile(join(dir,token+'.pending'),JSON.stringify({alias,id}),{flag:'wx',mode:0o600})
 return token
}

export async function entries(dir=root,approvedOnly=false){
 const list=[]
 for(const file of await files(dir)){
  const [token,state]=file.split('.')
  if(approvedOnly&&state!=='approved')continue
  const {alias,id}=JSON.parse(await readFile(join(dir,file),'utf8'))
  const p=(await names()).get(id)
  if(p)list.push({token,state,alias,id,name:p.name})
 }
 return list
}

// Local operator only. No HTTP endpoint can approve a submission.
export async function decide(token,action,dir=root){
 const list=await entries(dir)
 const row=list.find(r=>r.token===token)
 if(!row||!['approve','reject','revoke'].includes(action)||((action==='revoke')!==(row.state==='approved')))throw Error('Invalid decision')
 const path=join(dir,token+'.'+row.state)
 if(action!=='approve')return unlink(path)
 if(list.some(r=>r.state==='approved'&&r.alias===row.alias))throw Error('Alias already assigned')
 for(const [id,p] of await names()){
  if(id!==row.id&&[p.name,p.km].some(n=>n&&normalize(n)===row.alias))throw Error('Conflicts with catalog')
 }
 await rename(path,join(dir,token+'.approved'))
}
export async function suggestions(text,matched,dir=root){
 const source=normalize(text.slice(0,30000).replace(/(?:https?:\/\/|www\.)\S+/gi,' '))
 const result=new Set()
 for(const {alias,id,name} of await entries(dir,true)){
  if(matched.includes(id))continue
  // Validation prohibits regex metacharacters. Require complete words in Latin text.
  const present=/[ក-៿]/u.test(alias)?source.includes(alias):new RegExp('(?:^|[^a-z0-9])'+alias+'(?![a-z0-9])','u').test(source)
  if(present)result.add(name)
  if(result.size>=5)break
 }
 return [...result]
}
