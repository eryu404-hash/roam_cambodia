import {suggestions} from '../../../server/spellings.mjs'
import {appleNames} from '../../../server/local-names.mjs'
import {readFile} from 'node:fs/promises'
import {join} from 'node:path'

// Only operator-approved transcripts for public display belong here.
export async function GET(request:Request){
 const id=new URL(request.url).searchParams.get('id')
 if(!id||!/^\d{1,22}$/.test(id))return new Response(null,{status:400})
 try{
  const file=join(process.cwd(),'../media/approved',id+'.txt')
  const text=(await readFile(file,'utf8')).trim()
  return text?Response.json({text,tags:await appleNames(text),reviewed:await suggestions(text,[]).catch(()=>[])}):new Response(null,{status:404})
 }catch(e){
  return new Response(null,{status:(e as NodeJS.ErrnoException).code==='ENOENT'?404:500})
 }
}
