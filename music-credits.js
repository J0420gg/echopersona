const copy={
 zh:{title:'音乐来源',close:'关闭',track:'Almost in F',author:'作者：Kevin MacLeod（incompetech.com）',source:'音乐来源：Incompetech',license:'授权：CC BY 4.0',usage:'使用于明代龙纹琉璃屋脊构件组故事。',changes:'使用处理：节选、音量调整、淡入淡出。'},
 en:{title:'Music credits',close:'Close',track:'Almost in F',author:'By Kevin MacLeod (incompetech.com)',source:'Source: Incompetech',license:'License: CC BY 4.0',usage:'Used in the story of the Ming Glazed Roof-Ridge Tiles with Dragons.',changes:'Edits: excerpts, volume adjustments, fades in and out.'},
};

export function createMusicCredits({getLanguage}){
 const dialog=document.createElement('dialog');
 dialog.className='story-drawer music-credits';
 dialog.setAttribute('aria-labelledby','music-credits-title');
 document.body.append(dialog);
 const render=()=>{
  if(!dialog.open)return;
  const language=getLanguage(),t=copy[language];
  const focusLanguage=dialog.contains(document.activeElement)?document.activeElement.dataset.lang:null;
  const scroll=dialog.querySelector('.review-text')?.scrollTop||0;
  dialog.innerHTML=`<div class="drawer-header"><h2 id="music-credits-title">${t.title}</h2><button type="button" class="drawer-close" aria-label="${t.close}">×</button></div><div class="drawer-language languages" role="group" aria-label="语言 / Language"><button type="button" data-lang="zh" aria-pressed="${language==='zh'}">中文</button><span>/</span><button type="button" data-lang="en" aria-pressed="${language==='en'}">EN</button></div><article class="review-text" tabindex="0"><h3>${t.track}</h3><p>${t.author}</p><p><a href="https://incompetech.com/music/royalty-free/index.html?Search=Search&amp;isrc=USUAN1100394" target="_blank" rel="noopener noreferrer">${t.source}</a><br><a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener noreferrer">${t.license}</a></p><p>${t.usage}<br>${t.changes}</p></article>`;
  dialog.querySelector('.review-text').scrollTop=scroll;
  if(focusLanguage)dialog.querySelector(`[data-lang="${focusLanguage}"]`).focus();
 };
 const close=()=>{dialog.close();document.querySelector('[data-music-credits]')?.focus({preventScroll:true});};
 document.addEventListener('click',event=>{
  if(!event.target.closest('[data-music-credits]'))return;
  dialog.showModal();render();dialog.querySelector('.drawer-close').focus();
 });
 dialog.addEventListener('click',event=>{
  if(event.target.closest('.drawer-close'))return close();
  if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)close();}
 });
 dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
 return {render};
}
