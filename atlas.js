(() => {
'use strict';
const stage=document.querySelector('.stage'), canvas=stage.querySelector('canvas');
const ctx=canvas.getContext('2d');
const atlas=document.querySelector('#atlas'), leader=document.querySelector('#leader');
const pins=[...document.querySelectorAll('[data-pin]')];
const docks=[...document.querySelectorAll('.dock a'),...pins];
const small=matchMedia('(max-width:760px)');
atlas.classList.add('js');
const names={overview:'Overview',about:'About',projects:'Projects',research:'Research'};
const keys=Object.keys(names);
const cameras={overview:[-.09,.05,0,0,0,1],about:[.22,.12,-.19,.04,0,1.28],projects:[-.38,-.12,.18,.02,0,1.28],research:[.35,-.17,-.08,.16,0,1.28]};
const landmarks={about:[-.48,.04,.57],projects:[.49,-.12,.52],research:[.04,.52,.53]};
const stops=[...document.querySelectorAll('#portfolio section')];
const tabs=docks;
const motion=document.querySelector('#motion'), reset=document.querySelector('#reset');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let frozen=reduced.matches, stop='overview', nowCam=[...cameras.overview], toCam=[...nowCam], fromCam=[...nowCam], start=0, running=0;
let w=0,h=0;
const clips=[...document.querySelectorAll('#projects video')];
const visibleClips=new Set();
function syncClip(clip){
  if(stop!=='projects'||document.hidden||frozen||!visibleClips.has(clip)){
    clip.pause();
    return;
  }
  clip.muted=true;
  clip.play().catch(()=>{}); // Native controls remain available if autoplay is blocked.
}
const observer=new IntersectionObserver(entries=>{
  for(const {target,intersectionRatio} of entries){
    if(intersectionRatio>=0.35)visibleClips.add(target);
    else visibleClips.delete(target);
    syncClip(target);
  }
},{threshold:0.35});
clips.forEach(clip=>observer.observe(clip));
document.addEventListener('visibilitychange',()=>clips.forEach(syncClip));
function choose(key,source){
  if(!keys.includes(key)) key='overview';
  stop=key;clips.forEach(syncClip);atlas.dataset.stop=key;
  document.querySelector('#view-name').textContent=names[key];
  tabs.forEach(a=>{if(a.hash==='#'+key)a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');});
  stops.forEach(el=>{el.hidden=el.id!==key;});
  const panel=document.getElementById(key);panel.scrollTop=0;
  if(source && key!=='overview' && !source.closest('.dock') && !source.dataset.pin){
   const title=panel.querySelector('h2');title.setAttribute('tabindex','-1');title.focus({preventScroll:true});
  }
  fromCam=[...nowCam];toCam=[...cameras[key]];start=performance.now();
  if(frozen)nowCam=[...toCam];
  kick();

}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');if(!a||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
  const key=a.hash.slice(1);if(!keys.includes(key))return;
  e.preventDefault();if(location.hash!==a.hash)history.pushState(null,'',a.hash);
  choose(key,a);

});
window.addEventListener('popstate',()=>choose(location.hash.slice(1)));
choose(location.hash.slice(1));
if(!ctx)return;
function setMotion(){clips.forEach(syncClip);motion.textContent=frozen?'Resume motion':'Pause motion';motion.setAttribute('aria-pressed',String(frozen));if(frozen)nowCam=[...toCam];kick();}
motion.addEventListener('click',()=>{frozen=!frozen;setMotion();});
reduced.addEventListener('change',ev=>{frozen=ev.matches;setMotion();});

stage.classList.add('ready');document.querySelector('.controls').hidden=false;document.querySelector('.pins').hidden=false;setMotion();
const PI=Math.PI, TAU=2*PI;
const [vertices,faces]=brainMesh;
const tones=Array.from({length:64},(_,i)=>[
 'rgb('+[26+i*.78,21+i*.65,53+i*1.36].join(',')+')',
 'rgba(206,184,255,'+(.13+i*.010)+')'
]);
function size(){
 const b=stage.getBoundingClientRect();w=b.width;h=b.height;
 const d=Math.min(devicePixelRatio||1,2);canvas.width=Math.round(w*d);canvas.height=Math.round(h*d);ctx.setTransform(d,0,0,d,0,0);kick();
}
if(window.ResizeObserver)new ResizeObserver(size).observe(stage);else addEventListener('resize',size);
size();
function render(t){
 running=0;if(!w||!h)return;
 const x=frozen?1:Math.max(0,Math.min(1,(t-start)/1500));
 const ease=x*x*(3-2*x);
 nowCam=fromCam.map((a,i)=>a+(toCam[i]-a)*ease);
 const [yaw,pitch,tx,ty,tz,zoom]=nowCam, drift=frozen?0:.16*Math.sin(t/6500);
 const c=Math.cos(yaw+drift),s=Math.sin(yaw+drift),cp=Math.cos(pitch),sp=Math.sin(pitch);
 const focus=Math.min(1,(zoom-1)/.28);
 const scale=small.matches?Math.min(w*.41,h*(.248-.065*focus)):Math.min(w*.265,h*.402)*zoom;
 const cx=w*(small.matches?.49:.677-.358*focus);
 const cy=h*(small.matches?.293-.035*focus:.48);
 function project(p){const a=p[0]-tx,b=p[1]-ty,d=p[2]-tz;const xx=a*c+d*s;const zz=-a*s+d*c;const yy=b*cp-zz*sp;const depth=b*sp+zz*cp;const perspective=3.7/Math.max(1.5,3.7-depth);return [cx+xx*scale*perspective,cy-yy*scale*perspective,depth];}
 ctx.clearRect(0,0,w,h);
 const screen=vertices.map(project);
 const wave=frozen?0:t*.00055;
 const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,scale*1.21);
 glow.addColorStop(0,'#8961d857');glow.addColorStop(1,'#8260dd00');
 ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 // Draw distant facets first so the near surface hides the reverse mesh.
 const depth=faces.map(([a,b,c])=>screen[a][2]+screen[b][2]+screen[c][2]);
 const order=faces.map((_,i)=>i).sort((a,b)=>depth[a]-depth[b]);
 ctx.lineJoin='round';
 for(const i of order){
   const [a,b,c]=faces[i],A=screen[a],B=screen[b],C=screen[c];
   const [x,y,z]=vertices[a];
   const light=Math.sin(8*x+3*Math.cos(5*y)+wave)+Math.cos(12*y+4*z-wave);
   const hot=light>1.58 && depth[i]>0;
   const level=Math.max(0,Math.min(63,Math.floor(21+depth[i]*6+y*15+light*12)));
   ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.lineTo(C[0],C[1]);ctx.closePath();
   ctx.fillStyle=tones[level][0];ctx.fill();
   ctx.strokeStyle=hot?'#f2eaff':tones[level][1];ctx.lineWidth=hot?1.25:.72;
   if(hot){ctx.shadowColor='#c08aff';ctx.shadowBlur=9;}
   ctx.stroke();
   if(hot)ctx.shadowBlur=0;
 }
 for(const pin of pins){
   const [px,py]=project(landmarks[pin.dataset.pin]);
   pin.style.transform='translate('+Math.round(px)+'px,'+Math.round(py)+'px)';
 }
 if(stop==='overview'){leader.removeAttribute('d');}
 if(stop!=='overview'){
  const [px,py]=project(landmarks[stop]);const box=document.getElementById(stop).getBoundingClientRect();
  const endX=small.matches?Math.max(box.left+15,Math.min(box.right-15,px)):box.left;
  const endY=small.matches?box.top:Math.max(box.top+25,Math.min(box.bottom-25,py));
  const bendX=small.matches?px:(px+endX)*.5, bendY=small.matches?(py+endY)*.5:py;
  leader.setAttribute('d','M'+px+' '+py+' L'+bendX+' '+bendY+' L'+endX+' '+endY);const glow=ctx.createRadialGradient(px,py,1,px,py,47);glow.addColorStop(0,'rgba(175,250,214,.43)');glow.addColorStop(1,'rgba(175,250,214,0)');
  ctx.fillStyle=glow;ctx.fillRect(px-47,py-47,94,94);ctx.strokeStyle='#b5efd9';ctx.lineWidth=1;ctx.beginPath();ctx.arc(px,py,10,0,TAU);ctx.stroke();ctx.fillStyle='#d9ffed';ctx.beginPath();ctx.arc(px,py,3,0,TAU);ctx.fill();
 }
 if(!frozen&&(x<1||!document.hidden))kick();
}
function kick(){if(!running&&ctx)running=requestAnimationFrame(render);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick();});
})();
