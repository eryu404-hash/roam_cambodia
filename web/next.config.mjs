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
    return [{source:'/api/v1/places',destination:'http://127.0.0.1:8080/api/v1/places'}]
  }
}
