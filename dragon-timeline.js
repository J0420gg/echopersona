// Audio-led story state. All public times are seconds on the scene timeline.
export function validateProject(p) {
 const errors=[]; const finite=n=>typeof n==='number'&&Number.isFinite(n);
 if(p?.version!==1||!['dragon','hongwu'].includes(p?.id))return ['不支持的工程版本或故事标识'];
 if(!p.assets||typeof p.assets!=='object'||Array.isArray(p.assets)||!Array.isArray(p.scenes)||p.scenes.length!==(p.id==='hongwu'?6:5))return ['工程必须含素材表及本故事的全部场景'];
 if(!Array.isArray(p.notes)||p.notes.some(n=>typeof n!=='string')||!Array.isArray(p.facts)||p.facts.some(f=>!f?.title?.zh||!f?.title?.en||!f?.text?.zh||!f?.text?.en||(f.url&&!/^https:\/\//.test(f.url))))errors.push('缺少或无效的资料与备注');
 const ids=new Set();
 for(const [id,a] of Object.entries(p.assets)){
  if(a?.poster&&(!/^assets\/[\w./-]+$/.test(a.poster)||a.poster.includes('..')))errors.push(`无效海报路径：${id}`);
  if(!a||!['image','video','audio'].includes(a.type)||typeof a.src!=='string'||!/^assets\/[\w./-]+$/.test(a.src)||a.src.includes('..'))errors.push(`无效素材路径：${id}`);
 }
 const asset=(id,type)=>Object.hasOwn(p.assets,id)&&p.assets[id]&&(!type||p.assets[id].type===type);
 if(!asset('object','image'))errors.push('缺少文物开场图片 object');
 if(p.intro&&(!asset(p.intro.asset)||p.assets[p.intro.asset].type==='audio'))errors.push('入场画面素材无效');
 for(const s of p.scenes){
  if(!s||typeof s.id!=='string'||ids.has(s.id)){errors.push('场景标识重复或缺失');continue;}ids.add(s.id);
  if(!s.title?.zh||!s.title?.en)errors.push(`${s.id} 缺少双语标题`);
  if(!finite(s.duration)||s.duration<=0)errors.push(`${s.id} 时长无效`);
  if(!asset(s.voice?.asset,'audio')||!finite(s.voice.in)||!finite(s.voice.out)||s.voice.in<0||s.voice.out<=s.voice.in||s.voice.out-s.voice.in>s.duration+.05)errors.push(`${s.id} 配音入出点无效`);
  for(const list of ['cues','shots','sounds']){
   if(!Array.isArray(s[list])||(list!=='sounds'&&s[list].length===0)){errors.push(`${s.id} 缺少 ${list}`);continue;}
   let end=0;
   for(const [i,c] of s[list].entries()){
    if(!c||typeof c!=='object'){errors.push(`${s.id} 无效片段`);continue;}
    if(!finite(c.start)||!finite(c.end)||c.start<0||c.end<=c.start||c.end>s.duration+.05)errors.push(`${s.id} ${list} ${i+1} 时间越界`);
    if(list!=='sounds'&&c.start<end-.001)errors.push(`${s.id} ${list} ${i+1} 时间重叠或未排序`);
    end=c.end;
    if(list==='cues'&&(typeof c.zh!=='string'||!c.zh.trim()||typeof c.en!=='string'||!c.en.trim()))errors.push(`${s.id} 字幕 ${i+1} 缺少翻译`);
    if(list!=='cues'&&!asset(c.asset))errors.push(`${s.id} ${list} ${i+1} 素材缺失`);
    if(list==='shots'&&asset(c.asset)&&p.assets[c.asset].type==='audio')errors.push('画面不能使用音频');
    if(list==='sounds'){if(!asset(c.asset,'audio'))errors.push('音效必须使用音频');const a=p.assets[c.asset];if(!finite(c.in)||c.in<0||(finite(a?.duration)&&c.in>=a.duration)||(c.out!==undefined&&(!finite(c.out)||c.out<=c.in||(finite(a?.duration)&&c.out>a.duration+.05))))errors.push(`${s.id} 声音素材入出点无效`);}
    if(list==='shots'&&p.assets[c.asset]?.type==='video'&&c.out>p.assets[c.asset].duration+.05)errors.push(`${s.id} 镜头出点超过视频长度`);
    if(list==='shots'&&(!finite(c.in)||!finite(c.out)||c.in<0||c.out<=c.in))errors.push(`${s.id} 镜头入出点无效`);
   }
  }
  if(s.voice?.out>p.assets[s.voice?.asset]?.duration+.05)errors.push(`${s.id} 配音出点超过文件长度`);
  for(const c of [s.voice,...(Array.isArray(s.sounds)?s.sounds:[])])if(!c||!finite(c.gain)||c.gain<0||c.gain>1||!finite(c.pan)||Math.abs(c.pan)>1||!finite(c.fadeIn)||c.fadeIn<0||!finite(c.fadeOut)||c.fadeOut<0)errors.push(`${s.id} 音量或淡入淡出无效`);
 }
 const expected=p.id==='hongwu'?['s1','s2','s3','s4','s5','s6']:['s1','memory','s3','s4','s5'];
 if(!expected.every((id,i)=>p.scenes[i]?.id===id))errors.push('场景标识和顺序必须与故事一致');
 return [...new Set(errors)];
}
export function activeCue(scene,time){return scene.cues.findIndex(c=>time>=c.start&&time<c.end);}
export function activeShot(scene,time){return [...scene.shots].reverse().find(s=>time>=s.start&&time<s.end)||scene.shots.at(-1);}
export function envelope(t,length,fadeIn=0,fadeOut=0){return Math.max(0,Math.min(1,fadeIn?t/fadeIn:1,fadeOut?(length-t)/fadeOut:1));}
export function sceneTitle(id){const n={s1:0,s3:1,s4:2,s5:3}[id];return id==='memory'?{zh:'回忆碎片',en:'Memory fragment'}:{zh:'场景'+['一','二','三','四'][n],en:'Scene '+(n+1)};}
export function normalizeSceneTitles(project){project.scenes.forEach((s,i)=>s.title=project.id==='hongwu'?{zh:'场景'+['一','二','三','四','五','六'][i],en:'Scene '+(i+1)}:sceneTitle(s.id));return project;}
export function normalizeProject(project){
 normalizeSceneTitles(project);
 if(project.id==='hongwu'){project.intro??={asset:'object',position:'50% 50%',fit:'cover',transition:0};return project;}
 project.assets['candle-wall']??={src:'assets/dragon/candle-wall.webp',type:'image',original:'琉璃/烛光下的青金龙纹壁画.png'};
 project.intro??={asset:'candle-wall',position:'50% 50%',fit:'cover',transition:0};
 return project;
}
export class DragonTimeline {
 constructor(project,lang='zh') {this.project=normalizeProject(project);this.lang=lang;this.screen='intro';this.scene=0;this.time=0;this.paused=true;this.boundary=false;this.reading=false;}
 get scenes(){return this.project.scenes.map(s=>({...s,cues:s.cues.map(c=>[c.zh,c.en])}));}
 get current(){return this.project.scenes[this.scene];}
 get cue(){return Math.max(0,activeCue(this.current,this.time));}
 get elapsed(){return Math.max(0,this.time-this.current.cues[this.cue].start)*1000;}
 get text(){const i=activeCue(this.current,this.time);return i<0?'':this.current.cues[i][this.lang];}
 get progress(){return Math.min(1,this.time/this.current.duration);}
 setLanguage(lang){this.lang=lang;}
 home(){this.screen='intro';this.scene=0;this.time=0;this.paused=true;this.boundary=false;}
 start(){this.jump(0);}
 jump(index){if(!Number.isInteger(index)||index<0||index>=this.project.scenes.length)return;this.screen='story';this.scene=index;this.time=0;this.paused=false;this.boundary=false;}
 pause(){this.paused=true;}
 toggle(){if(!this.boundary)this.paused=!this.paused;}
 seek(time){this.time=Math.max(0,Math.min(this.current.duration,time));this.boundary=false;}
 nextIndex(){if(this.project.id==='hongwu')return this.scene+1<this.project.scenes.length?this.scene+1:-1;return {s1:2,memory:2,s3:3,s4:4,s5:-1}[this.current.id];}
 skip(){const i=this.nextIndex();if(i<0){this.screen='ending';this.paused=true;this.boundary=false;}else this.jump(i);}
 finish(){if(this.project.id==='hongwu'){this.skip();return;}if(this.current.id==='s5'){this.screen='ending';this.paused=true;return;}
  if(this.current.id==='s3')this.skip();else{this.paused=true;this.boundary=true;}}
 tick(){/* The media controller owns the clock. */}
 snapshot(){return {screen:this.screen,scene:this.scene,time:this.time};}
 restore(s){this.screen=s?.screen==='ending'?'ending':'story';this.scene=Number.isInteger(s?.scene)?Math.max(0,Math.min(this.project.scenes.length-1,s.scene)):0;const legacy=this.project.id==='hongwu'&&s?.time===undefined&&Number.isInteger(s?.cue)?this.current.cues[Math.max(0,Math.min(this.current.cues.length-1,s.cue))]?.start:0;this.time=Math.max(0,Math.min(this.current.duration,Number(s?.time??legacy)||0));this.paused=true;this.boundary=this.project.id==='dragon'&&this.time>=this.current.duration&&this.screen==='story';}
}
