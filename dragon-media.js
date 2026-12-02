import {devicePath,preparedUrl,isPrepared} from './preload.js';
import {previews} from './story-previews.js';
import {SceneVisual} from './visual.js?v=20261027-scene-clock';
import {activeShot,envelope} from './dragon-timeline.js?v=20261027-scene-clock';
export class DragonMedia {
 constructor(host,resolve,onError=()=>{}){
  this.host=host;this.resolve=resolve;this.onError=onError;this.volume=.85;this.reduced=false;this.voice=new Audio();this.voice.preload='auto';this.effects=new Map();this.nodes=new Map();this.images=new Map();this.sceneKey='';this.shotKey='';this.voiceReady=false;this.request=0;this.failed=false;this.assets={};this.failure='';
  this.mobile=matchMedia('(pointer: coarse), (max-width: 760px)').matches;
  this.keepVoiceElement=/Apple/.test(navigator.vendor)||(/Mac/.test(navigator.platform)&&navigator.maxTouchPoints>0);
  this.bindVoice(this.voice);
 }
 bindVoice(audio){
  audio.addEventListener('error',()=>{
   if(this.voice!==audio||!this.scene||!audio.hasAttribute('src')||!audio.error)return;
   if(audio.dataset.original&&audio.dataset.source!==audio.dataset.original){this.voiceReady=false;this.loadAudio(audio,audio.dataset.original);return;}
   this.fail(audio.error);
  });
  audio.addEventListener('loadedmetadata',()=>{if(this.voice===audio&&this.scene)this.alignVoice();});
 }
 alignVoice(){
  if(!this.voice.readyState)return;
  const target=Math.min(this.voiceStart()+this.targetTime,this.voice.duration);
  if(Math.abs(target-this.voice.currentTime)>.035)this.voice.currentTime=target;
  this.voiceReady=true;
 }
 mobileSource(src){
  return this.playback?devicePath(src):src;
 }
 warmNext(scene){
  if(!scene||!this.mobile||!this.playback||this.warm?.scene===scene)return;
  this.clearWarm();
  const audio=new Audio(),original=this.voiceSpec(scene).src;
  audio.preload='metadata';audio.dataset.original=original;
  this.bindVoice(audio);this.warm={scene,audio};this.loadAudio(audio,this.mobileSource(original));
 }
 clearWarm(){if(this.warm){this.releaseAudio(this.warm.audio);this.warm=null;}}
 source(id){return this.resolve(this.assets[id]?.src||'');}
 voiceSpec(scene=this.scene){const track=this.playback?.scenes?.[scene?.id];return track?{...track,in:0,out:track.duration,pan:0,fadeIn:0,fadeOut:0}:{...scene.voice,src:this.source(scene.voice.asset)};}
 voiceStart(scene=this.scene){return this.voiceSpec(scene).in;}
 voiceLength(scene=this.scene){const v=this.voiceSpec(scene);return v.out-v.in;}
 videoSource(asset){return this.playback?.videos?.[asset.src]?.src||(this.playback?asset.src:this.resolve(asset.src));}
 loadAudio(audio,src){
  audio.dataset.source=src;
  audio.src=this.playback?preparedUrl(src):src;
  audio.load();
 }
 releaseAudio(audio){audio.pause();audio.removeAttribute('src');audio.load();}
 setProject(p){this.cancelVisual();this.stop();this.clearEffects();this.assets=p.assets;this.scene=null;this.sceneKey='';this.shotKey='';this.failed=false;this.failure='';}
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
  if(!this.images.has(src)){const image=new Image();image.alt='';image.decoding='async';image.loading='eager';image.src=src;image.addEventListener('error',()=>{this.images.delete(src);});this.images.set(src,image);if(this.images.size>5)this.images.delete(this.images.keys().next().value);image.decode().catch(()=>{});}
  return this.images.get(src);
 }
 setScene(scene,time=0){if(this.scene===scene)return;this.stop();this.clearEffects();this.scene=scene;this.visualRevision=(this.visualRevision||0)+1;this.sceneKey=scene.id;this.targetTime=time;this.failed=false;this.failure='';this.voiceReady=false;const original=this.voiceSpec(scene).src;
  if(!this.keepVoiceElement&&this.warm?.scene===scene&&!this.warm.audio.error){
   const old=this.voice;this.voice=this.warm.audio;this.warm=null;
   this.releaseAudio(old);const node=this.nodes.get(old);if(node){node.source.disconnect();node.gain.disconnect();node.panner.disconnect();this.nodes.delete(old);}
   this.voice.preload='auto';this.alignVoice();
  }else{this.clearWarm();this.voice.dataset.original=original;this.loadAudio(this.voice,this.mobileSource(original));}
  this.shotKey='';}
 activateSound(){
  if(!this.scene||!this.keepVoiceElement)return;
  this.mix(this.voice,0,0);
  this.playVoice(true);
 }
 async playVoice(gesture=false){if(this.playPending||!this.voice.paused||(!gesture&&!this.voiceReady)||this.failed)return;const request=this.request,token={request};this.playPending=token;try{await this.voice.play();}catch(e){if(request===this.request&&e.name!=='AbortError')this.fail(e);}finally{if(this.playPending===token)this.playPending=null;}}
 seek(time){this.targetTime=time;if(this.voiceReady)this.alignVoice();this.effects.forEach(a=>a.pause());this.videoNeedsSeek=true;}
 mix(audio,pan=0,level=1){
  const Context=window.AudioContext||window.webkitAudioContext;if(!Context){audio.volume=Math.max(0,Math.min(1,level));return;}
  try{this.context??=new Context();if(this.context.state==='suspended')this.context.resume().catch(e=>{if(audio===this.voice&&this.scene)this.fail(e);});
   if(!this.nodes.has(audio)){const panner=this.context.createStereoPanner?this.context.createStereoPanner():this.context.createGain(),source=this.context.createMediaElementSource(audio),gain=this.context.createGain();source.connect(gain);gain.connect(panner);panner.connect(this.context.destination);this.nodes.set(audio,{source,gain,panner});}const {panner,gain}=this.nodes.get(audio);if(panner.pan)panner.pan.value=pan;audio.volume=1;gain.gain.value=Math.max(0,level);
  }catch(e){if(audio===this.voice)this.fail(e);else this.onError('sound','音效连接暂时无法建立。');}
 }
 update(scene,time,playing,reading=false){
  this.setScene(scene,time);this.targetTime=time;const voiceSpec=this.voiceSpec(scene),len=voiceSpec.out-voiceSpec.in;
  const voiceLevel=this.volume*voiceSpec.gain*envelope(time,len,voiceSpec.fadeIn,voiceSpec.fadeOut);
  const shot=activeShot(scene,time);
  if(shot){
   const key=scene.id+':'+scene.shots.indexOf(shot)+':'+this.reduced;
   if(key!==this.shotKey){this.shotKey=key;this.showShot(shot,playing);
    const next=scene.shots[scene.shots.indexOf(shot)+1];if(next&&this.playback)this.preload(next.asset);
   }
  }
  const video=this.video;
  // On a slow connection keep narration on the displayed frame until video can resume.
  let waiting=false;
  if(video&&shot){
   const span=Math.max(.1,Math.min(shot.out,video.duration||shot.out)-shot.in);
   const relative=Math.max(0,time-shot.start);
   const rate=shot.loop?1:Math.min(1,span/Math.max(.1,shot.end-shot.start));
   const desired=shot.in+(shot.loop?relative%span:Math.min(relative*rate,span-.04));
   let drift=Math.abs(video.currentTime-desired);
   if(shot.loop)drift=Math.min(drift,Math.abs(span-drift));
   if(video.readyState>=1&&!video.seeking){
    const buffered=Array.from({length:video.buffered.length},(_,i)=>i).some(i=>video.buffered.start(i)<=desired&&desired+.15<video.buffered.end(i));
    if((this.videoNeedsSeek&&drift>.08)||(buffered&&drift>.85&&performance.now()-this.lastVideoSeek>1500)){
     video.currentTime=desired;this.lastVideoSeek=performance.now();
    }
    this.videoNeedsSeek=false;
    if(video.playbackRate!==rate)video.playbackRate=rate;
   }
   waiting=!video.ended&&(video.seeking||video.readyState<3);
   if(playing&&!this.reduced&&(waiting||reading||time>=len-.04||(this.voiceReady&&this.voice.readyState>=3&&!this.voice.seeking)))this.playVideo(video);
   else if(!video.paused)video.pause();
  }
  this.waitingForVideo=waiting;
  if(playing&&!reading&&!waiting&&time<len&&!this.failed){this.mix(this.voice,voiceSpec.pan,voiceLevel);this.playVoice();}else if(!this.voice.paused)this.voice.pause();
  const secondaryPlaying=playing&&!waiting&&(reading||time>=len-.04||(!this.voice.paused&&this.voice.readyState>=3&&!this.voice.seeking));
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
 playVideo(video){if(!video.paused||video.playPending||video.ended&&!video.loop)return;const promise=video.play();video.playPending=promise;promise.catch(e=>{if(this.video===video&&e.name!=='AbortError')this.fallbackVideo?.();}).finally(()=>{if(video.playPending===promise)video.playPending=null;});}
 releaseVideo(){this.video?.pause();if(this.video){this.video.removeAttribute('src');this.video.load();}this.video=null;}
 cancelVisual(){this.storyVisual?.cancelTransition();this.allowSceneTransition=false;}
 tickVisual(delta,paused){this.storyVisual?.tick(delta,paused);}
 showShot(shot,playing){
  const asset=this.assets[shot.asset];if(!asset)return;
  if(this.useStoryVisual&&!this.mobile&&asset.type==='image'){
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
  const path=asset.poster||asset.src,preview=this.playback&&isPrepared(path)?null:previews[path],key=this.shotKey;
  if(asset.type==='video'&&!this.reduced){
   element=document.createElement('video');element.defaultMuted=true;element.muted=true;element.playsInline=true;element.preload='auto';
   element.loop=!!shot.loop&&shot.in===0&&Math.abs(shot.out-asset.duration)<.1;
   element.poster=preview||this.resolve(path);this.video=element;this.videoNeedsSeek=true;this.lastVideoSeek=-Infinity;
   const original=this.videoSource(asset);let source=this.mobileSource(original);
   this.fallbackVideo=()=>{
    if(this.video!==element||!element.hasAttribute('src'))return;
    const image=document.createElement('img');image.src=element.poster;image.style.cssText=element.style.cssText;image.className=element.className;image.alt='';
    element.replaceWith(image);this.releaseVideo();this.waitingForVideo=false;this.onError('visual');
   };
   element.addEventListener('error',()=>{
    if(this.video!==element||!element.hasAttribute('src')||!element.error)return;
    if(source!==original){source=original;this.videoNeedsSeek=true;element.src=original;}else this.fallbackVideo();
   });
   element.src=this.playback?preparedUrl(source):source;
  }else{
   const full=this.preload(shot.asset);
   if(full.complete&&full.naturalWidth||!preview)element=full;
   else{
    element=new Image();element.alt='';element.src=preview;
    full.decode().then(()=>{if(element.isConnected&&this.host.contains(element))element.src=full.src;})
     .catch(()=>{if(element.isConnected&&this.shotKey===key)this.onError('visual');});
   }
  }
  element.getAnimations().forEach(a=>a.cancel());element.className='dragon-frame';element.style.objectPosition=shot.position||'50% 50%';element.style.objectFit=shot.fit||'cover';this.host.append(element);
  if(old!==element){if(old&&playing&&!this.mobile&&!this.reduced&&shot.transition>0){const removeOld=()=>{if(old!==this.host.lastElementChild)old.remove();};element.animate([{opacity:0},{opacity:1}],{duration:shot.transition*1000,fill:'both'}).finished.then(removeOld,removeOld);}else old?.remove();}
  // Remove obsolete layers when scrubbing quickly.
  [...this.host.querySelectorAll('.dragon-frame')].slice(0,-2).forEach(e=>e.remove());
 }
 stop(){this.request++;this.playPending=null;this.voice.pause();this.video?.pause();this.effects.forEach(a=>a.pause());}
 clearEffects(){this.effects.forEach(a=>{this.releaseAudio(a);const node=this.nodes.get(a);node?.source.disconnect();node?.gain.disconnect();node?.panner.disconnect();this.nodes.delete(a);});this.effects.clear();}
 // A media element can only be connected to one MediaElementSourceNode in its lifetime.
 // Leaving a route resets media, while preserving the voice element's audio graph.
 reset(){this.clearWarm();this.waitingForVideo=false;this.cancelVisual();this.lastVisualScene=null;this.stop();this.scene=null;this.voiceReady=false;this.releaseAudio(this.voice);this.clearEffects();this.releaseVideo();this.sceneKey='';this.shotKey='';this.host.getAnimations({subtree:true}).forEach(a=>a.cancel());this.host.replaceChildren();this.video=null;}
 destroy(){this.reset();this.nodes.forEach(n=>{n.source.disconnect();n.gain.disconnect();n.panner.disconnect();});this.nodes.clear();this.context?.close();this.context=null;}
}
