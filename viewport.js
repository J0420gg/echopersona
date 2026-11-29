// One phone composition, fitted in full inside every browser window.
const width=390,height=width*16/9;
const root=document.documentElement;
function fitPhone(){
 const availableWidth=window.innerWidth,availableHeight=window.innerHeight;
 const scale=Math.min(availableWidth/width,availableHeight/height);
 root.style.setProperty('--phone-scale',String(scale));
 root.style.setProperty('--phone-left',`${(availableWidth-width*scale)/2}px`);
 root.style.setProperty('--phone-top',`${(availableHeight-height*scale)/2}px`);
}
fitPhone();
window.addEventListener('resize',fitPhone);

