import {loadImage} from './images.js?v=20261027-scene-clock';
// Visual time is independent of the subtitle timeline. No animation owns a timer.
const vertex = `
attribute vec2 position;
varying vec2 uv;
void main(){uv=vec2(position.x*.5+.5,.5-position.y*.5);gl_Position=vec4(position,0.,1.);}`;
const fragment = `
precision highp float;
varying vec2 uv;
uniform sampler2D oldFrame;
uniform sampler2D nextFrame;
uniform float seconds;
uniform float aspect;
uniform float simple;
float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
float noise(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);}
float fbm(vec2 p){float n=0.,w=.5;for(int i=0;i<4;i++){n+=w*noise(p);p=mat2(.80,-.60,.60,.80)*p*2.04+7.13;w*=.5;}return n;}
void main(){
 vec3 a=texture2D(oldFrame,uv).rgb,b=texture2D(nextFrame,uv).rgb;
 if(simple>0.){gl_FragColor=vec4(mix(a,b,smoothstep(0.,1.,seconds/simple)),1.);return;}
 if(seconds<=2.){
   float t=clamp(seconds/2.,0.,1.);
   float luminance=dot(a,vec3(.2126,.7152,.0722));
   // Per-pixel delayed extinction: shadows disappear before illuminated porcelain/windows.
   float delay=.80*pow(luminance,.55);
   float extinction=smoothstep(delay,1.,t);
   float keep=pow(1.-extinction,1.65);
   gl_FragColor=vec4(a*keep,1.);return;
 }
 float t=clamp((seconds-2.)/3.,0.,1.);
 vec2 p=vec2(uv.x*aspect,uv.y);
 // Positive texture advection moves visible curls upward on a top-origin canvas.
 vec2 drift=vec2(.07*t,.48*t);
 vec2 warp=vec2(fbm(p*3.2+drift),fbm(p*3.8+drift+vec2(8.4,2.1)));
 float cloud=fbm(p*5.2+warp*2.7+drift*2.3);
 float fine=fbm(p*10.+warp*3.2+drift*3.);
 float front=1.20-t*1.65;
 float risen=smoothstep(front-.20,front+.22,uv.y+(cloud-.5)*.32);
 float entrance=smoothstep(0.,.22,t);
 float clearing=1.-smoothstep(.58,1.,t);
 float envelope=sin(t*3.14159265)*entrance*clearing;
 float wisps=smoothstep(.22,.69,cloud)*(.55+.45*fine)*risen;
 float smoke=wisps*envelope*.68;
 // First 800 ms belong to the mist alone. Thin areas reveal the image first.
 float revealTime=clamp((t-(.8/3.))/(1.-(.8/3.)),0.,1.);
 float localDelay=smoothstep(.2,.8,cloud)*.28;
 float reveal=smoothstep(localDelay,1.,revealTime);
 vec3 haze=vec3(.42,.47,.43);
 vec3 color=b*reveal;
 color=mix(color,haze,smoke);
 gl_FragColor=vec4(color,1.);
}`;

export class SceneVisual {
 constructor(host,image,onError=()=>{}){
  this.host=host;this.image=image;this.onError=onError;this.cache=new Map();
  this.request=0;this.requested=image.getAttribute('src');this.active=null;
  this.motion=matchMedia('(prefers-reduced-motion: reduce)');
  this.canvas=document.createElement('canvas');this.canvas.className='scene-transition';this.canvas.hidden=true;
  this.canvas.setAttribute('aria-hidden','true');host.append(this.canvas);
  this.initialized=false;
  this.canvas.addEventListener('webglcontextlost',event=>{event.preventDefault();this.finish();this.fallback()});
  new ResizeObserver(()=>{if(this.active){this.resize();this.upload();this.draw()}}).observe(host);
 }
 fallback(){this.gl=null;this.canvas.remove();this.canvas=document.createElement('canvas');this.canvas.className='scene-transition';this.canvas.hidden=true;this.canvas.setAttribute('aria-hidden','true');this.host.append(this.canvas);this.context=this.canvas.getContext('2d');this.host.dataset.renderer='fade'}
 initGL(){
  const gl=this.canvas.getContext('webgl',{alpha:false,antialias:false,depth:false,stencil:false,preserveDrawingBuffer:true});
  if(!gl)throw new Error('WebGL unavailable');
  const shader=(type,source)=>{const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));return s};
  const program=gl.createProgram();gl.attachShader(program,shader(gl.VERTEX_SHADER,vertex));gl.attachShader(program,shader(gl.FRAGMENT_SHADER,fragment));gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error('Cannot link transition');
  gl.useProgram(program);const buffer=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,buffer);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,1,-1,-1,1,-1,1,1,-1,1,1]),gl.STATIC_DRAW);
  const location=gl.getAttribLocation(program,'position');gl.enableVertexAttribArray(location);gl.vertexAttribPointer(location,2,gl.FLOAT,false,0,0);
  this.uniforms=Object.fromEntries(['oldFrame','nextFrame','seconds','aspect','simple'].map(n=>[n,gl.getUniformLocation(program,n)]));
  this.textures=[gl.createTexture(),gl.createTexture()];
  for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,this.textures[i]);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE)}
  gl.uniform1i(this.uniforms.oldFrame,0);gl.uniform1i(this.uniforms.nextFrame,1);this.gl=gl;
 }
 preload(url){return loadImage(url)}
 ensureRenderer(){if(this.initialized)return;this.initialized=true;try{this.initGL()}catch{this.fallback()}this.host.dataset.renderer=this.gl?'webgl':'fade'}
 resize(){const width=this.host.clientWidth,height=this.host.clientHeight;const ratio=Math.min(devicePixelRatio||1,1.5,Math.sqrt(1000000/(width*height)));this.canvas.width=Math.max(1,Math.round(width*ratio));this.canvas.height=Math.max(1,Math.round(height*ratio))}
 cover(source){
  const output=document.createElement('canvas');output.width=this.canvas.width;output.height=this.canvas.height;
  const ctx=output.getContext('2d');ctx.fillStyle='#111b17';ctx.fillRect(0,0,output.width,output.height);
  const width=source.naturalWidth||source.width,height=source.naturalHeight||source.height;
  if(width&&height){const scale=Math.max(output.width/width,output.height/height);const position=(source.dataset?.position||source.style?.objectPosition||(source.src?.endsWith('/scene-3.webp')?'22% 50%':'50% 50%')).split(' ');const x=parseFloat(position[0])/100,y=parseFloat(position[1]||'50')/100;const actualScale=(source.dataset?.fit||source.style?.objectFit)==='contain'?Math.min(output.width/width,output.height/height):scale;ctx.drawImage(source,(output.width-width*actualScale)*(Number.isFinite(x)?x:.5),(output.height-height*actualScale)*(Number.isFinite(y)?y:.5),width*actualScale,height*actualScale)}
  return output;
 }
 snapshot(){
  const output=document.createElement('canvas');
  output.width=Math.max(1,this.canvas.width);output.height=Math.max(1,this.canvas.height);
  if(!this.canvas.hidden)output.getContext('2d').drawImage(this.canvas,0,0);else return this.cover(this.image);
  return output;
 }
 setScene(url,animate=false,key=url,options={}){
  this.options=options;
  this.ensureRenderer();
  if(url===this.requested&&key===this.requestedKey){if(!animate){++this.request;this.setImage(url);this.finish()}return}
  this.requestedKey=key;this.requested=url;const request=++this.request;
  // Freeze the exact visible composite before resolving the next image, even on rapid skips.
  if(!this.canvas.width||this.canvas.hidden)this.resize();
  const outgoing=this.snapshot();this.active=null;
  this.preload(url).then(incoming=>{
   if(request!==this.request)return;
   this.setImage(url);incoming.dataset.position=options.position||this.image.style.objectPosition;incoming.dataset.fit=options.fit||'cover';
   if(!animate){this.finish();return}
   const simple=this.motion.matches ? .3 : !this.gl ? .6 : options.transition!==undefined&&options.transition!==5?options.transition:0;
   this.active={outgoing,incoming,elapsed:0,duration:simple?simple*1000:5000,simple};
   this.resize();this.upload();this.canvas.hidden=false;this.draw();
  }).catch(()=>{if(request===this.request){this.finish();this.onError()}});
 }
 setImage(url){this.image.style.objectPosition=this.options?.position||(url.endsWith('scene-3.webp')?'22% 50%':'50% 50%');this.image.style.objectFit=this.options?.fit||'cover';this.image.src=url;this.image.hidden=false}
 upload(){
  if(!this.gl||!this.active)return;
  const gl=this.gl;const sources=[this.cover(this.active.outgoing),this.cover(this.active.incoming)];
  for(let i=0;i<2;i++){gl.activeTexture(gl.TEXTURE0+i);gl.bindTexture(gl.TEXTURE_2D,this.textures[i]);gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,sources[i])}
 }
 draw(){
  if(!this.active)return;
  const {elapsed,simple}=this.active;
  this.host.dataset.transition=simple?'fade':elapsed<2000?'darken':'smoke';
  this.host.dataset.transitionMs=String(Math.round(elapsed));
  if(this.gl){const gl=this.gl;gl.viewport(0,0,this.canvas.width,this.canvas.height);gl.uniform1f(this.uniforms.seconds,elapsed/1000);gl.uniform1f(this.uniforms.aspect,this.canvas.width/this.canvas.height);gl.uniform1f(this.uniforms.simple,simple);gl.drawArrays(gl.TRIANGLES,0,6)}
  else if(this.context){const ctx=this.context,p=Math.min(1,elapsed/this.active.duration);ctx.globalAlpha=1;ctx.drawImage(this.cover(this.active.outgoing),0,0);ctx.globalAlpha=p*p*(3-2*p);ctx.drawImage(this.cover(this.active.incoming),0,0);ctx.globalAlpha=1}
 }
 tick(milliseconds,paused){
  if(!this.active||paused)return;
  this.active.elapsed+=Math.max(0,milliseconds);
  if(this.active.elapsed>=this.active.duration)this.finish();else this.draw();
 }
 cancelTransition(){++this.request;this.finish()}
 finish(){this.active=null;this.canvas.hidden=true;delete this.host.dataset.transition;delete this.host.dataset.transitionMs}
}
