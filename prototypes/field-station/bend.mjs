import {createGround} from './bend-ground.mjs';
import {newGait} from './bend-gait.mjs';
import {steer,roll} from './bend-rover.mjs';
// Coordinates in metres. Both the river renderer and the navigator use this bank.
export const dist=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z);
export const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
export function bank(x){
  return 16.2-1.5*Math.cos((x+6)*.7)+2.3*clamp((-x-9)/4,0,1);
}
export const dock={x:2.9,z:11.7}, garage={x:7,z:10.95};
export const objects=[
  {x:-7.85,z:15.04,id:'post',hint:'铜色反光',title:'封锁线的界桩',note:'铜牌背面的字还能认出来。「撤离后，西岸不得主动应答。」'},
  {x:-12.8,z:bank(-12.8)-.51,id:'relay',hint:'断续的脉冲',title:'破网下的接线盒',note:'雨水积在断口里。盒盖上刻着和檐下一样的编号。'},
  {x:-2.15,z:8.95,id:'glass',hint:'蓝光',title:'碎掉的护目镜',note:'玻璃下面压着半张通行证。照片那一角被人撕掉了。'},
  {x:.7,z:bank(.7)-.71,id:'tape',hint:'草间白影',title:'白色封条',note:'「最后一次巡检，封闭全部电源。」签名已经泡烂。'}
];
export const block=[[-.55,7.97,.9,.5],[-2.68,8.19,.22,.24],[3.62,11.86,.42,.35],[-16,12.3,1.6,.12]];
export function free(x,z,r=.21){
  if(x< -16+r||x>7.65-r||z<7.15+r||z>bank(x)-r||x>3.52-r&&z>11.56-r)return false;
  return !block.some(([a,b,w,h])=>Math.abs(x-a)<w+r&&Math.abs(z-b)<h+r)
    && !objects.some(p=>p.id==='post'&&Math.hypot(x-p.x,z-p.z)<.15+r);
}
function clear(a,b,r,open=free){
  const n=Math.ceil(dist(a,b)*12);
  for(let i=1;i<=n;i++)if(!open(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n,r))return false;
  return true;
}
// Flood reachable ground, then smooth only over unobstructed segments.
export function route(a,b,r=.21,avoid=null){
  const open=(x,z)=>free(x,z,r)&&(!avoid||Math.hypot(x-avoid.x,z-avoid.z)>.73);
  if(open(b.x,b.z)&&clear(a,b,r,open))return [{x:b.x,z:b.z}];
  const queue=[{x:a.x,z:a.z}],seen=new Set();
  let best=queue[0];
  for(let i=0;i<queue.length;i++){
    const p=queue[i];
    if(dist(p,b)<dist(best,b))best=p;
    if(dist(best,b)<.18)break;
    for(const [u,v] of [[0,1],[1,0],[-1,0],[0,-1]]){
      const x=p.x+u*.25,z=p.z+v*.25,k=Math.round(x*4)+128*Math.round(z*4);
      if(seen.has(k)||!open(x,z))continue;
      seen.add(k);queue.push({x,z,prev:p});
    }
  }
  const path=[];
  while(best.prev){
    path.unshift({x:best.x,z:best.z});
    let near=best.prev;
    while(near.prev&&clear(best,near.prev,r,open))near=near.prev;
    best=near;
  }
  return path;
}
export function chooseSignal(samples,partner){
  return samples.slice().sort((a,b)=>score(b)-score(a))[0];
  function score(p){return p.strength-(dist(p,partner)<3?4:0)}
}
const frontier=[{x:1,z:11},{x:-4.8,z:12},{x:-10,z:13},{x:-13,z:17}];
export function createWalk(){
  const actor=(at,nextContact)=>({...at,path:[],speed:0,distance:0,contacts:0,nextContact});
  const me=actor(dock,.28),car=actor(garage,.06),ground=createGround(bank);
  me.gait=newGait(me);
  // Match the bay's two front compartments before pivoting onto the first route.
  Object.assign(car,{yaw:-Math.PI/2-.24-Math.atan2(garage.x,garage.z),turn:0,roll:[0,0],motor:0});
  const s={me,car,ground,time:0,mode:'ready',plan:'在檐下等你',seen:new Set(),checked:new Set(),log:[],
    studied:new Set(),pause:0,sent:false,signal:null,aim:null,notice:null};
  const tell=(who,text,keep=false)=>{
    s.notice={who,text,until:s.time+5};
    if(keep)s.log.unshift({who,text});
  };
  function order(mode){
    s.mode=mode;s.pause=0;s.aim=null;car.path=[];
    s.plan={search:'寻找线索',follow:'跟随',stay:'已停车',hold:'接近断线'}[mode];
    if(mode==='hold'){
      const p=objects[1];
      s.checked.add(p.id);
      const candidates=[[-.71,-.58],[.76,-.45],[-.08,-.91],[.73,.23]];
      const spots=candidates.map(([x,z])=>({x:p.x+x,z:p.z+z}));
      const goal=spots.find(q=>dist(q,me)>.95&&free(q.x,q.z,.35));
      car.path=route(car,goal||p,.35,me);
    }
    if(mode==='search')tell('四轮车','有动静我会停下来。');
    if(mode==='stay'){car.speed=car.turn=car.motor=0;tell('四轮车','我停在这里。')}
    if(mode==='follow'&&s.notice?.text==='我停在这里。')s.notice=null;
  }
  function walk(p,soft=false){
    const site=objects.find(o=>dist(p,o)<.76);
    if(site)p={x:site.x+.88,z:site.z-.36};
    me.path=route(me,p);
    me.softRoute=soft;
    s.destination=me.path.at(-1);
  }
  const nearby=()=>objects.find(p=>dist(p,me)<1.46);
  const supporting=()=>dist(car,objects[1])<1.22&&s.mode==='hold'&&!car.path.length;
  function inspect(answer=false){
    const p=nearby(); if(!p)return;
    me.path=[];s.destination=null;
    if(p.id==='relay'&&!s.sent){
      if(!supporting()){
        if(s.mode==='hold')return;
        order('hold');tell('我','让车靠近接线盒，先别通电。');return;
      }
      if(!s.listened){
        s.listened=true;
        tell('四轮车','对岸一直在呼叫我们的编号。回一声，就会暴露位置。',true);return;
      }
      s.sent=answer?'reply':'silent';s.signal=s.time;order('follow');
      tell('四轮车',answer?'它收到了。刚才亮起来的那盏灯，在我们这一侧。':'已切断接线。对岸还在呼叫。',true);
      return;
    }
    tell('我',p.note,!s.studied.has(p.id));s.studied.add(p.id);
  }
  function samples(){
    return objects.flatMap(p=>{
      const d=dist(p,car);
      if(s.checked.has(p.id)||s.studied.has(p.id)||d>6.7)return [];
      // No id or verified observation is passed to the decision function.
      return [{x:p.x,z:p.z,hint:p.hint,strength:1-d/7+(p.hint==='断续的脉冲'?.28:0)}];
    });
  }
  function plan(){
    if(s.mode==='ready'){
      if(dist(me,dock)<.6)return;
      order('follow');
    }
    if(s.mode==='follow'){
      if(dist(car,me)>1.9||(car.path.length&&dist(car,me)>1.32)){
        const ratio=1.25/dist(car,me);
        car.path=route(car,{x:me.x+(car.x-me.x)*ratio,z:me.z+(car.z-me.z)*ratio},.35);
      }else car.path=[];
      return;
    }
    if(s.mode==='hold'){
      if(supporting())s.plan='断线旁待命';
      else if(!car.path.length)order('hold');
      return;
    }
    if(s.mode!=='search')return;
    const arrival=objects.find(p=>dist(car,p)<.86&&!s.checked.has(p.id)&&!s.studied.has(p.id));
    if(arrival){
      s.checked.add(arrival.id);car.path=[];s.aim=null;
      const report={relay:'电缆已断，仍有脉冲。我停在网外。',post:'桩背面有字。',glass:'蓝光来自镜片，未找到佩戴者。',tape:'这段封条是从配电箱上扯下来的。'};
      tell('四轮车',arrival.title+' · '+report[arrival.id],true);
      s.last=arrival;
      if(arrival.id==='relay'&&!s.sent){order('hold');return}
      s.pause=s.time+3;s.plan='停下核对';return;
    }
    if(s.pause>s.time)return;
    const pick=chooseSignal(samples(),s.destination||me);
    for(const p of frontier)if(dist(car,p)<1)s.seen.add(p);
    const target=pick||frontier.filter(p=>!s.seen.has(p)).sort((a,b)=>dist(car,a)-dist(car,b))[0];
    if(!target){
      order('follow');tell('四轮车','这片河岸查过了。我回来找你。');return;
    }
    if(!s.aim||dist(target,s.aim)>.1||!car.path.length){
      s.aim=target;s.plan=pick?'追踪'+pick.hint:'沿岸探路';
      car.path=route(car,target,.35);
    }
  }
  function advance(a,dt,v,other){
    const p=a.path[0];if(!p)return;
    const d=dist(p,a)||.001,f=Math.min(1,dt*v/d);
    const x=a.x+(p.x-a.x)*f,z=a.z+(p.z-a.z)*f;
    if(other&&Math.hypot(x-other.x,z-other.z)<.73&&dist(a,other)>Math.hypot(x-other.x,z-other.z)){
      a.path=route(a,a.path.at(-1),.35,other);
      return;
    }
    a.x=x;a.z=z;if(f===1)a.path.shift();
  }
  function drive(dt){
    car.turn=0;
    const p=car.path[0];if(!p)return;
    const d=dist(car,p);
    if(d<.00001){car.path.shift();return}
    if(!steer(car,p,dt))return;
    const max=s.mode==='follow'?2.7:1.53;
    // Brake for a waypoint or a change of heading. Explicit stop still wins.
    const searching=s.mode==='search'&&s.aim?.hint&&car.path.length===1;
    const approach=searching?Math.min(d,Math.max(0,dist(car,s.aim)-.68)):d;
    const limit=Math.min(max,Math.sqrt(2*4.2*approach));
    const speed=Math.min(limit,car.speed+dt*3.8);
    advance(car,dt,speed,me);
  }
  let next=0,oldMode='';
  function tick(dt,dx=0,dz=0,soft=false){
    s.time+=dt;
    const x=me.x,z=me.z,cx=car.x,cz=car.z;
    me.soft=soft||!!(!dx&&!dz&&me.path.length&&me.softRoute);
    const aim=me.path[0];
    const dir=dx||dz?Math.atan2(dz,dx):aim?Math.atan2(aim.z-z,aim.x-x):me.gait.yaw;
    const alignment=Math.cos(dir-me.gait.yaw);
    // Take a short inside step instead of travelling at full speed backwards.
    const speed=Math.min(me.soft ? .65 : 1.9,.42+1.48*clamp(.4+.85*alignment,0,1),me.speed+dt*15);
    if(dx||dz){
      me.path=[];const d=dt*speed/Math.max(1,Math.hypot(dx,dz));
      if(free(me.x+d*dx,me.z))me.x+=d*dx;
      if(free(me.x,me.z+d*dz))me.z+=d*dz;
      // Keep the intended pace parallel to a wall when one axis is blocked.
      if(dx&&dz){
        const along=Math.min(1,Math.hypot(dx,dz))*speed*dt;
        if(me.x===x&&me.z!==z&&free(x,z+Math.sign(dz)*along))me.z=z+Math.sign(dz)*along;
        if(me.z===z&&me.x!==x&&free(x+Math.sign(dx)*along,z))me.x=x+Math.sign(dx)*along;
      }
    }else advance(me,dt,speed);
    ground.travel(me,x,z,dt,false,s.time);
    if(!me.path.length)s.destination=null;
    if(s.time>=next||oldMode!==s.mode){
      plan();oldMode=s.mode;next=s.time+.26;
    }
    drive(dt);
    ground.travel(car,cx,cz,dt,true,s.time);
    roll(car,dt);
    ground.tick(s,dt);
  }
  return {s,order,walk,nearby,inspect,supporting,tick};
}
