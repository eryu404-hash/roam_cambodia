import {mkdirSync,rmSync} from 'node:fs'
import {spawnSync} from 'node:child_process'
if(process.platform==='darwin'){
 mkdirSync('target',{recursive:true})
 const binary='target/place-names'
 rmSync(binary,{force:true})
 const compiled=spawnSync('/usr/bin/swiftc',['-module-cache-path','target/swift-cache','server/place-names.swift','-o',binary],{timeout:120000})
 if(compiled.status!==0)console.warn('Apple name tagging unavailable. Using catalog and pattern matching.')
}
