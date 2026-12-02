import {preparedUrl} from './preload.js';
import {warmImages} from './images.js?v=20261027-scene-clock';
import {exhibits, guideCopy, rooms} from './catalog.js?v=20261027-scene-clock';

import {renderWelcome, welcomeCopy} from './welcome.js?v=20261027-scene-clock';

const byId = id => exhibits.find(item => item.id === id);
const storage = {
  read(key, fallback) { try { return JSON.parse(sessionStorage.getItem(key)) ?? fallback; } catch { return fallback; } },
  write(key, value) { try { sessionStorage.setItem(key, JSON.stringify(value)); } catch {} },
};
export function parseRoute(hash) {
  const path = hash.replace(/^#/, '');
  if (path === '/narrator') return {type:'narrator', path};
  if (path === '/galleries') return {type:'galleries', path};
  if (path === '/china/33b') return {type:'map', path:'/china'};
  if (path === '/europe') return {type: 'closed', path};
  if (path === '/china' || /^\/china\/[12]$/.test(path)) return {type:'map', path:'/china'};
  const gallery = /^\/china\/(33|95)$/.exec(path);
  if (gallery) return {type: 'gallery', roomId: gallery[1], path};
  const object = /^\/exhibit\/(hongwu|dragon|censer)(?:\/(story|ending))?$/.exec(path);
  if (object) {
    const item = byId(object[1]);
    const type = item.story ? (object[2] || 'intro') : 'pending';
    return {type, item, path: `/exhibit/${item.id}${item.story && object[2] ? '/' + object[2] : ''}`};
  }
  return {type: 'home', path: '/'};
}

export function createGuide({player, onStoryRoute, onLeaveStory, preview = false}) {
  const app = document.getElementById('app');
  const host = document.getElementById('guide');
  const back = document.getElementById('guide-back');
  const storedRooms = storage.read('guide-rooms', {});
  const state = {scrolls: storedRooms && typeof storedRooms.scrolls === 'object' && storedRooms.scrolls ? storedRooms.scrolls : {}};
  let route = parseRoute(preview ? location.hash : '#/');
  let lightFrame = 0;
  let saveKey = '';
  const t = () => guideCopy[player.lang];
  const backPath = () => route.type==='narrator' ? '/' : route.type==='galleries' ? '/narrator' : ['map','closed'].includes(route.type) ? '/galleries' : route.type==='gallery' ? '/china' : `/china/${route.item?.roomId || '95'}`;
  const storyView = () => ['intro', 'story', 'ending'].includes(route.type);
  const picture = (item, extra = '') => `<span class="artifact-image ${item.imageStyle} ${extra}"><img src="${preparedUrl(extra && item.imageLarge ? item.imageLarge : item.image)}" decoding="async" alt="${item.name[player.lang]}" draggable="false"><span class="image-fallback" hidden>${t().photoError}</span></span>`;

  function remember() {
    if (route.type === 'gallery') state.scrolls[route.roomId] = host.querySelector('.wall-scroll')?.scrollTop ?? state.scrolls[route.roomId] ?? 0;
    storage.write('guide-rooms', state);
    checkpoint();
  }
  function checkpoint() {
    if (!storyView() || player.screen === 'intro') return;
    const snapshot = player.snapshot ? player.snapshot() : {screen: player.screen, scene: player.scene, cue: player.cue, elapsed: player.elapsed};
    const key = `${route.item.id}:${snapshot.screen}:${snapshot.scene}:${snapshot.cue}:${Math.floor(snapshot.time||0)}`;
    if (key !== saveKey) { storage.write('guide-story-'+route.item.id, snapshot); saveKey = key; }
  }
  function navigate(path, {restart = false, replace = false} = {}) {
    remember();
    if (storyView()) onLeaveStory();
    route = parseRoute('#' + path);
    history[replace ? 'replaceState' : 'pushState'](null, '', '#' + route.path);
    apply(restart);
  }
  function apply(restart = false) {
    if (location.hash !== '#' + route.path) history.replaceState(null, '', '#' + route.path);
    storage.write('guide-rooms', state);
    app.dataset.guide = String(!storyView());
    host.hidden = storyView();
    document.querySelector('.visual').hidden = !storyView();
    if (!storyView()) warmImages(route.type==='home' ? ['assets/welcome-home-20261020.webp','assets/welcome-narrator-20261020.webp'] : route.type==='narrator' ? ['assets/welcome-narrator-20261020.webp'] : route.type==='map' ? ['assets/gallery-wall.webp',...exhibits.map(item=>item.image)] : []);
    if (storyView()) onStoryRoute(route, restart ? null : storage.read('guide-story-'+route.item.id, route.item.id==='hongwu'?storage.read('guide-story',null):null));
    render(false);
    const heading = storyView() ? document.querySelector(route.type === 'intro' ? '#intro-title' : route.type === 'ending' ? '#end-title' : '#pause') : host.querySelector('h1');
    heading?.focus({preventScroll: true});
  }
  function render(preserveScroll = true) {
    const copy = t();
    document.documentElement.lang = player.lang === 'zh' ? 'zh-CN' : 'en';
    document.querySelectorAll('[data-lang]').forEach(button => button.setAttribute('aria-pressed', String(button.dataset.lang === player.lang)));
    back.hidden = route.type === 'home';
    back.setAttribute('aria-label', route.type === 'gallery' ? copy.backMap : ['map','closed'].includes(route.type) ? copy.all : ['narrator','galleries'].includes(route.type) ? copy.back : copy.gallery);
    back.querySelector('span').textContent = route.type === 'gallery' ? copy.backMap : route.type === 'map' || route.type === 'closed' ? copy.all : copy.back;
    app.dataset.guide = String(!storyView());
    host.hidden = storyView();
    document.querySelector('.visual').hidden = !storyView();
    if (storyView()) {
      decorateStory();
      return;
    }
    const narratorScroll=preserveScroll ? host.querySelector('.narrator-text')?.scrollTop||0 : 0;
    const scroll = host.querySelector('.wall-scroll');
    if (preserveScroll && scroll && route.type === 'gallery') state.scrolls[route.roomId] = scroll.scrollTop;
    ['intro', 'player', 'ending'].forEach(id => document.getElementById(id).hidden = true);
    app.dataset.screen = route.type;
    document.getElementById('scene-label').textContent = route.type === 'galleries' ? copy.guide : '';
    delete app.dataset.loading;
    document.title = (route.item?.name[player.lang] || (route.type === 'map' ? copy.map : route.type === 'gallery' ? copy.china : copy.choose)) + ' · ' + copy.title;
    if (route.type === 'home' || route.type === 'narrator') {
      document.title=route.type==='home' ? 'EchoPersona' : welcomeCopy[player.lang].narrator+' · EchoPersona';
      host.innerHTML=renderWelcome(route.type,player.lang);
      if(route.type==='narrator')host.querySelector('.narrator-text').scrollTop=narratorScroll;
    } else if (route.type === 'galleries') {
      host.innerHTML = `<section class="home-content"><p class="eyebrow">${copy.title}</p><h1 tabindex="-1">${copy.choose}</h1><div class="gallery-choices"><button class="gallery-choice" data-go="/china"><span class="choice-number">01</span><span class="choice-copy"><strong>${copy.china}</strong><span>${copy.chinaSub}</span><small>${copy.enter} <span aria-hidden="true">↗</span></small></span></button><button class="gallery-choice unopened" data-go="/europe"><span class="choice-number">02</span><span class="choice-copy"><strong>${copy.europe}</strong><span>${copy.europeSub}</span><small>${copy.closed}</small></span></button></div><div class="home-footer"><p class="home-foot">${copy.guide} <span aria-hidden="true">/</span> 01—02</p><button type="button" class="music-credit-link" data-music-credits>${player.lang==='zh'?'音乐来源':'Music credits'}</button></div></section>`;
    } else if (route.type === 'map') {
      const roomLink = (id, x, y, w, h) => {
        const room=rooms.find(r=>r.id===id);
        const words=player.lang==='en'&&id==='33'?['China and','South Asia']:[room.name[player.lang]];
        return `<a href="#/china/${id}" data-go="/china/${id}" aria-label="${copy.roomLabel(id)} · ${room.name[player.lang]}"><rect x="${x}" y="${y}" width="${w}" height="${h}"/><text class="map-number" x="${x+w/2}" y="${y+38}">${id}</text>${words.map((word,i)=>`<text class="map-name" x="${x+w/2}" y="${y+65+i*17}">${word}</text>`).join('')}</a>`;
      };
      host.innerHTML=`<section class="map-content"><p class="eyebrow">${copy.china}</p><h1 tabindex="-1">${copy.map}</h1><p class="map-hint">${copy.mapHint}</p><svg class="room-map" viewBox="0 0 340 350" role="group" aria-label="${copy.map}"><text class="map-level" x="12" y="23">LEVEL 1</text><path class="map-context" d="M12 47H328V187H12ZM12 166H328M169 47V67"/>${roomLink('33',145,67,173,99)}<path class="map-divider" d="M12 206H328"/><text class="map-level" x="12" y="238">LEVEL 2</text><path class="map-context" d="M12 256H328V340H12ZM135 256V340"/>${roomLink('95',145,256,173,84)}</svg><p class="map-note">${copy.schematic}</p></section>`;
    } else if (route.type === 'gallery') {
      const items=exhibits.filter(item=>item.roomId===route.roomId);
      host.innerHTML = `<div class="wall-background" aria-hidden="true"></div><section class="gallery-heading"><p class="eyebrow">${copy.guide}</p><h1 tabindex="-1">${copy.china} · ${copy.roomLabel(route.roomId)}</h1></section>${items.length ? `<div class="wall-scroll" tabindex="0" role="region" aria-label="${copy.roomLabel(route.roomId)}"><div class="wall-items">${items.map((item,i)=>`<button class="exhibit" data-go="/exhibit/${item.id}" data-exhibit="${item.id}"><span class="object-number" aria-hidden="true">0${i+1}</span>${picture(item)}<span class="exhibit-name">${item.name[player.lang]}</span><span class="exhibit-era">${item.era[player.lang]}</span><span class="exhibit-status ${item.story?'ready':''}">${item.story?copy.available:copy.soon}</span></button>`).join('')}</div></div><p class="scroll-hint">${copy.scroll} ↑</p>` : `<section class="hall-empty"><span class="empty-number">${route.roomId}</span><h2>${copy.empty}</h2><button class="primary" data-go="/china">${copy.backMap}</button></section>`}`;
      const scroller = host.querySelector('.wall-scroll');
      if (scroller) {
        scroller.scrollTop = Number(state.scrolls[route.roomId]) || 0;
        scroller.addEventListener('scroll', () => {
          // A queued scroll event can fire after this list has left the DOM.
          if (!scroller.isConnected || route.type !== 'gallery') return;
          state.scrolls[route.roomId] = scroller.scrollTop;
          storage.write('guide-rooms', state);
          scheduleLight();
        }, {passive: true});
      }
      layoutWall();
    } else if (route.type === 'pending') {
      const item = route.item;
      host.innerHTML = `<section class="pending-content">${picture(item, 'pending-image')}<p class="eyebrow">${item.era[player.lang]}</p><h1 tabindex="-1">${item.name[player.lang]}</h1><p class="pending-location">${item.location[player.lang]}</p><div class="pending-message"><h2>${copy.soon}</h2><p>${copy.pendingNote}</p></div><button class="primary" data-go="/china/${item.roomId}">${copy.gallery}<span aria-hidden="true">↗</span></button></section>`;
    } else {
      host.innerHTML = `<section class="closed-content"><p class="eyebrow">${copy.europe}</p><h1 tabindex="-1">${copy.closed}</h1><p>${copy.closedNote}</p><button class="primary" data-go="/galleries">${copy.all}<span aria-hidden="true">↗</span></button></section>`;
    }
    bindImageErrors(host);
  }
  function bindImageErrors(root) {
    root.querySelectorAll('.artifact-image img').forEach(img => {
      const fail = () => { img.hidden = true; img.nextElementSibling.hidden = false; };
      const ready = async () => {try{await img.decode()}catch{}if(img.isConnected)img.classList.add('image-ready')};
      img.addEventListener('load', ready, {once:true});
      if(img.complete&&img.naturalWidth)ready();
      img.addEventListener('error', fail, {once: true});
      if (img.complete && !img.naturalWidth) fail();
    });
  }
  function decorateStory() {
    const copy = t();
    const next = byId(route.item.next);
    document.getElementById('home').textContent = route.item.id === 'dragon' ? (player.lang === 'zh' ? '结束这一段故事' : 'End this story') : copy.gallery;
    const recommendation = document.getElementById('recommendation');
    if(player.screen!=='ending'||!next)return;
    recommendation.innerHTML = `${picture(next)}<span><small>${copy.next}</small><strong>${next.name[player.lang]}</strong><span class="recommend-action">${copy.nextAction} <span aria-hidden="true">↗</span></span></span>`;
    recommendation.onclick = () => navigate(`/exhibit/${next.id}`);
    bindImageErrors(recommendation);
  }
  function layoutWall() {
    if (route.type !== 'gallery') return;
    // Exactly the same cover scale and left-centre origin as .wall-background.
    // Coordinates reference the supplied 816 × 1456 photograph, never the scroll area.
    const width = app.clientWidth, height = app.clientHeight;
    const scale = Math.max(width / 816, height / 1456);
    const imageWidth = 816 * scale, imageHeight = 1456 * scale;
    const offsetY = (height - imageHeight) / 2;
    host.style.setProperty('--wall-left', `${Math.min(width * .50, imageWidth * .425)}px`);
    host.style.setProperty('--light-y', `${offsetY + imageHeight * .44}px`);
    host.style.setProperty('--light-radius', `${imageHeight * .26}px`);
    host.style.setProperty('--wall-bottom', `${Math.max(58, height - (offsetY + imageHeight * .887))}px`);
    const heading = host.querySelector('.gallery-heading');
    host.style.setProperty('--wall-top', `${heading.offsetTop + heading.offsetHeight + 6}px`);
    scheduleLight();
  }
  function scheduleLight() {
    if (!lightFrame) lightFrame = requestAnimationFrame(updateLight);
  }
  function updateLight() {
    lightFrame = 0;
    if (route.type !== 'gallery') return;
    const style = getComputedStyle(host);
    const bounds=app.getBoundingClientRect(),scale=bounds.width/app.clientWidth;
    const centerY = bounds.top + parseFloat(style.getPropertyValue('--light-y'))*scale;
    const radius = parseFloat(style.getPropertyValue('--light-radius'))*scale;
    const lighting = [...host.querySelectorAll('.exhibit')].map(card => {
      const box = card.querySelector('.artifact-image').getBoundingClientRect();
      const distance = Math.abs(box.top + box.height / 2 - centerY) / radius;
      const light = Math.exp(-distance * distance * 1.5);
      return [card,light.toFixed(3)];
    });
    lighting.forEach(([card,light])=>card.style.setProperty('--illumination',light));
  }
  host.addEventListener('click', event => {
    const target = event.target.closest('[data-go]');
    if (target) {event.preventDefault(); navigate(target.dataset.go);}
  });
  back.addEventListener('click', () => navigate(backPath()));
  window.addEventListener('popstate', () => {
    remember();
    if (storyView()) onLeaveStory();
    route = parseRoute(location.hash);
    apply();
  });
  window.addEventListener('pagehide', remember);
  new ResizeObserver(layoutWall).observe(app);
  document.fonts.ready.then(layoutWall);

  return {
    get isStoryView() { return storyView(); },
    get route() { return route; },
    start() {
      history.replaceState(null, '', '#' + route.path);
      apply();
    },
    render, decorateStory, checkpoint, navigate,
    openGallery: () => navigate(`/china/${route.item?.roomId || '95'}`),
    begin: () => navigate(`/exhibit/${route.item.id}/story`, {restart: true}),
    syncEnding() {
      if (route.type === 'story' && player.screen === 'ending') {
        route = parseRoute(`#/exhibit/${route.item.id}/ending`);
        history.replaceState(null, '', '#' + route.path);
        checkpoint();
      }
    },
  };
}
