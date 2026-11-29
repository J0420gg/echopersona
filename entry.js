export function showEntryGate(preview=false){
 const gate=document.getElementById('entry-gate'),app=document.getElementById('app');
 if(preview){gate.hidden=true;app.inert=false;return Promise.resolve('en');}
 const copy={en:{title:'Before you begin',browser:'We recommend using Google Chrome.',headphones:'For the best experience, wear headphones.',note:'Take a moment to settle in, then follow her story.',enter:'Enter the experience'},zh:{title:'进入体验前',browser:'推荐使用 Google Chrome 浏览器。',headphones:'建议佩戴耳机，感受故事中的声音细节。',note:'准备好后，跟随她的视角，走进文物背后的故事。',enter:'进入体验'}};
 let language='en';const enter=document.getElementById('entry-enter');
 const render=()=>{const t=copy[language];document.documentElement.lang=language==='en'?'en':'zh-CN';for(const key of ['title','browser','headphones','note'])document.getElementById('entry-'+key).textContent=t[key];enter.replaceChildren(document.createTextNode(t.enter+' '));const arrow=document.createElement('span');arrow.setAttribute('aria-hidden','true');arrow.textContent='→';enter.append(arrow);gate.querySelectorAll('[data-entry-language]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.entryLanguage===language)));};
 gate.addEventListener('click',e=>{const b=e.target.closest('[data-entry-language]');if(b){language=b.dataset.entryLanguage;render();}});
 // Focus stays within the entry dialog while the underlying website is inert.
 gate.addEventListener('keydown',e=>{if(e.key!=='Tab')return;const buttons=[...gate.querySelectorAll('button')],first=buttons[0],last=buttons.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}});
 render();enter.focus({preventScroll:true});
 return new Promise(resolve=>enter.addEventListener('click',()=>{gate.hidden=true;app.inert=false;resolve(language);},{once:true}));
}
