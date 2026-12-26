(() => {
'use strict';
const stage=document.querySelector('.stage'), canvas=stage.querySelector('canvas');
const ctx=canvas.getContext('2d');
const atlas=document.querySelector('#atlas'), leader=document.querySelector('#leader');
const small=matchMedia('(max-width:760px)');
const sections=[...document.querySelectorAll('#portfolio section')];
const groups={about:'About',projects:'Projects',research:'Research'};
// Each topic has a distinct point. Related topics share a compact region.
const topics=[
 {key:'bio',group:'about',label:'About me',point:[-.55,.15,.54]},
 {key:'princeton',group:'about',label:'Princeton',point:[-.66,.28,.48]},
 {key:'dance',group:'about',label:'Dance',point:[-.39,.30,.60]},
 {key:'tutoring',group:'about',label:'Tutoring',point:[-.68,.43,.42]},
 {key:'languages',group:'about',label:'Languages',point:[-.81,.27,.36]},
 {key:'bjj',group:'about',label:'Jiu-jitsu',point:[-.36,.06,.67]},
 {key:'skydiving',group:'about',label:'Skydiving',point:[-.57,-.09,.62]},
 {key:'baking',group:'about',label:'Baking',point:[-.76,.05,.52]},
 {key:'montauk',group:'about',label:'Montauk',point:[-.77,-.17,.47]},
 {key:'wrestling',group:'about',label:'Wrestling',point:[-.40,-.24,.57]},
 {key:'simulator',group:'projects',label:'Neural circuits',point:[.40,-.05,.66]},
 {key:'tribe',group:'projects',label:'TRIBE',point:[.63,.13,.57]},
 {key:'alzheimers',group:'projects',label:'MRI classification',point:[.64,-.21,.55]},
 {key:'microglia',group:'research',label:'Microglia',point:[-.03,.56,.48]},
 {key:'daphnia',group:'research',label:'Daphnia',point:[.23,.63,.41]}
];
const routes=new Map(topics.map(topic=>[topic.key,topic]));
const remembered={about:'bio',projects:'simulator',research:'microglia'};
const landmarks={about:[-.55,.15,.54],projects:[.48,-.05,.60],research:[.10,.59,.45]};
const cameras={overview:[-.09,.05,0,0,0,1]};
for(const [index,topic] of topics.entries()){
 const [x,y,z]=topic.point;
 const side=index%2===0?'right':'left';
 topic.slot=side;
 // Translate and rotate toward the actual point, preserving the large brain backdrop.
 cameras[topic.key]=[x*.65,-y*.45,x*.6+(side==='right'?.18:-.18),y*.65,z*.12,1.30];
 landmarks[topic.key]=topic.point;
 const card=document.getElementById(topic.key);
 card.dataset.topic=topic.key;
 const heading=card.querySelector('h3');heading.id=topic.key+'-title';
 card.setAttribute('aria-labelledby',heading.id);
}
const pinContainer=document.querySelector('.pins');
pinContainer.replaceChildren();
for(const key of [...Object.keys(groups),...routes.keys()]){
 const a=document.createElement('a');a.href='#'+key;a.dataset.pin=key;
 a.setAttribute('aria-label',routes.has(key)?'Fly to '+routes.get(key).label:groups[key]);
 const label=document.createElement('span');label.textContent=routes.has(key)?routes.get(key).label:groups[key];a.append(label);pinContainer.append(a);
}
const pins=[...pinContainer.querySelectorAll('a')];
const topicNav=document.querySelector('.topic-nav');
const flightControls=document.querySelector('.flight-controls');
const prev=document.querySelector('.flight-prev'),next=document.querySelector('.flight-next');
const motion=document.querySelector('#motion');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
atlas.classList.add('js');
let frozen=reduced.matches,stop='overview',group='',nowCam=[...cameras.overview],toCam=[...nowCam],fromCam=[...nowCam],start=0,running=0;
let manualYaw=0,manualPitch=0,drag=null;
let faceOrder=[];
const festive=(()=>{const date=new Date(),month=date.getMonth(),day=date.getDate();return month===11||month===0&&day<=5})();
const snowflakes=Array.from({length:72},()=>({
 x:Math.random(),y:Math.random(),r:.8+Math.random()*1.7,
 speed:.55+Math.random()*1.2,drift:.12+Math.random()*.35
}));
let w=0,h=0;
const clips=[...document.querySelectorAll('video')];
const visibleClips=new Set();
function syncClip(clip){
 if(stop!==clip.closest('[data-topic]').dataset.topic||document.hidden||frozen||!visibleClips.has(clip)){clip.pause();return;}
 clip.muted=true;clip.play().catch(()=>{});
}
const observer=new IntersectionObserver(entries=>{
 for(const {target,intersectionRatio} of entries){
  if(intersectionRatio>=.35)visibleClips.add(target);else visibleClips.delete(target);
  syncClip(target);
 }
},{threshold:.35});
clips.forEach(clip=>observer.observe(clip));
document.addEventListener('visibilitychange',()=>clips.forEach(syncClip));
function choose(key,source){
 if(key==='pfc')key='dance'; // Preserve links to the former PFC topic.
 if(key in groups)key=remembered[key];
 if(!routes.has(key))key='overview';
 const topic=routes.get(key),previousGroup=group;
 stop=key;group=topic?.group||'';
 if(topic)remembered[group]=key;
 atlas.dataset.stop=key;atlas.dataset.group=group;atlas.dataset.slot=topic?.slot||'';
 document.querySelector('#view-name').textContent=topic?groups[group]+' · '+topic.label:'Overview';
 for(const section of sections)section.hidden=section.id!==(topic?group:'overview');
 for(const card of document.querySelectorAll('[data-topic]'))card.hidden=card.dataset.topic!==key;
 for(const a of document.querySelectorAll('.dock a')){
  if(a.hash==='#'+(group||'overview'))a.setAttribute('aria-current','location');else a.removeAttribute('aria-current');
 }
 for(const pin of pins){
  const pinTopic=routes.get(pin.dataset.pin);
  pin.hidden=topic?!pinTopic||pinTopic.group!==group:!!pinTopic;
  if(pin.dataset.pin===key)pin.setAttribute('aria-current','location');else pin.removeAttribute('aria-current');
 }
 topicNav.hidden=flightControls.hidden=!topic;
 if(topic){
  if(group!==previousGroup){
   topicNav.replaceChildren();
   for(const item of topics.filter(t=>t.group===group)){
    const a=document.createElement('a');a.href='#'+item.key;a.textContent=item.label;topicNav.append(a);
   }
  }
  for(const a of topicNav.querySelectorAll('a')){
   if(a.hash==='#'+key){a.setAttribute('aria-current','location');a.scrollIntoView({block:'nearest',inline:'nearest',behavior:'instant'});}
   else a.removeAttribute('aria-current');
  }
  const index=topics.indexOf(topic),before=topics[index-1],after=topics[index+1];
  for(const [a,target,direction] of [[prev,before,'Previous'],[next,after,'Next']]){
   a.hidden=!target;
   if(target){a.href='#'+target.key;a.textContent=(direction==='Previous'?'← ':'')+target.label+(direction==='Next'?' →':'');a.setAttribute('aria-label',direction+': Fly to '+target.label);}
  }
  document.querySelector('.flight-count').textContent=(index+1)+' / '+topics.length;
  const card=document.getElementById(key);card.scrollTop=0;
  if(source&&(!source.closest('.topic-nav,.dock,.pins')||source.closest('.flight-controls'))){
   const title=card.querySelector('h3');title.tabIndex=-1;title.focus({preventScroll:true});
  }
 }
 clips.forEach(syncClip);
 fromCam=[...nowCam];toCam=[...cameras[key]];start=performance.now();
 if(frozen)nowCam=[...toCam];
 kick();
}
document.addEventListener('click',e=>{
 const a=e.target.closest('a[href^="#"]');if(!a||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
 const requested=a.hash.slice(1);
 if(requested!=='overview'&&!(requested in groups)&&!routes.has(requested))return;
 e.preventDefault();const key=requested in groups?remembered[requested]:requested;
 if(location.hash!=='#'+key)history.pushState(null,'','#'+key);
 choose(key,a);
});
window.addEventListener('popstate',()=>choose(location.hash.slice(1)));
window.addEventListener('hashchange',()=>choose(location.hash.slice(1)));
choose(location.hash.slice(1));
if(!ctx)return;
function setMotion(){clips.forEach(syncClip);motion.textContent=frozen?'Resume motion':'Pause motion';motion.setAttribute('aria-pressed',String(frozen));if(frozen)nowCam=[...toCam];kick();}
motion.addEventListener('click',()=>{frozen=!frozen;setMotion();});
reduced.addEventListener('change',ev=>{frozen=ev.matches;setMotion();});
stage.classList.add('ready');document.querySelector('.controls').hidden=false;pinContainer.hidden=false;setMotion();
stage.addEventListener('pointerdown',e=>{
 if(e.button!==0)return;
 e.preventDefault();stage.setPointerCapture(e.pointerId);
 drag={id:e.pointerId,x:e.clientX,y:e.clientY,yaw:manualYaw,pitch:manualPitch};
 stage.classList.add('dragging');
});
stage.addEventListener('pointermove',e=>{
 if(!drag||drag.id!==e.pointerId)return;
 e.preventDefault();
 manualYaw=drag.yaw+(e.clientX-drag.x)*.006;
 manualPitch=Math.max(-1.2,Math.min(1.2,drag.pitch+(e.clientY-drag.y)*.005));
 kick();
});
function endDrag(e){
 if(!drag||drag.id!==e.pointerId)return;
 if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
 drag=null;stage.classList.remove('dragging');
}
stage.addEventListener('pointerup',endDrag);
stage.addEventListener('pointercancel',endDrag);
const PI=Math.PI, TAU=2*PI;
const [vertices,faces]=brainMesh;
const tones=Array.from({length:64},(_,i)=>[
 'rgb('+[44+i*1.65,15+i*.62,7+i*.22].join(',')+')',
 'rgba(255,144,60,'+(.13+i*.010)+')'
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
 const [yawBase,pitchBase,tx,ty,tz,zoom]=nowCam;
 const yaw=yawBase+manualYaw,pitch=pitchBase+manualPitch,drift=frozen?0:.16*Math.sin(t/6500);
 const c=Math.cos(yaw+drift),s=Math.sin(yaw+drift),cp=Math.cos(pitch),sp=Math.sin(pitch);

 const flight=Math.max(0,Math.min(1,(zoom-1)/.30));
 const base=Math.min(w*(small.matches?.41:.265),h*(small.matches?.248:.402));
 const close=Math.min(w*(small.matches?.64:.38),h*.46);
 const scale=base+(close-base)*flight;
 const cx=w*((small.matches?.49:.677)+(.5-(small.matches?.49:.677))*flight);
 const cy=h*((small.matches?.293:.48)+(.5-(small.matches?.293:.48))*flight);
 function project(p){const a=p[0]-tx,b=p[1]-ty,d=p[2]-tz;const xx=a*c+d*s;const zz=-a*s+d*c;const yy=b*cp-zz*sp;const depth=b*sp+zz*cp;const perspective=3.7/Math.max(1.5,3.7-depth);return [cx+xx*scale*perspective,cy-yy*scale*perspective,depth];}
 ctx.clearRect(0,0,w,h);
 const screen=vertices.map(project);
 const wave=frozen?0:t*.00055;
 if(festive){
  const snowTime=frozen?0:t;
  ctx.fillStyle='rgba(255,255,255,.72)';
  for(const [i,flake] of snowflakes.entries()){
   const x=(flake.x+Math.sin(snowTime*.00016+i)*flake.drift*.03)%1;
   const y=(flake.y+snowTime*.00001*flake.speed)%1;
   ctx.beginPath();ctx.arc(x*w,y*h,flake.r,0,TAU);ctx.fill();
  }
 }
 if(!drag){
  const glow=ctx.createRadialGradient(cx,cy,0,cx,cy,scale*1.21);
  glow.addColorStop(0,'#f5702057');glow.addColorStop(1,'#f5702000');
  ctx.fillStyle=glow;ctx.fillRect(0,0,w,h);
 }
 // Draw distant facets first so the near surface hides the reverse mesh.
 const depth=faces.map(([a,b,c])=>screen[a][2]+screen[b][2]+screen[c][2]);
 const order=drag?faceOrder:faces.map((_,i)=>i).sort((a,b)=>depth[a]-depth[b]);
 if(!drag)faceOrder=order;
 ctx.lineJoin='round';
 for(const i of order){
   const [a,b,c]=faces[i],A=screen[a],B=screen[b],C=screen[c];
   const [x,y,z]=vertices[a];
   const light=Math.sin(8*x+3*Math.cos(5*y)+wave)+Math.cos(12*y+4*z-wave);
   const hot=light>1.58 && depth[i]>0;
   const level=Math.max(0,Math.min(63,Math.floor(21+depth[i]*6+y*15+light*12)));
   ctx.beginPath();ctx.moveTo(A[0],A[1]);ctx.lineTo(B[0],B[1]);ctx.lineTo(C[0],C[1]);ctx.closePath();
   ctx.fillStyle=tones[level][0];ctx.fill();
   if(!drag){
    ctx.strokeStyle=hot?'#fff0d6':tones[level][1];ctx.lineWidth=hot?1.25:.72;
    if(hot){ctx.shadowColor='#ff742b';ctx.shadowBlur=9;}
    ctx.stroke();
    if(hot)ctx.shadowBlur=0;
   }
 }
 for(const pin of pins){
   if(pin.hidden)continue;
   const [px,py]=project(landmarks[pin.dataset.pin]);
   pin.style.transform='translate('+Math.round(px)+'px,'+Math.round(py)+'px)';
 }
 leader.removeAttribute('d');
 if(stop!=='overview'){
  const [px,py]=project(landmarks[stop]);
  const glow=ctx.createRadialGradient(px,py,1,px,py,47);glow.addColorStop(0,'rgba(185,217,255,.43)');glow.addColorStop(1,'rgba(185,217,255,0)');
  ctx.fillStyle=glow;ctx.fillRect(px-47,py-47,94,94);ctx.strokeStyle='#b9d9ff';ctx.lineWidth=1;ctx.beginPath();ctx.arc(px,py,10,0,TAU);ctx.stroke();ctx.fillStyle='#edf5ff';ctx.beginPath();ctx.arc(px,py,3,0,TAU);ctx.fill();
 }
 if(!frozen&&(x<1||!document.hidden))kick();
}
function kick(){if(!running&&ctx)running=requestAnimationFrame(render);}
document.addEventListener('visibilitychange',()=>{if(!document.hidden)kick();});
})();
