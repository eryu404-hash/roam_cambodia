import {readLimited} from '../../../server/body.mjs'
import {mkdtemp,rm,writeFile} from 'node:fs/promises'
import {execFile} from 'node:child_process'
import {tmpdir} from 'node:os'
import {join,resolve} from 'node:path'
import {promisify} from 'node:util'

const limit=15*1024*1024
let busy=false
const error=(message:string,status:number)=>Response.json({error:message},{status})

export async function POST(req:Request){
  const origin=req.headers.get('origin')
  if(!origin || !/^http:\/\/(localhost|127\.0\.0\.1):\d+$/.test(origin) ||
    new URL(origin).host!==req.headers.get('host') || req.headers.get('x-roam-clip')!=='local')
    return error('Use this feature on the local website.',403)
  const size=Number(req.headers.get('content-length'))
  if(!size || size>limit || !req.body)return error('Choose a video up to 15 MB.',413)
  if(busy)return error('A clip is already being processed. Try again shortly.',429)
  busy=true
  let dir=''
  try{
    dir=await mkdtemp(join(tmpdir(),'roam-clip-'))
    const bytes=await readLimited(req.body,size,limit)
    if(!bytes)return error('Incomplete clip.',400)
    await writeFile(join(dir,'clip'),bytes)
    const root=resolve(process.cwd(),'../media')
    const {stdout}=await promisify(execFile)(join(root,'.venv/bin/python'),[join(root,'analyze.py'),dir,req.headers.get('x-roam-source')==='tab'?'tab':'clip'],{timeout:175000,env:{ROAM_LANGUAGE:req.headers.get('x-roam-language')==='km'?'km':'auto',NODE_ENV:process.env.NODE_ENV,PATH:process.env.PATH,HOME:dir,TMPDIR:dir,LANG:'en_US.UTF-8'}})
    const result=JSON.parse(stdout)
    return Response.json(result,{status:result.error?422:200})
  }catch{
    return error('Local media tools unavailable. Use the manual caption instead.',503)
  }finally{
    busy=false
    if(dir)await rm(dir,{recursive:true,force:true})
  }
}
