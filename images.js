import {preparedUrl} from './preload.js';
// Share decoded image promises across guide warming and the story renderer.
const images=new Map();
export function loadImage(url,priority='auto'){
 if(!images.has(url))images.set(url,new Promise((resolve,reject)=>{
  const image=new Image();image.decoding='async';image.fetchPriority=priority;
  image.onload=async()=>{try{await image.decode()}catch{}resolve(image)};
  image.onerror=()=>{images.delete(url);reject(new Error('Image unavailable'))};image.src=preparedUrl(url);
 }));
 return images.get(url);
}
export function idle(task){
 if('requestIdleCallback' in window){const id=requestIdleCallback(task,{timeout:800});return()=>cancelIdleCallback(id)}
 const id=setTimeout(task,120);return()=>clearTimeout(id);
}
let generation=0,cancelIdle=()=>{};
export function warmImages(urls){
 const own=++generation;cancelIdle();
 const queue=[...new Set(urls)];
 const next=()=>{if(own!==generation||!queue.length)return;cancelIdle=idle(async()=>{if(own!==generation||document.hidden)return;try{await loadImage(queue.shift(),'low')}catch{}next()})};
 next();
}
