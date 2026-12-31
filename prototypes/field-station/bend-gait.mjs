// Foot centres in world metres. One step spans two brief double-support
// intervals. The case follows the loaded shoulder with damped angular lag.
const sat=x=>Math.max(0,Math.min(1,x));
const ease=x=>x*x*(3-2*x);
const mix=(a,b,t)=>a+(b-a)*t;
const delta=(a,b)=>Math.atan2(Math.sin(b-a),Math.cos(b-a));
function approach(angle,goal,rate,dt){
  const d=delta(angle,goal);
  return angle+Math.sign(d)*Math.min(Math.abs(d)*(1-Math.exp(-20*dt)),rate*dt);
}
export function newGait(me){
  const feet=[1,-1].map(side=>({side,x:me.x-side*.12,z:me.z+side*.06,h:0,pitch:0,yaw:Math.PI}));
  return {feet,stance:0,phase:0,length:.3,yaw:Math.PI,effort:0,
    gaze:Math.PI,chest:Math.PI,transfer:0,twist:0,shoulder:0,
    swing:0,velocity:0,rest:1,pace:0};
}
function target(a,side,lead,yaw){
  const x=Math.cos(yaw),z=Math.sin(yaw);
  return {x:a.x+lead*x+side*.09*z,z:a.z+lead*z-side*.09*x};
}
export function step(a,d,dt,land){
  const q=a.gait;
  const active=d>1e-8,pace=a.soft?.44:1;
  q.pace=mix(q.pace,active?pace:0,1-Math.exp(-dt*11));
  q.effort=mix(q.effort,active?1:0,1-Math.exp(-dt*(active?15:9)));
  // Eyes find the new route first. Keep finishing the pivot after release,
  // even if a short input ended before the pelvis caught up.
  const dir=active?Math.atan2(a.heading.z,a.heading.x):q.dir??q.yaw;
  q.gaze=approach(q.gaze,dir,11,dt);
  q.chest=approach(q.chest,dir,8.4,dt);
  q.yaw=approach(q.yaw,dir,7.5,dt);
  if(active){
    const turning=q.dir!==undefined&&Math.cos(dir-q.dir)<.42;
    q.dir=dir;
    if(q.rest>0||(turning&&!q.pivot)){
      q.stance=q.feet[0].h>q.feet[1].h?1:0;
      if(q.feet.every(f=>f.h<.01)){
        const score=f=>(f.x-a.x)*Math.cos(dir)+(f.z-a.z)*Math.sin(dir);
        q.stance=score(q.feet[0])>=score(q.feet[1])?0:1;
      }
      q.phase=0;q.length=turning?.18:a.soft?.21:.30;q.rest=0;
      q.pivot=turning;
    }
    const foot=q.feet[1-q.stance],support=q.feet[q.stance];
    if(!q.phase){
      q.from={...foot};
      q.landingDir=dir;
      q.stride=q.pivot?.38:a.soft?.43:.68;
      q.lift=pace;
    }
    // Shorten a step on a sharp turn instead of dragging the planted ankle.
    const reach=Math.hypot(a.x-support.x,a.z-support.z);
    if(q.pivot){
      // Finish transferring weight even if the player reverses input
      // repeatedly. Resetting the swing every time strands the old foot.
      q.phase+=dt*(reach>.32?1.8:1);
    }else{
      q.length=Math.min(q.length,q.phase+Math.max(.04,.68-reach));
      q.phase+=d;
    }
    const t=sat(q.phase/Math.max(.01,q.length)),s=sat((t-.09)/.91);
    const stride=q.stride;
    const lead=q.pivot?.09+(1-t)*.07:q.length-q.phase+stride*.46;
    const bearing=q.pivot?q.landingDir:dir;
    const goal=target(a,foot.side,lead,bearing);
    // Clear the loaded ankle on the inside of a switchback.
    const lateral=q.pivot?.115*Math.sin(s*Math.PI)*foot.side:0;
    goal.x+=Math.sin(bearing)*lateral;goal.z-=Math.cos(bearing)*lateral;
    const w=ease(s),arc=Math.sin(Math.PI*s);
    foot.x=mix(q.from.x,goal.x,w);foot.z=mix(q.from.z,goal.z,w);
    if(q.pivot){
      // Maintain a boot-width gap on the new inside line. During a
      // crossover the swing foot may pass above the planted one.
      const rx=foot.side*Math.sin(bearing),rz=-foot.side*Math.cos(bearing);
      const gap=(foot.x-support.x)*rx+(foot.z-support.z)*rz;
      const clear=Math.min(.18,Math.max(0,.145-gap))*ease(sat((s-.42)/.5));
      foot.x+=rx*clear;foot.z+=rz*clear;
    }
    foot.yaw=approach(foot.yaw,bearing,18,dt);
    if(q.pivot)support.yaw=approach(support.yaw,q.yaw,8,dt);
    foot.pitch=mix(q.from.pitch,0,w)+q.lift*(.48*Math.sin(2*Math.PI*s)*arc-.11*w);
    foot.h=mix(q.from.h,0,sat(s*3))+q.lift*arc*(.067+.042*Math.cos(s*Math.PI));
    support.pitch=pace*(-.11*sat(1-t*6)+.32*ease(sat((t-.76)/.24)));
    support.h=0;
    if(t===1){
      foot.h=0;q.stance=1-q.stance;q.phase=0;q.length=stride;q.pivot=false;
      land(foot);
    }
  }else if(q.rest<1){
    // A halt pins the leading foot. Recover the trailing one without
    // moving the player, including when stopped by the station wall.
    if(!q.rest)q.stop=q.feet.map(f=>({...f}));
    q.rest=sat(q.rest+dt*2.9);
    for(const [i,f] of q.feet.entries()){
      // On a diagonal, settle with an open stance instead of one leg
      // hiding the other. Preserve a planted foot until its partner lands.
      const lead=Math.sin(2*dir)<-.25?-.115:.115;
      const start=q.stop[i],end=target(a,f.side,lead*f.side,dir);
      const t=i===q.stance?sat((q.rest-.58)/.42):sat(q.rest/.58);
      const w=ease(t);
      f.x=mix(start.x,end.x,w);f.z=mix(start.z,end.z,w);
      f.yaw=start.yaw+w*delta(start.yaw,dir);
      const reach=Math.hypot(end.x-start.x,end.z-start.z);
      f.h=start.h*(1-w)+Math.min(.048,.17*reach)*Math.sin(Math.PI*t);
      f.pitch=start.pitch*(1-ease(sat(q.rest*3)));
    }
  }
  const cycle=q.phase/Math.max(.01,q.length);
  const side=q.feet[q.stance].side;
  // Pelvis follows support, ribcage counter-rotates, shoulder receives
  // the landing impulse slightly later. Keep the case on the right hand.
  q.weight=side*Math.sin(Math.PI*cycle)*q.effort;
  q.transfer=mix(q.transfer,q.weight,1-Math.exp(-dt*18));
  q.twist=mix(q.twist,side*Math.cos(Math.PI*cycle)*q.pace,1-Math.exp(-dt*22));
  q.drop=(1+Math.cos(2*Math.PI*cycle))*1.9*q.pace;
  q.shoulder=mix(q.shoulder,q.drop+.95*q.transfer,1-Math.exp(-dt*16));
  const desired=q.twist*.132;
  q.velocity+=dt*(155*(desired-q.swing)-18*q.velocity);
  q.swing+=dt*q.velocity;
}
