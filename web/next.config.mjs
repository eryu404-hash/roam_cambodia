import {apiOrigin} from './server/api-origin.mjs'
export default {
  devIndicators:false,
  async headers(){
    return [{source:'/:path*',headers:[
      {key:'X-Content-Type-Options',value:'nosniff'},
      {key:'Content-Security-Policy',value:"frame-ancestors 'none'; object-src 'none'; base-uri 'self'; frame-src https://www.tiktok.com"},
      {key:'Permissions-Policy',value:'camera=(), microphone=(), geolocation=()'}
    ]}]
  },
  async rewrites(){
    return [{source:'/api/v1/places',destination:apiOrigin+'/api/v1/places'}]
  }
}
