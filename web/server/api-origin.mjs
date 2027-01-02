// Deployment setting only. Never derive the internal service URL from browser input.
const port=process.env.ROAM_API_PORT??'8080'
if(!/^[1-9][0-9]{0,4}$/.test(port)||Number(port)>65535)throw Error('Invalid ROAM_API_PORT')
export const apiOrigin='http://127.0.0.1:'+port
