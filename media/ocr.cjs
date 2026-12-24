const {createWorker}=require('tesseract.js')
const fs=require('node:fs')
const path=require('node:path')
async function read(){
 const dir=process.argv[2]
 for(const lang of ['eng','khm']){
  const filename=lang+'.traineddata.gz'
  fs.copyFileSync(path.join(__dirname,'node_modules/@tesseract.js-data',lang,'4.0.0_best_int',filename),path.join(dir,filename))
 }
 const worker=await createWorker(['eng','khm'],1,{langPath:dir,cacheMethod:'none'})
 try{
  for(const file of fs.readdirSync(dir).filter(name=>name.endsWith('.png')).sort()){
   const result=await worker.recognize(path.join(dir,file))
   console.log(result.data.text.trim())
  }
 }finally{await worker.terminate()}
}
read().catch(()=>process.exit(1))
