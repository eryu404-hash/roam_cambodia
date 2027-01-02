import {entries,decide} from './spellings.mjs'
const [action='list',token]=process.argv.slice(2)
if(action!=='list')await decide(token,action)
for(const row of await entries())console.log(JSON.stringify(row))
