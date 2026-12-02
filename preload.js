import {files} from './guide-assets.js';

const mobile=matchMedia('(pointer: coarse), (max-width: 760px)').matches;
const apple=/Apple/.test(navigator.vendor);
const backgrounds=new Set(['assets/welcome-home-20261020.webp','assets/welcome-narrator-20261020.webp','assets/home-scene.webp','assets/gallery-wall.webp']);
const aac=Boolean(document.createElement('audio').canPlayType('audio/mp4'));
const urls=new Map(), records=new Map();
const home='assets/welcome-home-20261020.webp';
export function devicePath(path){
 if(!mobile)return path;
 if(path==='assets/scene-1.webp')return 'ewer-first-mobile.webp';
 if(!path.startsWith('assets/playback/')||path.includes('-lite.'))return path;
 if(aac&&path.endsWith('.mp3'))return path.slice(0,-4)+'-lite.m4a';
 return path.endsWith('.mp4')?path.slice(0,-4)+'-lite.mp4':path;
}
export function preparedUrl(path){const selected=devicePath(path);return urls.get(selected)||selected;}
export function isPrepared(path){return urls.has(devicePath(path));}

// Some WebKit sessions have limited Cache Storage support. Store checked bytes in IndexedDB.
async function openAssetStore(){
 const db=await new Promise((resolve,reject)=>{
  const open=indexedDB.open('echopersona-visitor-assets',1);
  open.onupgradeneeded=()=>open.result.createObjectStore('files');
  open.onsuccess=()=>resolve(open.result);open.onerror=()=>reject(open.error);
 });
 function access(mode,key,value){
  return new Promise((resolve,reject)=>{
   const tx=db.transaction('files',mode),store=tx.objectStore('files');
   const request=mode==='readonly'?store.get(key):store.put(value,key);
   tx.oncomplete=()=>resolve(request.result);tx.onabort=()=>reject(tx.error);
  });
 }
 return {
  async match(key){const file=await access('readonly',key.href);return file&&new Response(file.bytes,{headers:{'content-type':file.type}});},
  async put(key,response){await access('readwrite',key.href,{bytes:await response.arrayBuffer(),type:response.headers.get('content-type')});}
 };
}

export function prepareGuide(onChange){
 const paths=[...new Set([home,...Object.keys(files).filter(p=>!p.includes('-lite.')&&p!=='ewer-first-mobile.webp')].map(devicePath))];
 let cache,entered=false,busy=false,retryQueued=false,frame=0,timer,ready=false,homeImage;
 const total=paths.reduce((n,p)=>n+files[p][0],0);
 for(const path of paths)records.set(path,{bytes:0,failed:false});
 function report(){
  frame=0;
  const rows=[...records.values()];
  onChange({bytes:rows.reduce((n,r)=>n+r.bytes,0),total,failed:rows.some(r=>r.failed),ready});
 }
 function changed(){if(!frame)frame=requestAnimationFrame(report);}
 async function get(path){
  const [size,hash]=files[path],row=records.get(path);
  const key=new URL(path,document.baseURI);key.searchParams.set('asset',hash);
  let saved;
  try{saved=await cache?.match(key);}catch{}
  let blob=saved&&await saved.blob();
  if(blob?.size!==size){
   const ctl=new AbortController();let watchdog;
   const alive=()=>{clearTimeout(watchdog);watchdog=setTimeout(()=>ctl.abort(),15000);};
   try{
    alive();const res=await fetch(key,{signal:ctl.signal,cache:'no-store'});
    if(!res.ok)throw Error('Unavailable');
    const reader=res.body.getReader(),parts=[];row.bytes=0;
    while(true){
     const {value,done}=await reader.read();if(done)break;
     alive();parts.push(value);row.bytes+=value.length;changed();
    }
    blob=new Blob(parts,{type:res.headers.get('content-type')||''});
    if(blob.size!==size)throw Error('Incomplete');
    const digest=await crypto.subtle.digest('SHA-256',await blob.arrayBuffer());
    if(Array.from(new Uint8Array(digest),x=>x.toString(16).padStart(2,'0')).join('')!==hash)throw Error('Version mismatch');
    try{await cache?.put(key,new Response(blob));}catch{}
   }finally{clearTimeout(watchdog);}
  }
  // WebKit can send blob-backed media through its offline network loader.
  // Inline its prepared files so images and native media survive loss of connectivity.
  const type=path.endsWith('.m4a')?'audio/mp4':path.endsWith('.mp3')?'audio/mpeg':path.endsWith('.mp4')?'video/mp4':blob.type;
  if(blob.type!==type)blob=blob.slice(0,blob.size,type);
  const useDataUrl=apple;
  const url=useDataUrl?await new Promise((resolve,reject)=>{
   const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=()=>reject(reader.error);reader.readAsDataURL(blob);
  }):URL.createObjectURL(blob);
  if(path===home){
   try{homeImage=new Image();homeImage.src=url;await homeImage.decode();}catch(e){URL.revokeObjectURL(url);throw e;}
  }
  urls.set(path,url);row.bytes=size;row.failed=false;
  if(entered)window.dispatchEvent(new CustomEvent('guide-file-ready',{detail:path}));
  if(backgrounds.has(path))document.documentElement.style.setProperty('--guide-'+path.split('/').pop().replace('.webp',''),'url("'+url+'")');
  changed();
 }
 async function run(){
  if(busy||ready)return;busy=true;clearTimeout(timer);
  const queue=paths.filter(p=>!urls.has(p));
  for(const p of queue)records.get(p).failed=false;
  changed();
  async function worker(){
   while(queue.length){
    const story=location.hash.match(/exhibit\/(dragon|hongwu)/)?.[1];
    const preferred=entered&&story?queue.findIndex(p=>p.includes(story)||story==='hongwu'&&p.includes('scene-')):-1;
    const path=queue.splice(Math.max(0,preferred),1)[0],row=records.get(path);
    for(let attempt=0;attempt<2;attempt++){
     try{await get(path);break;}catch{row.bytes=0;if(attempt)row.failed=true;changed();}
    }
   }
  }
  await Promise.all(Array.from({length:4},worker));
  busy=false;ready=urls.size===paths.length;report();
  if(retryQueued&&!ready){retryQueued=false;timer=setTimeout(run,0);}
  else if(entered&&!ready)timer=setTimeout(run,12000);
 }
 async function start(){try{cache=apple?await openAssetStore():await caches.open('echopersona-visitor-assets-v1');}catch{try{cache=await openAssetStore();}catch{}}await run();}
 start();window.addEventListener('online',()=>{if(entered)run();});
 return {retry(){if(busy)retryQueued=true;else run();},enter(){entered=true;if(!ready)run();}};
}
