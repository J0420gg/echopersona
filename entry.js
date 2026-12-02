import {prepareGuide} from './preload.js';
export function showEntryGate(preview=false){
 const gate=document.getElementById('entry-gate'),app=document.getElementById('app');
 if(preview){gate.hidden=true;app.inert=false;return Promise.resolve('en');}
 const copy={en:{title:'Before you begin',browser:'We recommend using Google Chrome.',headphones:'For the best experience, wear headphones.',note:'Take a moment to settle in, then follow her story.',enter:'Enter the experience'},zh:{title:'进入体验前',browser:'推荐使用 Google Chrome 浏览器。',headphones:'建议佩戴耳机，感受故事中的声音细节。',note:'准备好后，跟随她的视角，走进文物背后的故事。',enter:'进入体验'}};
 let language='en';const enter=document.getElementById('entry-enter');
 let state={ready:false,failed:false,bytes:0,total:0};
 const bar=document.getElementById('guide-load-progress'),status=document.getElementById('guide-load-status'),amount=document.getElementById('guide-load-amount'),retry=document.getElementById('guide-load-retry');
 function progress(){
  const zh=language==='zh',pct=state.ready?100:Math.min(99,Math.floor(100*state.bytes/(state.total||1)));
  bar.value=pct;bar.setAttribute('aria-label',zh?'导览加载进度':'Guide loading progress');
  const label=state.ready?(zh?'导览已准备好':'Guide ready'):state.failed?(zh?'部分素材尚未就绪。提前进入时，部分画面或声音可能需要等待。':'Some media is unavailable. Entering now may mean waiting during playback.'):(zh?'正在准备导览画面与声音':'Preparing guide images and sound');
  if(status.textContent!==label)status.textContent=label;
  amount.textContent=pct+'%'+(state.total?' · '+(state.bytes/1e6).toFixed(1)+' / '+(state.total/1e6).toFixed(1)+' MB':'');
  enter.disabled=!state.ready&&!state.failed;retry.hidden=!state.failed;
  retry.textContent=zh?'继续重试':'Retry missing files';
  const action=state.failed?(zh?'先进入导览':'Enter now'):copy[language].enter;
  if(enter.textContent.trim()!==action+' →')enter.textContent=action+' →';
 }
 const loader=prepareGuide(next=>{state=next;progress();});
 retry.onclick=()=>loader.retry();
 const render=()=>{const t=copy[language];document.documentElement.lang=language==='en'?'en':'zh-CN';for(const key of ['title','browser','headphones','note'])document.getElementById('entry-'+key).textContent=t[key];enter.replaceChildren(document.createTextNode(t.enter+' '));const arrow=document.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.textContent='→';enter.append(arrow);gate.querySelectorAll('[data-entry-language]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.entryLanguage===language)));progress();};
 gate.addEventListener('click',e=>{const b=e.target.closest('[data-entry-language]');if(b){language=b.dataset.entryLanguage;render();}});
 // Focus stays within the entry dialog while the underlying website is inert.
 gate.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const buttons=[...gate.querySelectorAll('button:not([disabled]):not([hidden])')],first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
 render();gate.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
 return new Promise(resolve=>enter.addEventListener('click',()=>{loader.enter();gate.hidden=true;app.inert=false;resolve(language);},{once:true}));
}
