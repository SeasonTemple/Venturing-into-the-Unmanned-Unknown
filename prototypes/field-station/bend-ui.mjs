import {createWalk,clamp,objects,dock,dist,bank} from './bend.mjs';
import {landscape,project,unproject} from './bend-land.mjs';
import {ambience} from './sound.mjs';

const $=id=>document.getElementById(id),canvas=$('field'),g=canvas.getContext('2d',{alpha:false,willReadFrequently:true});
const main=document.querySelector('main'),notes=$('notes'),keys=new Set();
const game=createWalk(),{s}=game,cam={x:0,z:0};
const air=ambience($('air'),new AbortController().signal);
const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
await Promise.all([$('original').decode(),$('bank').decode(),$('views')?.decode(),$('portrait')?.decode()]);
const draw=landscape(g,$('original'),$('bank'), $('views') ? {image:$('views'),portrait:$('portrait')}:undefined);
let span,viewH,left,top,prev=0,lastFrame=0,press=null,until=7;
function resize(){
  const ratio=canvas.clientWidth/canvas.clientHeight;
  viewH=ratio>16/9?1920/ratio:1080;
  span=viewH*ratio;
  left=(1920-span)/2;top=(1080-viewH)*.97;
  const factor=Math.min(1.2,devicePixelRatio*canvas.clientWidth/span);
  canvas.width=Math.round(span*factor);canvas.height=Math.round(viewH*factor);
  g.setTransform(canvas.width/span,0,0,canvas.height/viewH,-left*canvas.width/span,-top*canvas.height/viewH);
}
resize();window.addEventListener('resize',resize);
function locate(e){
  const b=canvas.getBoundingClientRect();
  return {x:left+(e.clientX-b.left)*span/b.width,y:top+(e.clientY-b.top)*viewH/b.height};
}
canvas.onpointerdown=e=>{
  if(e.button!==0||press)return;
  canvas.setPointerCapture(e.pointerId);
  press={...locate(e),start:performance.now(),id:e.pointerId};
};
canvas.onpointermove=e=>{if(press?.id===e.pointerId)Object.assign(press,locate(e))};
canvas.onpointerup=e=>{
  if(press?.id!==e.pointerId)return;
  if(performance.now()-press.start<280){
    const {x,y}=locate(e);
    const hit=objects.find(o=>{
      const p=project(o,cam);
      return p.scale>0&&Math.abs(p.x-x)<Math.max(25,.36*p.scale)
        &&y>=p.y-(o.id==='post'?1.44:.44)*p.scale&&y<=p.y+17;
    });
    if(hit)game.walk(hit,e.shiftKey);
    else if(y>510)game.walk(unproject(x,Math.max(y,696),cam),e.shiftKey);
    else if(main.classList.contains('quiet'))toggle();
  }
  press=null;
};
canvas.onpointercancel=()=>press=null;
function reset(){keys.clear();press=null;prev=0;air(0,s.time,0,0,100,false,0)}
function toggle(){main.classList.toggle('quiet')}
$('hide').onclick=toggle;
$('find').onclick=()=>game.order('search');
$('stop').onclick=()=>game.order('stay');
$('recall').onclick=()=>game.order('follow');
$('look').onclick=()=>game.inspect(false);
$('reply').onclick=()=>game.inspect(true);
$('close').onclick=()=>notes.close();
$('home').onclick=()=>{notes.close();game.walk(dock)};
function journal(){
  if(notes.open){notes.close();return}
  reset();const log=$('log');log.replaceChildren();
  for(const entry of s.log){
    const p=document.createElement('p');p.textContent=entry.who+'　/　'+entry.text;
    log.append(p);
    const obj=objects.find(o=>entry.text.startsWith(o.title));
    if(obj){
      const b=document.createElement('button');b.textContent='去看'+obj.title;
      b.onclick=()=>{game.walk(obj);notes.close()};log.append(b);
    }
  }
  notes.showModal();
}
$('diary').onclick=journal;
window.addEventListener('blur',reset);
document.addEventListener('visibilitychange',reset);
const key=e=>e.key.length===1?e.key.toLowerCase():e.key;
window.addEventListener('keydown',e=>{
  if(e.ctrlKey||e.altKey||e.metaKey)return;
  const k=key(e);
  if(k==='j'&&!e.repeat)journal();
  if(notes.open)return;
  if(k.startsWith('Arrow')||k===' ')e.preventDefault();
  keys.add(k);if(e.repeat)return;
  if(k==='r')game.order('search');
  if(k==='f')game.order('follow');
  if(k===' ')game.order('stay');
  if(k==='h'||k==='Escape'&&main.classList.contains('quiet'))toggle();
  if(k==='e')game.inspect();
});
window.addEventListener('keyup',e=>keys.delete(key(e)));
const text=(id,t)=>{if($(id).textContent!==t)$(id).textContent=t};
let lastNote;
function update(){
  const {car,me,notice}=s;
  const near=game.nearby();
  main.classList.toggle('wet',cam.x< -6);
  const weather=cam.x< -6?'阵雨':'雨后';
  text('weather',(me.soft?'轻走':'原野观测站')+'　/　'+weather);
  text('where',me.x>1.9?'檐下':me.x< -10?'西岸禁区':me.z>13?'临水旧桩':'草甸');
  $('actions').hidden=!near;
  $('reply').hidden=!(near?.id==='relay'&&game.supporting()&&s.listened&&!s.sent);
  if(near)text('look',({relay:s.sent?'查看断口':game.supporting()?s.listened?'切断接线':'听线路':s.mode==='hold'?'等车靠近':'让车靠近断线',post:'读旧桩',glass:'查看蓝光',tape:'查看封条'})[near.id]);
  const range=dist(me,car),direction=range>2?'　'+(Math.abs(car.x-me.x)>Math.abs(car.z-me.z)?car.x<me.x?'左':'右':car.z>me.z?'前':'后')+'方 '+Math.round(range)+' m':'';
  text('mode',s.plan+direction);
  for(const [id,mode] of [['find','search'],['recall','follow'],['stop','stay']]){
    const v=String(s.mode===mode);if($(id).getAttribute('aria-pressed')!==v)$(id).setAttribute('aria-pressed',v);
  }
  $('story').hidden=!notice||notice.until<s.time;
  if(notice&&notice!==lastNote){
    lastNote=notice;
    const who=document.createElement('b');who.textContent=notice.who;
    $('story').replaceChildren(who,notice.text);
  }
  if(s.time>until||near)$('tip').style.opacity='0';
}
function track(dt){
  const {me}=s;
  const wide=clamp((span-640)/1200,0,1);
  const bias=clamp((me.x+5)/7,0,1)*2.9*wide
    -clamp(1-dist(me,dock)/4,0,1)*2*clamp((1150-span)/430,0,1);
  const u=clamp(me.x-bias,-15.7,4.6+2.3*(1-wide));
  const v=clamp(me.z-11.7,-1.6,8);
  const k=still?1:1-Math.exp(-dt*5);
  cam.x+=(u-cam.x)*k;cam.z+=(v-cam.z)*k;
}
function loop(now){
  requestAnimationFrame(loop);
  if(document.hidden||notes.open){prev=0;return}
  if(now-lastFrame<25)return;
  lastFrame=now;
  const dt=prev?Math.min(1,(now-prev)/1000):0;prev=now;
  const held=(a,b)=>Number(keys.has(a)||keys.has(b));
  let dx=held('d','ArrowRight')-held('a','ArrowLeft'),dz=held('w','ArrowUp')-held('s','ArrowDown');
  let soft=keys.has('Shift');
  if(press&&now-press.start>=280){
    const p=unproject(press.x,press.y,cam),d=dist(p,s.me);
    const feet=project(s.me,cam);
    const reach=Math.hypot(press.x-feet.x,press.y-feet.y)/feet.scale;
    soft ||= reach<1.45;
    if(reach>.14&&d>0){dx=(p.x-s.me.x)/d;dz=(p.z-s.me.z)/d}
    else {s.me.path=[];dx=dz=0}
  }
  const before=s.me.contacts;
  for(let t=dt;t>1e-8;t-=.025)game.tick(Math.min(.025,t),dx,dz,soft);
  track(dt);update();draw(s,cam,still?0:s.time);
  const source=s.sent==='reply'?objects[0]:objects[1];
  const reception=s.sent==='silent'?0:clamp(1-dist(source,s.me)/8,0,1);
  const nearbyReeds=Math.max(...s.ground.reeds.map(r=>(1-r.alarm)/(1+dist(s.me,r)**2)));
  air(dt,s.time,.42+.29*Math.sin(s.time),s.me.speed,bank(s.me.x)-s.me.z,true,0,reception,{
    footfall:s.me.contacts!==before,wet:s.me.wetStep,soft:s.me.soft,nearbyReeds,
    speed:s.car.motor,range:dist(s.me,s.car),side:clamp((s.car.x-s.me.x)/5,-1,1)
  });
}
track(1);requestAnimationFrame(loop);
