import {step} from './bend-gait.mjs';
// World metres. Use the same waterline for drawing, footsteps and wheels.
export const pools=[
  {x:1.2,z:12.25,rx:.83,rz:.42},
  {x:-2.1,z:10.4,rx:.72,rz:.51},
  {x:-4.2,z:13.8,rx:1.04,rz:.49},
  {x:-9,z:15.64,rx:.95,rz:.5},
  {x:-10.5,z:16.96,rx:1.21,rz:.38},
  {x:-11.38,z:14.6,rx:1,rz:.6},
  {x:-13.6,z:15.93,rx:.66,rz:.45},
  {x:-12.7,z:13.2,rx:.69,rz:.45},
  {x:-10.1,z:11.3,rx:1.44,rz:.49},
  {x:-14.3,z:10.4,rx:1.05,rz:.7}
];
export function submerged(x,z){
  return pools.some(p=>((x-p.x)/p.rx)**2+((z-p.z)/p.rz)**2<=1);
}

// The same worn strip that suppresses tall grass in the original view.
export function verge(x,z){
  const v=584+3240/z;
  return (Math.abs(960+1200*x/z-(535+(v-801)*.99))-98-(v-798)*.48)*z/1200;
}
function smooth(t){
  t=Math.max(0,Math.min(1,t));
  return t*t*(3-2*t);
}
// Height in metres at the footprint. Hard apron, low ruts, turf and
// submerged ground blend continuously across their boundaries.
export function terrainHeight(x,z){
  const grass=smooth((verge(x,z)+.15)/.42);
  const apron=smooth((x-2.05)/.85)*smooth((z-9.4)/.6);
  const turf=.021*Math.sin(4*x+2*z)*Math.cos(5*z-x)
    +.012*Math.sin(9*x-4*z)+.009*Math.cos(8*z+3*x);
  let h=(1-grass)*(.004*Math.cos(4*x+z)-.009)+grass*(.012+turf);
  for(const p of pools){
    if(Math.abs(x-p.x)>p.rx+.3||Math.abs(z-p.z)>p.rz+.3)continue;
    const r=Math.hypot((x-p.x)/p.rx,(z-p.z)/p.rz);
    const basin=smooth((1.16-r)/.75);
    h+=( -.046-h)*basin;
  }
  return h*(1-apron);
}

// Each patch remembers the last pressure on it. The visible marks have
// separate lifetimes so the grass can stand back up before mud dries.
const cell=(x,z)=>Math.floor(x*5)+256*Math.floor(z*5);
// A damselfly holds a perch, hunts over the water, then returns. Each has
// its own response delay and target. No geometry or timing depends on camera.
function insects(reeds){
  let seed=35;
  const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
  const bugs=reeds.flatMap((home,i)=>Array.from({length:i%2?1:2},(_,j)=>{
    const x=home.x+j*.48-.23,z=home.z+.12*j;
    return {home,x,z,h:.37+j*.12,perch:{x,z,h:.37+j*.12,stem:true},
      vx:0,vz:0,vh:0,phase:'rest',until:.3+random()*4,beat:random()*7,face:j?1:-1};
  }));
  function update(time,dt,me,car){
    for(const a of bugs){
      const alarm=a.home.quietUntil>time;
      if(alarm&&a.phase!=='escape'){
        const threat=Math.hypot(me.x-a.x,me.z-a.z)<Math.hypot(car.x-a.x,car.z-a.z)?me:car;
        const side=threat.x>a.x?-1:1;
        a.phase='escape';
        a.target={x:a.x+side*(.58+random()),z:a.z+.65+random()*.6,h:.86+random()*.48};
        a.until=time+.44+random()*.52;
      }else if(time>a.until){
        const p=a.perch;
        if(a.phase==='return'){
          a.phase='rest';a.until=time+1.3+random()*4;
        }else if(a.phase==='escape'&&alarm){
          a.target.h=.48+random()*.42;a.until=time+.5+random();
        }else if(a.phase==='rest'||(a.phase==='dart'&&random()<.45)){
          a.phase='dart';a.until=time+1.25+random()*1.7;
          a.target={x:p.x+random()*1.7-.85,z:p.z+random()*.68,h:.35+random()*.35};
        }else{
          a.phase='return';a.target=p;a.until=time+1.3;
        }
      }
      const aim=a.target||a.perch;
      const k=a.phase==='escape'?9:6;
      const wind=a.phase==='rest'?0:.055*Math.sin(time*3+a.z);
      for(const key of ['x','z','h']){
        const velocity='v'+key;
        const offset=key==='h'?wind:key==='x'?wind*.45:0;
        a[velocity]+=((aim[key]+offset-a[key])*k*k-1.62*k*a[velocity])*dt;
        a[key]+=a[velocity]*dt;
      }
      if(Math.abs(a.vx)>.09)a.face=Math.sign(a.vx);
      a.beat+=dt*(a.phase==='escape'?47:32);
    }
  }
  return {bugs,update};
}
export function createGround(bank){
  const marks=[],pressed=new Map();
  const reeds=[.68,-3.8,-7.62,-10.2,-12.6].map(x=>({
    x,z:bank(x)-.28,alarm:0,quietUntil:0
  }));
  const {bugs,update}=insects(reeds);
  function contact(a,x,z,dx,dz,wheel,time){
    if(z>bank(x))return;
    const wet=submerged(x,z);
    if(!wheel)a.wetStep=wet;
    const duration=wet?1.1:wheel?32:15;
    marks.push({x,z,dx,dz,wheel,wet,time,duration});
    if(wet)return;
    const r=wheel ? .25 : .19;
    for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++){
      const u=(Math.floor(x*5)+i+.5)/5,v=(Math.floor(z*5)+j+.5)/5;
      const pressure=1-Math.hypot(u-x,v-z)/r;
      if(pressure<=0)continue;
      const key=cell(u,v),until=time+pressure*(wheel?12:4);
      if((pressed.get(key)||0)<until)pressed.set(key,until);
    }
  }
  function travel(a,fromX,fromZ,dt,wheel,time){
    const d=Math.hypot(a.x-fromX,a.z-fromZ);
    a.speed=dt>0?d/dt:0;
    if(!d){if(!wheel)step(a,0,dt);return}
    const dx=(a.x-fromX)/d,dz=(a.z-fromZ)/d;
    a.heading={x:dx,z:dz};
    a.distance+=d;
    if(!wheel){
      step(a,d,dt,foot=>{
        contact(a,foot.x,foot.z,dx,dz,false,time);
        a.contacts++;
      });
      return;
    }
    while(a.nextContact<=a.distance){
      const back=a.distance-a.nextContact;
      const x=a.x-dx*back,z=a.z-dz*back;
      const hit=offset=>contact(a,x-dz*offset,z+dx*offset,dx,dz,wheel,time);
      hit(-.31);hit(.31);
      a.contacts++;a.nextContact+=.115;
    }
  }
  function tick({time,me,car},dt){
    // A slow wheel can disturb the bank from further away than a boot.
    for(const r of reeds){
      const near=(a,range)=>a.speed>.02&&Math.hypot(a.x-r.x,a.z-r.z)<range;
      if(near(me,me.soft ? .43 : 1.42)||near(car,2.18)
        ||(car.turn&&Math.hypot(car.x-r.x,car.z-r.z)<1.65))r.quietUntil=time+3.2;
      const flee=r.quietUntil>time;
      r.alarm+=((flee?1:0)-r.alarm)*(1-Math.exp(-dt*(flee?9:.58)));
    }
    update(time,dt,me,car);
    for(let i=marks.length-1;i>=0;i--){
      if(time-marks[i].time>=marks[i].duration)marks.splice(i,1);
    }
    for(const [k,until] of pressed)if(until<=time)pressed.delete(k);
  }
  function pressure(x,z,time){
    return Math.min(1,Math.max(0,((pressed.get(cell(x,z))||0)-time)*.7));
  }
  return {marks,reeds,bugs,pressure,travel,tick};
}
