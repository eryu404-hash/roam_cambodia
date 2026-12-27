import assert from 'node:assert/strict'
const origin='http://127.0.0.1:3000'
const send=(body,from=origin,type='application/json')=>fetch(origin+'/api/find-places',{
 method:'POST',headers:{origin:from,'content-type':type},body
})
assert.equal((await send('{}','https://example.org')).status,403)
assert.equal((await send('x'.repeat(8193))).status,413)
assert.equal((await send('{}',origin,'text/plain')).status,415)
assert.equal((await send('{"url":"https://www.tiktok.com.example.org/@fake/video/123"}')).status,400)
assert.equal((await send('{')).status,400)
const res=await fetch(origin)
assert.match(res.headers.get('content-security-policy'),/frame-ancestors 'none'/)
assert.equal(res.headers.get('x-content-type-options'),'nosniff')
console.log('Origin, size, type, spoofed host, malformed JSON and browser headers passed')
