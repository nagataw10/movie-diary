const {createCloudHandler}=require('../lib/cloud-store');
const blob=require('@vercel/blob');
const options={access:'private',addRandomSuffix:false,contentType:'application/json'};
async function trackStorageOperation(operation,fn) {
  try { return await fn(); } catch(error) {
    if(error && typeof error==='object') error.storageOperation=operation;
    throw error;
  }
}
const store={
  async read(path) {
    return trackStorageOperation('read',async()=>{
    const result=await blob.get(path,{access:'private',useCache:false});
    if(!result || result.statusCode===404)return null;
    if(result.statusCode!==200)throw Error('Unexpected blob response');
    return {value:JSON.parse(await new Response(result.stream).text()),etag:result.blob.etag};
    });
  },
  create(path,value,extra={}) {
    return trackStorageOperation('create',()=>blob.put(path,JSON.stringify(value),{...options,...extra,allowOverwrite:false}));
  },
  replace(path,value,etag,extra={}) {
    if(!etag)throw Error('Missing blob ETag');
    return trackStorageOperation('update',()=>blob.put(path,JSON.stringify(value),{...options,...extra,ifMatch:etag,allowOverwrite:true}));
  },
  isConflict(error) {
    return error instanceof blob.BlobPreconditionFailedError ||
      /already exists|already been uploaded|not allowed to overwrite|overwrite.*not allowed/i.test(String(error?.message||''));
  }
};
module.exports=createCloudHandler({
  store,secret:process.env.MOVIE_DIARY_SESSION_SECRET,
  secure:!!process.env.VERCEL || process.env.NODE_ENV==='production'
});
