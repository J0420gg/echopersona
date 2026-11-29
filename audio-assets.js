// Some static hosts return 200 for Range requests. A completed Blob gives
// every browser a seekable source without decoding a long track into memory.
const entries=new Map(),limit=64*1024*1024;
function trim(){
 let bytes=[...entries.values()].reduce((n,e)=>n+e.size,0);
 for(const [key,e] of entries){if(bytes<=limit)break;if(e.refs||!e.url)continue;URL.revokeObjectURL(e.url);entries.delete(key);bytes-=e.size;}
}
export function acquireMedia(src){
 const url=new URL(src,location.href);
 if(url.protocol!=='https:'||url.origin!==location.origin)return {ready:Promise.resolve(src),release(){}};
 let entry=entries.get(url.href);
 if(!entry){
  entry={refs:0,size:0,url:null};entries.set(url.href,entry);
  entry.ready=fetch(url.href,{cache:'no-cache'}).then(response=>{if(!response.ok)throw Error('Media HTTP '+response.status);return response.blob();}).then(blob=>{entry.size=blob.size;entry.url=URL.createObjectURL(blob);trim();return entry.url;}).catch(error=>{entries.delete(url.href);throw error;});
 }
 entry.refs++;let released=false;
 return {ready:entry.ready,release(){if(released)return;released=true;entry.refs--;trim();}};
}
// Keep already-open pages compatible while a release is being replaced.
export const acquireAudio=acquireMedia;
