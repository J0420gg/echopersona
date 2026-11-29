import {acquireMedia} from './audio-assets.js?v=20261027-scene-clock';
import {SceneVisual} from './visual.js?v=20261027-scene-clock';
import {activeShot,envelope} from './dragon-timeline.js?v=20261027-scene-clock';
export class DragonMedia {
 constructor(host,resolve,onError=()=>{}){
  this.host=host;this.resolve=resolve;this.onError=onError;this.volume=.85;this.reduced=false;this.voice=new Audio();this.voice.preload='auto';this.effects=new Map();this.warmups=new Map();this.nodes=new Map();this.images=new Map();this.sceneKey='';this.shotKey='';this.voiceReady=false;this.request=0;this.failed=false;this.assets={};this.failure='';
  this.voice.addEventListener('error',()=>{if(!this.scene||!this.voice.getAttribute('src'))return;this.fail(this.voice.error);});
  this.voice.addEventListener('loadedmetadata',()=>{if(this.scene){this.voice.currentTime=Math.min(this.voiceStart()+this.targetTime,this.voice.duration);this.voiceReady=true;}});
 }
 source(id){return this.resolve(this.assets[id]?.src||'');}
 voiceSpec(scene=this.scene){const track=this.playback?.scenes?.[scene?.id];return track?{...track,in:0,out:track.duration,pan:0,fadeIn:0,fadeOut:0}:{...scene.voice,src:this.source(scene.voice.asset)};}
 voiceStart(scene=this.scene){return this.voiceSpec(scene).in;}
 voiceLength(scene=this.scene){const v=this.voiceSpec(scene);return v.out-v.in;}
 warm(src){
  if(!src||this.warmups.has(src))return;const handle=acquireMedia(src);this.warmups.set(src,handle);
  handle.ready.catch(()=>{if(this.warmups.get(src)===handle){this.warmups.delete(src);handle.release();}});
  while(this.warmups.size>4){const [key,old]=this.warmups.entries().next().value;old.release();this.warmups.delete(key);}
 }
 videoSource(asset){return this.playback?.videos?.[asset.src]?.src||this.resolve(asset.src);}
 prefetchScene(scene){
  if(!this.playback)return;this.warm(this.playback.scenes?.[scene?.id]?.src);
  const asset=this.assets[scene?.shots[0]?.asset];if(asset?.type==='video')this.warm(this.videoSource(asset));
 }
 prefetchVisual(scene,time){if(!this.playback)return;const next=scene.shots.find(s=>s.start>time&&s.start<time+20&&this.assets[s.asset]?.type==='video');if(next)this.warm(this.videoSource(this.assets[next.asset]));}

 loadAudio(audio,src){
  this.releaseAudio(audio);const handle=acquireMedia(src);audio.assetHandle=handle;audio.dataset.source=src;
  handle.ready.then(url=>{if(audio.assetHandle!==handle)return;audio.src=url;audio.load();}).catch(error=>{if(audio.assetHandle!==handle)return;if(audio===this.voice)this.fail(error);else this.onError('sound');});
 }
 releaseAudio(audio){audio.assetHandle?.release();audio.assetHandle=null;audio.pause();audio.removeAttribute('src');audio.load();}
 setProject(p){this.cancelVisual();this.stop();this.clearEffects();this.assets=p.assets;this.scene=null;this.sceneKey='';this.shotKey='';this.failed=false;this.failure='';if(p.intro)this.preload(p.intro.asset);}
 fail(error){
  const reasons={2:'配音文件无法读取，请检查素材路径或重试。',3:'配音文件解码失败，请使用 MP3 或浏览器支持的音频格式。',4:'配音素材缺失或格式不支持，请检查或替换该文件。'};
  this.failed=true;this.failure=reasons[error?.code]||(error?.name==='NotAllowedError'?'浏览器尚未允许声音播放，请点击预览画面的“继续”，或重试。':'配音暂时无法播放，请重试。');this.onError('voice',this.failure);
  if(![2,4].includes(error?.code)||!['localhost','127.0.0.1'].includes(location.hostname))return;
  const request=this.request,scene=this.scene,source=this.voice.src,controller=new AbortController(),timer=setTimeout(()=>controller.abort(),2500);
  fetch('/__health',{cache:'no-store',signal:controller.signal}).catch(()=>{
   if(this.request!==request||this.scene!==scene||this.voice.src!==source||!this.failed)return;
   this.failure='本地网页服务未连接，配音暂时无法读取。请双击项目文件夹中的“启动网页与编辑台.command”，然后点击重试预览。';this.onError('voice',this.failure);
  }).finally(()=>clearTimeout(timer));
 }

 preload(id){
  const asset=this.assets[id];if(!asset)return null;const src=this.resolve(asset.type==='video'?asset.poster:asset.src);
  if(!this.images.has(src)){const image=new Image();image.alt='';image.decoding='async';image.loading='eager';image.src=src;image.addEventListener('error',()=>{this.images.delete(src);this.onError('visual','画面素材无法读取，请检查或替换文件后重试。');});this.images.set(src,image);image.decode().catch(()=>{});}
  return this.images.get(src);
 }
 setScene(scene,time=0){if(this.scene===scene)return;this.stop();this.clearEffects();this.scene=scene;this.visualRevision=(this.visualRevision||0)+1;this.sceneKey=scene.id;this.targetTime=time;this.failed=false;this.failure='';this.voiceReady=false;this.loadAudio(this.voice,this.voiceSpec(scene).src);this.shotKey='';}
 async playVoice(){if(this.playPending||!this.voice.paused||!this.voiceReady||this.failed)return;const request=this.request,token={request};this.playPending=token;try{await this.voice.play();}catch(e){if(request===this.request&&e.name!=='AbortError')this.fail(e);}finally{if(this.playPending===token)this.playPending=null;}}
 seek(time){this.targetTime=time;if(this.voiceReady)this.voice.currentTime=Math.min(this.voiceStart()+time,this.voice.duration);this.effects.forEach(a=>a.pause());this.shotKey='';}
 mix(audio,pan=0,level=1){
  const Context=window.AudioContext||window.webkitAudioContext;if(!Context){audio.volume=Math.max(0,Math.min(1,level));return;}
  try{this.context??=new Context();if(this.context.state==='suspended')this.context.resume().catch(e=>{if(audio===this.voice&&this.scene)this.fail(e);});
   if(!this.nodes.has(audio)){const panner=this.context.createStereoPanner?this.context.createStereoPanner():this.context.createGain(),source=this.context.createMediaElementSource(audio),gain=this.context.createGain();source.connect(gain);gain.connect(panner);panner.connect(this.context.destination);this.nodes.set(audio,{source,gain,panner});}const {panner,gain}=this.nodes.get(audio);if(panner.pan)panner.pan.value=pan;audio.volume=1;gain.gain.value=Math.max(0,level);
  }catch(e){if(audio===this.voice)this.fail(e);else this.onError('sound','音效连接暂时无法建立。');}
 }
 update(scene,time,playing,reading=false){
  this.setScene(scene,time);this.targetTime=time;const voiceSpec=this.voiceSpec(scene),len=voiceSpec.out-voiceSpec.in;
  const voiceLevel=this.volume*voiceSpec.gain*envelope(time,len,voiceSpec.fadeIn,voiceSpec.fadeOut);
  if(playing&&!reading&&time<len&&!this.failed){this.mix(this.voice,voiceSpec.pan,voiceLevel);this.playVoice();}else this.voice.pause();
  const secondaryPlaying=playing&&(reading||time>=len-.04||(!this.voice.paused&&this.voice.readyState>=3));
  const shot=activeShot(scene,time);if(shot){
   const key=scene.id+':'+scene.shots.indexOf(shot)+':'+this.reduced;
   if(key!==this.shotKey){this.shotKey=key;this.showShot(shot,playing);}
   if(this.video){const span=Math.max(.1,Math.min(shot.out,this.video.duration||shot.out)-shot.in);const relative=Math.max(0,time-shot.start);const desired=shot.in+(shot.loop?relative%span:Math.min(relative,span-.04));let drift=Math.abs(this.video.currentTime-desired);if(shot.loop)drift=Math.min(drift,Math.abs(span-drift));
    if(this.video.readyState>=2&&!this.video.seeking&&drift>.4)this.video.currentTime=Math.max(0,desired);
    if(secondaryPlaying&&!this.reduced&&(shot.loop||relative<span)){this.playVideo(this.video);}else this.video.pause();}
  }
  this.host.getAnimations({subtree:true}).forEach(animation=>{if(animation.playState!=='finished'){if(secondaryPlaying)animation.play();else animation.pause();}});
  const live=new Set();
  if(!this.playback&&secondaryPlaying&&!reading)for(const [i,sound] of scene.sounds.entries())if(time>=sound.start&&time<sound.end){
   const sourceIn=sound.in||0,sourceOut=sound.out??this.assets[sound.asset]?.duration;const span=sourceOut-sourceIn,elapsed=time-sound.start;if(Number.isFinite(span)&&!sound.loop&&elapsed>=span)continue;
   const key=`${scene.id}:${i}`;live.add(key);let audio=this.effects.get(key);
   if(!audio){audio=new Audio();this.loadAudio(audio,this.source(sound.asset));audio.loop=!!sound.loop&&sourceIn===0&&(!sound.out||sound.out>=this.assets[sound.asset]?.duration);audio.preload='auto';audio.addEventListener('error',()=>this.onError('sound'));this.effects.set(key,audio);}
   this.mix(audio,sound.pan,this.volume*sound.gain*envelope(time-sound.start,sound.end-sound.start,sound.fadeIn,sound.fadeOut));
   // Let an in-flight seek finish before correcting drift again.
   if(audio.readyState>=1){const duration=audio.duration||1,end=Math.min(sound.out??duration,duration),length=Math.max(.01,end-sourceIn);const desired=sourceIn+(sound.loop?elapsed%length:Math.min(elapsed,length-.01));if(!audio.seeking&&Math.abs(audio.currentTime-desired)>.35)audio.currentTime=desired;}
   if(audio.readyState>=1&&!audio.seeking&&audio.paused&&(!audio.ended||sound.loop))audio.play().catch(()=>{});
  }
  this.effects.forEach((a,key)=>{if(!live.has(key))a.pause();});
 }
 playVideo(video){if(!video.paused||video.seeking||video.readyState<2||video.playPending)return;const promise=video.play();video.playPending=promise;promise.catch(()=>{}).finally(()=>{if(video.playPending===promise)video.playPending=null;});}
 releaseVideo(){this.video?.pause();this.videoLease?.release();this.videoLease=null;this.video=null;}
 cancelVisual(){this.storyVisual?.cancelTransition();this.allowSceneTransition=false;}
 tickVisual(delta,paused){this.storyVisual?.tick(delta,paused);}
 showShot(shot,playing){
  const asset=this.assets[shot.asset];if(!asset)return;
  if(this.useStoryVisual&&asset.type==='image'){
   this.releaseVideo();
   this.storyImage??=Object.assign(document.createElement('img'),{alt:'',className:'dragon-frame'});
   this.storyVisual??=new SceneVisual(this.host,this.storyImage,()=>this.onError('visual','画面素材无法读取，请重试。'));
   const hadImage=!!this.host.querySelector('.dragon-frame');
   this.host.querySelectorAll('.dragon-frame').forEach(e=>{if(e!==this.storyImage)e.remove();});
   if(!this.storyImage.isConnected)this.host.append(this.storyImage);
   if(!this.storyVisual.canvas.isConnected)this.host.append(this.storyVisual.canvas);
   const animate=playing&&hadImage&&(this.allowSceneTransition||this.lastVisualScene===this.scene?.id)&&shot.transition>0;
   this.storyVisual.setScene(this.source(shot.asset),animate,this.shotKey+':'+this.visualRevision,{position:shot.position,fit:shot.fit,transition:shot.transition});
   this.lastVisualScene=this.scene?.id;this.allowSceneTransition=false;return;
  }
  this.cancelVisual();const old=this.host.querySelector('.dragon-frame');this.releaseVideo();
  let element;
  if(asset.type==='video'&&!this.reduced){element=document.createElement('video');element.muted=true;element.playsInline=true;element.preload='auto';element.loop=!!shot.loop&&shot.in===0&&Math.abs(shot.out-asset.duration)<.1;element.poster=this.resolve(asset.poster||'');this.video=element;const lease=acquireMedia(this.videoSource(asset));this.videoLease=lease;lease.ready.then(src=>{if(this.videoLease===lease){element.src=src;element.load();if(element.dataset.endingLoop)element.play().catch(()=>{});}}).catch(()=>{if(this.videoLease===lease)element.dispatchEvent(new Event('error'));});
   element.addEventListener('error',()=>{this.onError('visual');if(asset.poster){const image=document.createElement('img');image.src=this.resolve(asset.poster);image.className=element.className;image.alt='';element.replaceWith(image);this.video=null;}});
  }else{element=this.preload(shot.asset);}
  element.getAnimations().forEach(a=>a.cancel());element.className='dragon-frame';element.style.objectPosition=shot.position||'50% 50%';element.style.objectFit=shot.fit||'cover';this.host.append(element);
  if(old!==element){if(old&&playing&&!this.reduced&&shot.transition>0){const removeOld=()=>{if(old!==this.host.lastElementChild)old.remove();};element.animate([{opacity:0},{opacity:1}],{duration:shot.transition*1000,fill:'both'}).finished.then(removeOld,removeOld);}else old?.remove();}
  // Remove obsolete layers when scrubbing quickly.
  [...this.host.querySelectorAll('.dragon-frame')].slice(0,-2).forEach(e=>e.remove());
 }
 stop(){this.request++;this.playPending=null;this.voice.pause();this.video?.pause();this.effects.forEach(a=>a.pause());}
 clearEffects(){this.effects.forEach(a=>{this.releaseAudio(a);const node=this.nodes.get(a);node?.source.disconnect();node?.gain.disconnect();node?.panner.disconnect();this.nodes.delete(a);});this.effects.clear();}
 // A media element can only be connected to one MediaElementSourceNode in its lifetime.
 // Leaving a route resets media, while preserving the voice element's audio graph.
 reset(){this.cancelVisual();this.lastVisualScene=null;this.stop();this.scene=null;this.voiceReady=false;this.releaseAudio(this.voice);this.clearEffects();this.warmups.forEach(h=>h.release());this.warmups.clear();this.releaseVideo();this.sceneKey='';this.shotKey='';this.host.getAnimations({subtree:true}).forEach(a=>a.cancel());this.host.replaceChildren();this.video=null;}
 destroy(){this.reset();this.nodes.forEach(n=>{n.source.disconnect();n.gain.disconnect();n.panner.disconnect();});this.nodes.clear();this.context?.close();this.context=null;}
}
