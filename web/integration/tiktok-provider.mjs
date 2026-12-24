import {readFileSync} from 'node:fs'
import {pathToFileURL} from 'node:url'
import {transcript} from '../server/transcript.mjs'
import {mentions} from '../app/catalog.ts'

const catalog=JSON.parse(readFileSync(new URL('../../api/src/main/resources/places.json',import.meta.url)))
export async function probe(...args){
 const {text,language}=await transcript(...args)
 return {language,characters:text.length,candidates:mentions(catalog,text).map(({id,name,km,lat,lng})=>({id,name,km,lat,lng}))}
}
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 try{console.log(JSON.stringify(await probe(process.argv[2],process.env.SUPADATA_API_KEY,process.argv[3]),null,2))}
 catch(e){console.error(e.message);process.exitCode=1}
}
