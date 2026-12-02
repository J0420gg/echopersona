import {copy as hongwuCopy} from './story.js?v=20261027-scene-clock';
import {DragonTimeline,activeShot,activeCue,normalizeProject} from './dragon-timeline.js?v=20261027-scene-clock';
import {DragonMedia} from './dragon-media.js?v=visitor-fast-1';
const $=id=>document.getElementById(id);
const dragonWords={zh:{title:'明代龙纹琉璃屋脊构件组',note:'全四幕 一枚回忆碎片',start:'听她讲述',pause:'暂停',resume:'继续',skip:'跳过本幕',replay:'重新聆听',end:'故事结束',volume:'音量',memory:'掉落回忆碎片 · 她想起南京的琉璃',next:'继续主线故事',choose:'她停了一会儿。你可以跟随这枚回忆，也可以继续听下去。',boundary:'在这里停留片刻，再继续她的故事。',stay:'陪她再看一会儿',facts:'查看文物史实',home:'结束这一段故事',close:'关闭',art:'历史场景艺术复原',audioError:'配音暂时无法播放。可以重试，或继续阅读字幕。',visualError:'画面暂时无法载入，讲述与字幕仍可继续。',retry:'重试',read:'仅字幕阅读',reading:'字幕阅读模式',loading:'正在准备声音…'},en:{title:'Ming Glazed Roof-Ridge Tiles with Dragons',note:'Four scenes · One memory fragment',start:'Listen to her story',pause:'Pause',resume:'Resume',skip:'Skip scene',replay:'Listen again',end:'End of this story',volume:'Volume',memory:'A fallen memory · Nanjing',next:'Continue the story',choose:'She pauses. Follow this memory, or stay with the main story.',boundary:'Stay a moment, then continue her story.',stay:'Stay with her a little longer',facts:'Explore the object’s history',home:'End this story',close:'Close',art:'Artistic reconstruction of a historical scene',audioError:'Narration could not play. Retry, or continue with captions.',visualError:'The image could not load. Narration and captions can continue.',retry:'Retry',read:'Read without narration',reading:'Caption reading mode',loading:'Preparing audio…'}};
export function createDragonStory(project,{getLanguage,onRender,onNavigate,getPages,preview=false,playback=null,resolve=src=>src}){
 const isHongwu=project.id==='hongwu';
 const words=isHongwu?Object.fromEntries(['zh','en'].map(lang=>[lang,{...dragonWords[lang],...hongwuCopy[lang],start:lang==='zh'?'听她讲述':'Listen to her story',replay:lang==='zh'?'重新聆听':'Listen again',note:lang==='zh'?'全六幕':'Six scenes'}])):dragonWords;
 const player=new DragonTimeline(project,getLanguage());let active=false,lastLabels='',lastUI='',lastScene=-1,staying=false,stayTimer=null,stayReply=false;
 const stage=document.createElement('div');stage.className='dragon-stage';stage.hidden=true;document.querySelector('.visual').prepend(stage);
 const volume=document.createElement('details');volume.className='dragon-volume';volume.hidden=true;volume.innerHTML='<summary aria-label="音量 / Volume"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M11 5 6 9H3v6h3l5 4V5ZM15 8q4 4 0 8M18 5q7 7 0 14"/></svg></summary><label><span></span><input type="range" min="0" max="1" step=".05" value=".85"></label>';$('player').querySelector('.controls').append(volume);
 const choice=document.createElement('section');choice.className='dragon-choice';choice.hidden=true;$('app').append(choice);
 const note=document.createElement('p');note.className='dragon-note';note.hidden=true;$('app').append(note);
 const error=document.createElement('div');error.className='dragon-error';error.hidden=true;error.setAttribute('role','status');$('app').append(error);
 const ending=document.createElement('div');ending.className='dragon-end-actions';$('ending').insertBefore(ending,$('recommendation'));
 const facts=document.createElement('dialog');facts.className='story-drawer dragon-facts';
 facts.addEventListener('close',()=>facts.remove());
 const media=new DragonMedia(stage,resolve,(type,detail)=>{if(!active)return;if(type==='sound')return;error.dataset.type=type;error.dataset.detail=detail||'';error.hidden=false;if(preview)player.pause();renderError();onRender();});media.playback=preview?null:playback;media.useStoryVisual=isHongwu;media.setProject(project);
 media.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 window.addEventListener('guide-file-ready',event=>{
  if(!active||preview||player.screen!=='story'||error.hidden)return;
  const scene=player.current,asset=media.assets[activeShot(scene,player.time)?.asset];
  if(error.dataset.type==='voice'&&event.detail===media.mobileSource(media.voiceSpec(scene).src)){
   error.hidden=true;media.scene=null;media.setScene(scene,player.time);media.seek(player.time);onRender();
  }else if(error.dataset.type==='visual'&&asset&&[asset.src,asset.poster].some(src=>src&&media.mobileSource(src)===event.detail)){
   error.hidden=true;media.shotKey='';onRender();
  }
 });
 function renderError(){const t=words[player.lang];error.replaceChildren();const p=document.createElement('span');p.textContent=preview&&error.dataset.detail?error.dataset.detail:(error.dataset.type==='voice'?t.audioError:t.visualError);error.append(p);for(const [action,label] of [['retry',t.retry],...(!preview&&error.dataset.type==='voice'?[['read',t.read]]:[])]){const b=document.createElement('button');b.dataset.action=action;b.textContent=label;error.append(b);}}
 function jump(index){media.allowSceneTransition=!preview&&active&&player.screen==='story';player.jump(index);lastScene=-1;error.hidden=true;staying=false;onRender();}
 volume.addEventListener('input',e=>{media.volume=Number(e.target.value);});
 choice.addEventListener('click',e=>{const a=e.target.closest('[data-action]')?.dataset.action;if(a==='memory')jump(1);if(a==='next'){player.skip();lastScene=-1;onRender();}});
 function retry(){player.reading=false;error.hidden=true;media.scene=null;media.setScene(player.current,player.time);media.seek(player.time);media.shotKey='';player.paused=false;onRender();media.activateSound();}
 function toggle(){if(preview&&player.time>=player.current.duration)seek(0);player.toggle();onRender();}
 error.addEventListener('click',e=>{const a=e.target.dataset.action;if(a==='read'){player.reading=true;player.paused=false;error.hidden=true;lastUI='';onRender();}if(a==='retry')retry();});
 ending.addEventListener('click',e=>{if(e.target.dataset.action==='stay'){staying=true;stayReply=false;clearTimeout(stayTimer);stayTimer=setTimeout(()=>{if(active&&staying){stayReply=true;onRender();}},2000);player.time=0;media.scene=null;media.setScene(player.current,0);onRender();}if(e.target.dataset.action==='facts')openFacts();});
 $('progress').addEventListener('click',e=>{if(!active||player.screen!=='story')return;const r=$('progress').getBoundingClientRect();seek((e.clientX-r.left)/r.width*player.current.duration);});
 $('progress').addEventListener('keydown',e=>{if(!active)return;const times={ArrowRight:player.time+5,ArrowLeft:player.time-5,Home:0,End:player.current.duration};if(e.key in times){e.preventDefault();seek(times[e.key]);}});
 function seek(t){media.cancelVisual();player.seek(t);media.seek(player.time);onRender();}
 function openFacts(){player.pause();onRender();facts.replaceChildren();const t=words[player.lang];const h=document.createElement('h2');h.textContent=t.facts;facts.append(h);const close=document.createElement('button');close.className='drawer-close';close.textContent=t.close;close.onclick=()=>facts.close();facts.append(close);
  for(const section of player.project.facts){const h3=document.createElement('h3');h3.textContent=section.title[player.lang];const p=document.createElement('p');p.textContent=section.text[player.lang];facts.append(h3,p);if(section.url){const a=document.createElement('a');a.href=section.url;a.target='_blank';a.rel='noopener noreferrer';a.textContent=section.source;facts.append(a);}}
  if(!facts.isConnected)document.body.append(facts);facts.showModal();close.focus();}
 function render(){if(!active)return;const t=words[player.lang];const screen=player.screen;const inStory=screen==='story';
  stage.hidden=false;$('app').dataset.story=player.project.id;$('app').dataset.screen=screen;$('app').dataset.staying=String(staying);$('app').dataset.scene=String(player.scene+1);$('app').dataset.cue=String(player.cue);$('app').dataset.paused=String(player.paused);$('app').dataset.time=player.time.toFixed(2);$('app').dataset.loading=String(inStory&&!player.reading&&(!media.voiceReady||media.voice.readyState<3));
  const labels=[screen,player.scene,player.lang,player.paused,player.boundary,staying,stayReply].join('|');
  if(labels!==lastLabels){lastLabels=labels;
  $('intro').hidden=screen!=='intro';$('player').hidden=!inStory;$('ending').hidden=screen!=='ending';volume.hidden=!inStory;choice.hidden=isHongwu||preview||!inStory||!player.boundary;
  ending.hidden=isHongwu||screen!=='ending';$('intro-era').textContent=isHongwu?hongwuCopy[player.lang].era:player.lang==='zh'?'明代 · 山西｜33号展厅':'MING · SHANXI | ROOM 33';$('intro-title').textContent=t.title;$('intro-note').textContent=t.note;$('start-label').textContent=t.start;$('scene-label').textContent=inStory?(isHongwu?t.name+' · ':'')+player.current.title[player.lang]:t.title;
  $('pause-label').textContent=player.paused?t.resume:t.pause;$('pause-icon').innerHTML=player.paused?'<path d="m6 3 10 7-10 7Z"/>':'<path d="M6.5 4v12M13.5 4v12"/>';$('skip-label').textContent=t.skip;$('end-title').textContent=staying?(stayReply?(player.lang==='zh'?'……好。':'…All right.'):(player.lang==='zh'?'再看一会儿。':'A little longer.')):t.end;$('end-eyebrow').textContent=t.title;$('replay').textContent=t.replay;$('home').textContent=t.home;
  document.title=t.title+' · '+'EchoPersona';document.documentElement.lang=player.lang==='zh'?'zh-CN':'en';
  }
  const cueIndex=activeCue(player.current,player.time),cue=player.current.cues[cueIndex];
  const sound=player.current.soundCaptions.find(s=>s.caption&&player.time>=s.start&&player.time<s.end);
  const text=player.text+(sound?' ['+sound.caption[player.lang]+']':'');
  const pages=text?getPages(text):[''];const start=cue?.start??sound?.start??0,end=cue?.end??sound?.end??1;
  const page=Math.min(pages.length-1,Math.floor(Math.max(0,player.time-start)/Math.max(.01,end-start)*pages.length));
  if($('caption').textContent!==pages[page])$('caption').textContent=pages[page];
  $('progress-fill').style.transform=`scaleX(${player.progress})`;$('progress').setAttribute('aria-valuenow',String(Math.round(player.progress*100)));
  $('progress').setAttribute('role','slider');$('progress').tabIndex=0;
  $('progress').setAttribute('aria-label',player.lang==='zh'?'本段播放进度，轻触跳转':'Chapter progress, click to seek');
  const scene=player.current;
  const stamp=isHongwu?'':(scene.id==='s3'&&player.time<7)?(player.lang==='zh'?'1435 年｜中国明朝 · 南京':'1435 | NANJING, MING CHINA'):(scene.id==='memory'&&player.time<8)?(player.lang==='zh'?'南京｜2023 年穿越前的记忆':'NANJING | BEFORE 2023'):(scene.id==='s5'&&player.time<1)?'2026 · '+(player.lang==='zh'?'此刻':'NOW'):'';
  const shot=activeShot(scene,player.time);const art=shot?.art?t.art:'';note.textContent=inStory?((media.waitingForVideo&&inStory&&!player.paused?(player.lang==='zh'?'正在缓冲画面…':'Buffering video…'):!player.reading&&(!media.voiceReady||media.voice.seeking||media.voice.readyState<3)?t.loading:'')||stamp||art||(player.reading?t.reading:'')):'';note.hidden=!note.textContent;
  const key=[screen,player.scene,player.lang,player.boundary,staying].join(':');
  if(lastUI!==key){lastUI=key;
   volume.querySelector('span').textContent=t.volume;volume.querySelector('input').setAttribute('aria-label',t.volume);volume.querySelector('summary').setAttribute('aria-label',t.volume);
   choice.innerHTML=`<p>${scene.id==='s1'?t.choose:t.boundary}</p>${scene.id==='s1'?`<button class="primary" data-action="memory">${t.memory}</button>`:''}<button class="primary" data-action="next">${t.next}</button>`;
   ending.innerHTML=`<button class="primary" data-action="stay">${t.stay}</button><button class="primary" data-action="facts">${t.facts}</button>`;
   if(!error.hidden)renderError();
  }
  if(screen==='intro'){media.stop();if(media.shotKey!=='intro'||!stage.querySelector('.dragon-frame')){media.showShot(player.project.intro,false);media.shotKey='intro';}return;}
  if(lastScene!==player.scene){const transition=media.allowSceneTransition||(lastScene>=0&&inStory);lastScene=player.scene;media.scene=null;media.setScene(scene,player.time);media.seek(player.time);media.allowSceneTransition=transition;}
  if(isHongwu&&screen==='ending'){media.cancelVisual();media.shotKey='';}
  media.update(scene,screen==='ending'?(staying?player.time:0):player.time,inStory&&!player.paused,player.reading);
  if(inStory&&!player.paused&&!media.warm&&media.voiceReady&&!media.voice.seeking&&media.voice.readyState>=3&&media.voice.buffered.length&&media.voice.buffered.end(media.voice.buffered.length-1)-media.voice.currentTime>4){const next=player.project.scenes[player.nextIndex()];media.warmNext(next);if(next?.shots[0])media.preload(next.shots[0].asset);}
  if(screen==='ending'){media.stop();if(staying){const loop=scene.shots.find(s=>s.asset==='glaze-loop');if(loop&&media.shotKey!=='stay'){media.showShot(loop,false);media.shotKey='stay';}if(media.video&&!media.reduced){media.video.loop=true;media.video.dataset.endingLoop='true';media.video.play().catch(()=>{});}}}
 }
 function tick(delta){media.tickVisual(delta,!active||player.paused||(!player.reading&&media.voice.paused));if(!active||player.screen!=='story'||player.paused)return;
  const scene=player.current,len=media.voiceLength(scene);
  if(media.waitingForVideo)return;
  if(player.reading)player.time+=delta/1000;
  else if(media.scene===scene&&!media.failed&&media.voiceReady){
   if(player.time>=len-.04||media.voice.ended)player.time+=delta/1000;
   else if(!media.voice.paused&&!media.voice.seeking&&media.voice.readyState>=3)player.time=Math.max(0,media.voice.currentTime-media.voiceStart(scene));
  }
  if(player.time>=scene.duration){player.time=scene.duration;if(preview){player.pause();player.boundary=false;}else player.finish();}
 }
 return {player,media,render,tick,seek,jump,toggle,retry,
  get previewState(){return {scene:player.scene,time:player.time,paused:player.paused,status:!active||player.screen!=='story'?'idle':!error.hidden?'error':player.time>=player.current.duration?'ended':!media.voiceReady||media.voice.readyState<3?'loading':player.paused?'paused':'playing',error:!error.hidden?error.querySelector('span')?.textContent||'素材暂时无法载入。':''};},
  enter(route,snapshot){lastLabels='';active=true;player.lang=getLanguage();staying=false;lastScene=-1;lastUI='';error.hidden=true;stage.hidden=false;if(route.type==='intro')player.home();else if(route.type==='ending'){player.scene=player.project.scenes.length-1;player.screen='ending';player.paused=true;}else if(snapshot)player.restore(snapshot);else player.start();render();},
  leave(){active=false;clearTimeout(stayTimer);$('progress').setAttribute('role','progressbar');$('progress').removeAttribute('tabindex');media.reset();stage.hidden=true;volume.hidden=true;volume.open=false;choice.hidden=true;note.hidden=true;error.hidden=true;ending.hidden=true;if(facts.open)facts.close();delete $('app').dataset.story;delete $('app').dataset.staying;},
  setProject(p,target){player.project=normalizeProject(p);player.reading=false;if(target)player.restore({screen:'story',...target});else player.home();media.setProject(p);error.hidden=true;lastScene=-1;lastUI='';},
 };
}
