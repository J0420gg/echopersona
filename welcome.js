export const welcomeCopy={
 zh:{
  meet:'了解讲述人',narrator:'讲述人',begin:'开启你的故事之旅',read:'讲述人的故事，可上下滚动阅读',
  introduction:['一个以互动叙事为核心的博物馆导览体验。','选择你感兴趣的展品，跟随讲述者，通过她的视角，探索文物背后的人物、生活与历史。'],
  opening:'我曾经只是一个普通大学生。',
  past:'但在一次偶然的机遇下，我穿越到了六百年前——中国明朝时期，代替了一个明代女子的灵魂，借用了她的身体，继承了她的职责，以一个宫廷里的女官身份在大明生存。后来，我又经历了几次时空穿越，借用他人的眼睛亲眼看见了中国历史真实的样子。很久之后……我已不记得自己离开家多久，逐渐地，我仿佛游离在了时间之外，不知生死、不知归属……再后来几经飘转，在这异乡的博物馆醒来，我发现我的意识附着在那些曾令我印象深刻的古物上——它们现在被展览在玻璃柜中。',
  present:'现在，在这里，我终于回到了我所属于的那个时代，但被困在这里无法离去……我想，这大概就是我的宿命和使命，借由我来向你们讲一些故事吧——那些以前的故事。',
 },
 en:{
  meet:'Meet your storyteller',narrator:'Your storyteller',begin:'Begin your story journey',read:'The storyteller’s story. Scroll to read.',
  introduction:['A museum experience built around interactive storytelling.','Choose an object that draws you in. Follow your storyteller and discover, through her eyes, the people, lives and history behind it.'],
  opening:'I was once just an ordinary university student.',
  past:'Then, quite by chance, I found myself six hundred years in the past, in Ming-dynasty China. My soul had taken the place of a Ming woman’s. I inhabited her body and inherited her duties, learning to survive as a female official at the imperial court. Later, I was carried through time again, more than once. Through other people’s eyes, I saw for myself what life in China’s past had really been like. So much time passed… I could no longer remember how long I had been away from home. Little by little, I seemed to drift beyond time itself, no longer knowing whether I was alive or dead, or where I belonged… After yet more wandering, I woke in this museum, far from home. I discovered that my consciousness had become bound to the old objects that had once left such a deep impression on me. They were here now, on display behind glass.',
  present:'And now, here I am, at last back in my own time. Yet I am trapped here, unable to leave… Perhaps this is both my fate and what I am here to do. Let me share a few stories with you, then — stories from those days, long ago.',
 },
};

const arrow='<span aria-hidden="true">→</span>';
export function renderWelcome(type,lang){
 const t=welcomeCopy[lang];
 if(type==='home')return `<section class="welcome-page welcome-home"><h1 class="welcome-brand" tabindex="-1">EchoPersona</h1><div class="welcome-summary"><span class="welcome-contour" aria-hidden="true"></span>${t.introduction.map(text=>`<p>${text}</p>`).join('')}</div><button class="primary welcome-next" data-go="/narrator"><span>${t.meet}</span>${arrow}</button></section>`;
 return `<section class="welcome-page welcome-narrator"><h1 class="narrator-heading" tabindex="-1">${t.narrator}</h1><article class="narrator-text" tabindex="0" aria-label="${t.read}"><p><span class="narrator-opening">${t.opening}</span>${t.past}</p><p>${t.present}</p></article><button class="primary narrator-next" data-go="/galleries"><span>${t.begin}</span>${arrow}</button></section>`;
}
