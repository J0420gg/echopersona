const escapeText=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));

const labels={zh:{review:'故事回顾',switch:'切换场景',scene:n=>`场景${n}`,close:'关闭',paused:'故事已暂停 · 关闭后请手动继续',choose:'选择场景，从开头转场并播放'},en:{review:'Story review',switch:'Change scene',scene:n=>`Scene ${n}`,close:'Close',paused:'Story paused · Resume manually after closing',choose:'Choose a scene to play from its opening transition'}};
export function createStoryControls({player,render,onJump}){
 const app=document.getElementById('app');
 const rail=app.querySelector('.story-tools');
 const dialog=document.createElement('dialog');dialog.className='story-drawer';dialog.setAttribute('aria-labelledby','drawer-title');document.body.append(dialog);
 let mode=null,selected=0,opener=null;
 const close=()=>{if(dialog.open)dialog.close();mode=null;opener?.focus({preventScroll:true});};
 const draw=()=>{
  const scenes=player.scenes;const t=labels[player.lang];rail.querySelectorAll('button').forEach(b=>b.textContent=t[b.dataset.panel]);
  if(!mode)return;
  const focusKey=document.activeElement?.dataset.scene ?? null;
  const focusLang=dialog.contains(document.activeElement)?document.activeElement?.dataset.lang:null;
  const readingScroll=dialog.querySelector('.review-text')?.scrollTop||0;
  dialog.innerHTML=`<div class="drawer-header"><h2 id="drawer-title">${t[mode]}</h2><button class="drawer-close" aria-label="${t.close}">×</button></div><div class="drawer-language languages" role="group" aria-label="语言 / Language"><button data-lang="zh" aria-pressed="${player.lang==='zh'}">中文</button><span>/</span><button data-lang="en" aria-pressed="${player.lang==='en'}">EN</button></div><p class="drawer-note">${mode==='review'?t.paused:t.choose}</p><div class="scene-options" role="group" aria-label="${t[mode]}">${scenes.map((s,i)=>`<button data-scene="${i}" aria-pressed="${i===(mode==='review'?selected:player.scene)}">${escapeText(s.title?.[player.lang]||t.scene(s.id))}</button>`).join('')}</div>${mode==='review'?`<article class="review-text" tabindex="0" aria-label="${escapeText(scenes[selected].title?.[player.lang]||t.scene(selected+1))}"><h3>${escapeText(scenes[selected].title?.[player.lang]||t.scene(selected+1))}</h3>${scenes[selected].cues.map(c=>`<p>${escapeText(c[player.lang==='zh'?0:1])}</p>`).join('')}</article>`:''}`;
  if(mode==='review')dialog.querySelector('.review-text').scrollTop=readingScroll;
  if(focusLang)dialog.querySelector(`[data-lang="${focusLang}"]`)?.focus();
  if(focusKey!==null)dialog.querySelector(`[data-scene="${focusKey}"]`)?.focus();
 };
 rail.addEventListener('click',e=>{const b=e.target.closest('[data-panel]');if(!b)return;opener=b;mode=b.dataset.panel;selected=player.scene;player.pause();render();draw();dialog.showModal();dialog.querySelector('.drawer-close').focus();});
 dialog.addEventListener('click',e=>{
  if(e.target.closest('.drawer-close'))return close();
  if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();}
  const b=e.target.closest('[data-scene]');if(!b)return;
  if(mode==='review'){selected=Number(b.dataset.scene);draw();dialog.querySelector('.review-text').scrollTop=0;}
  else{const scene=Number(b.dataset.scene);close();onJump(scene);}
 });
 dialog.addEventListener('cancel',e=>{e.preventDefault();close();});
 dialog.addEventListener('keydown',e=>{
  if(e.key!=='Tab')return;
  const targets=[...dialog.querySelectorAll('button,[tabindex="0"]')];
  const first=targets[0],last=targets.at(-1);
  if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}
  else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}
 });
 return {close,render:draw};
}
