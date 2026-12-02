import {preparedUrl} from './preload.js';
import {loadStoryProjects} from './playback.js?v=visitor-fast-1';
import './viewport.js';
import {showEntryGate} from './entry.js?v=20261027-scene-clock';
import {createDragonStory} from './dragon-story.js?v=visitor-fast-1';
import {validateProject} from './dragon-timeline.js?v=20261027-scene-clock';
import {createStoryControls} from './story-controls.js?v=20261027-scene-clock';
import {createGuide} from './guide.js?v=visitor-fast-1';
import {createMusicCredits} from './music-credits.js?v=20261027-scene-clock';
const $=id=>document.getElementById(id);
const editorPreview=new URLSearchParams(location.search).has('editorPreview')&&window.parent!==window;
const previewStory=new URLSearchParams(location.search).get('story')==='hongwu'?'hongwu':'dragon';
const previewSession=new URLSearchParams(location.search).get('previewSession')||'';
let previewRevision=0,previewCommand=0,previewTarget=null,lastPreviewKey='',lastPreviewPost=0,previewURLs={};
const entry = showEntryGate(editorPreview);
const [languageAtEntry, {projects, playback}] = await Promise.all([entry, loadStoryProjects(editorPreview)]);
let language = languageAtEntry;
let activeStory,guide,storyControls,musicCredits,lastTime=0,lastPaint=0,lastScreen='',lastScene=-1,lastLang='',lastPause=null;
const player=new Proxy({}, {get:(_,key)=>{const value=activeStory.player[key];return typeof value==='function'?value.bind(activeStory.player):value;},set:(_,key,value)=>{activeStory.player[key]=value;return true;}});
const fittedPages=new Map();
const stories=Object.fromEntries(projects.map(project=>[project.id,createDragonStory(project,{getLanguage:()=>language,onRender:()=>render(true),onNavigate:path=>guide.navigate(path),getPages,preview:editorPreview,playback:playback[project.id],resolve:src=>editorPreview?(previewURLs[src]||src):preparedUrl(src)})]));
activeStory=stories.hongwu;
function announce(text){$('status').textContent=text;}
function publishPreview(force=false){
 if(!editorPreview||!previewRevision)return;
 const state=activeStory.previewState,key=[previewRevision,previewCommand,state.scene,state.paused,state.status,state.error].join('|');
 if(force||key!==lastPreviewKey||performance.now()-lastPreviewPost>150){lastPreviewKey=key;lastPreviewPost=performance.now();window.parent.postMessage({type:'dragon-state',story:activeStory.player.project.id,session:previewSession,revision:previewRevision,command:previewCommand,...state},location.origin);}
}
function getPages(text){
  const key=player.lang+'|'+text;
  if(fittedPages.has(key))return fittedPages.get(key);
  const el=$('caption'),style=getComputedStyle(el);
  if(!el.clientWidth)return [text];
  const measure=el.cloneNode();measure.removeAttribute('id');
  Object.assign(measure.style,{position:'fixed',visibility:'hidden',width:el.clientWidth+'px',height:'auto',top:'0',left:'0'});
  document.body.append(measure);
  const limit=parseFloat(style.lineHeight)*2+.5,english=player.lang==='en';
  const tokens=english?text.split(/\s+/):[...text],join=english?' ':'',pages=[];
  for(let start=0;start<tokens.length;){
   let low=start+1,high=tokens.length;
   while(low<high){
    const mid=Math.ceil((low+high)/2);
    measure.textContent=tokens.slice(start,mid).join(join);
    if(measure.offsetHeight<=limit)low=mid;else high=mid-1;
   }
   pages.push(tokens.slice(start,low).join(join));start=low;
  }
  measure.remove();fittedPages.set(key,pages);return pages;
}
function render(force=false){
 if(guide&&!guide.isStoryView)return;
 guide?.syncEnding();activeStory.render();
 const changed=force||lastScreen!==player.screen||lastScene!==player.scene||lastLang!==player.lang||lastPause!==player.paused;
 if(changed){guide?.decorateStory();storyControls?.render();}
 guide?.checkpoint();lastScreen=player.screen;lastScene=player.scene;lastLang=player.lang;lastPause=player.paused;publishPreview();
}
function begin(){guide.begin();activeStory.media.activateSound();}
$('start').addEventListener('click',begin);$('replay').addEventListener('click',begin);
$('home').addEventListener('click',()=>guide.openGallery());
$('pause').addEventListener('click',()=>{activeStory.toggle();lastTime=0;render();announce(player.paused?(language==='zh'?'已暂停':'Paused'):(language==='zh'?'继续播放':'Resumed'));});
$('skip').addEventListener('click',()=>{if(editorPreview){activeStory.jump(Math.min(player.project.scenes.length-1,player.scene+1));player.pause();}else player.skip();lastTime=0;render();});
document.addEventListener('click',event=>{const button=event.target.closest('[data-lang]');if(!button)return;language=button.dataset.lang;player.setLanguage(language);lastTime=0;fittedPages.clear();render(true);guide.render();storyControls.render();musicCredits.render();});
function suspend(){if(player.screen==='story'&&!player.paused){player.pause();lastTime=0;render();}}
document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();else lastTime=0;});window.addEventListener('pagehide',suspend);
new ResizeObserver(()=>{fittedPages.clear();if(player.screen==='story')render(true);}).observe(document.querySelector('.caption-area'));
document.fonts.ready.then(()=>{fittedPages.clear();render(true);});
function frame(time){if(guide.isStoryView&&lastTime&&!document.hidden)activeStory.tick(time-lastTime);lastTime=time;if(guide.isStoryView&&(player.screen==='story'||player.screen!==lastScreen)&&(editorPreview||player.scene!==lastScene||player.screen!==lastScreen||time-lastPaint>=50)){render();lastPaint=time;}requestAnimationFrame(frame);}
guide=createGuide({player,preview:editorPreview,
 onLeaveStory(){storyControls?.close();player.pause();activeStory.leave();lastTime=0;lastScreen='';if(!previewTarget)publishPreview(true);},
 onStoryRoute(route,snapshot){activeStory=stories[route.item.id];activeStory.player.lang=language;activeStory.enter(route,editorPreview&&previewTarget?previewTarget:snapshot);lastTime=0;lastScreen='';render(true);},
});
storyControls=createStoryControls({player,render,onJump(scene){activeStory.jump(scene);lastTime=0;render(true);}});
musicCredits=createMusicCredits({getLanguage:()=>language});
guide.start();requestAnimationFrame(frame);
// Same-origin parent only. Story/session/revision/command exclude stale iframe messages.
if(editorPreview){
 window.addEventListener('message',e=>{
  if(e.origin!==location.origin||e.source!==window.parent)return;const m=e.data;
  if(!m||(m.story&&m.story!==previewStory)||(m.session!==undefined&&m.session!==previewSession)||!Number.isSafeInteger(m.revision)||!Number.isSafeInteger(m.command)||m.command<previewCommand)return;
  const target=stories[previewStory];
  if(m.type==='dragon-project'&&m.revision>previewRevision&&m.project?.id===previewStory&&!validateProject(m.project).length){
   previewRevision=m.revision;previewCommand=m.command;
   previewURLs=Object.fromEntries(Object.entries(m.urls||{}).filter(([,url])=>typeof url==='string'&&url.startsWith('blob:'+location.origin+'/')));
   previewTarget={screen:'story',scene:m.scene,time:m.time};target.setProject(m.project,previewTarget);
   if(activeStory!==target||guide.route.type!=='story')guide.navigate(`/exhibit/${previewStory}/story`,{replace:true});
   previewTarget=null;lastTime=0;render(true);publishPreview(true);return;
  }
  if(m.revision!==previewRevision||activeStory!==target)return;previewCommand=m.command;
  if(m.type==='dragon-seek'){if(m.scene!==undefined&&m.scene!==player.scene)activeStory.jump(m.scene);player.pause();activeStory.seek(m.time||0);}
  if(m.type==='dragon-toggle')activeStory.toggle();
  if(m.type==='dragon-restart'){activeStory.seek(0);player.paused=false;}
  if(m.type==='dragon-pause')player.pause();
  if(m.type==='dragon-retry')activeStory.retry();
  lastTime=0;render(true);publishPreview(true);
 });window.parent.postMessage({type:'dragon-ready',story:previewStory,session:previewSession},location.origin);
}
