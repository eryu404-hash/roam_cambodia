export default {
  devIndicators:false,
  async rewrites(){
    return [{source:'/api/v1/places',destination:'http://127.0.0.1:8080/api/v1/places'}]
  }
}
