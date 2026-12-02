// Editable project JSON remains the source of truth. A pre-rendered soundtrack
// is used only when its manifest matches the exact current project bytes.
export async function loadStoryProjects(preview=false){
 const manifestPromise=preview?Promise.resolve(null):fetch('playback-manifest.json?v=visitor-fast-1',{cache:preview?'no-store':'default'}).then(r=>r.ok?r.json():null).catch(()=>null);
 const projects=await Promise.all(['hongwu','dragon'].map(async id=>{const r=await fetch(`${id}-project.json?v=visitor-fast-1`,{cache:preview?'no-store':'default'});if(!r.ok)throw Error('Cannot load '+id+' project');const text=await r.text();return {project:JSON.parse(text),text};}));
 const manifest=await manifestPromise,playback={};
 if(manifest?.version===1&&crypto.subtle)for(const {project,text} of projects){const hash=[...new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode(text)))].map(x=>x.toString(16).padStart(2,'0')).join('');const entry=manifest.stories?.[project.id];if(entry?.projectSha256===hash&&project.scenes.every(s=>entry.scenes?.[s.id]?.src&&Math.abs(entry.scenes[s.id].duration-s.duration)<.001))playback[project.id]=entry;}
 return {projects:projects.map(x=>x.project),playback};
}
