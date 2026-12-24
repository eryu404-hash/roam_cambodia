import {strict as assert} from 'node:assert'
import {mkdtemp,rm,readFile} from 'node:fs/promises'
import {tmpdir} from 'node:os'
import {join} from 'node:path'
import {execFileSync} from 'node:child_process'
import {createRequire} from 'node:module'
const sharp=createRequire(new URL('../web/package.json',import.meta.url))('sharp')
const origin='http://127.0.0.1:3000'
const send=(body,from=origin)=>fetch(origin+'/api/analyze',{method:'POST',body,
 headers:{origin:from,'x-roam-clip':'local'}})
const dir=await mkdtemp(join(tmpdir(),'roam-smoke-'))
try{
 assert.equal((await send('bad','https://example.com')).status,403)
 assert.equal((await send('bad')).status,422)
 const image=join(dir,'title.png'),clip=join(dir,'test.mp4')
 await sharp(Buffer.from('<svg width="960" height="540"><rect width="100%" height="100%" fill="white"/><text x="120" y="280" font-size="80" font-family="Arial">Angkor Wat</text></svg>')).png().toFile(image)
 execFileSync('ffmpeg',['-v','error','-loop','1','-i',image,'-t','2','-r','5','-pix_fmt','yuv420p',clip])
 const response=await send(await readFile(clip))
 assert.equal(response.status,200)
 assert.match((await response.json()).screen,/Angkor Wat/)
 console.log('Passed origin check, invalid clip rejection and OCR')
}finally{await rm(dir,{recursive:true,force:true})}
