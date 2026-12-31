import {terrainHeight} from './bend-ground.mjs';
// Four driven wheels, skid steering. Local +u points forward and +v is port.
export const radius=.174, halfTrack=.31;
const halfBase=29/109;

// Wheel order is aft starboard, aft port, fore starboard, fore port.
// Each contact drives its own damped strut. Fit the three rigid body modes
// to the four reactions, leaving cross-axle twist in the springs.
export function suspension(car,dt,height=terrainHeight){
  const c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  const ride=car.ride??={heave:0,pitch:0,bank:0,
    wheels:Array.from({length:4},(_,i)=>({
      u:i<2?-halfBase:halfBase,v:i%2?halfTrack:-halfTrack,
      ground:0,travel:0,velocity:0,compression:0
    }))};
  let h=0,long=0,cross=0;
  for(const w of ride.wheels){
    w.x=car.x+w.u*c-w.v*s;
    w.z=car.z+w.u*s+w.v*c;
    // A tyre bridges narrow grooves. Sample the centre and both shoulders.
    w.ground=.5*height(w.x,w.z)+.25*(height(w.x-.07*s,w.z+.07*c)+height(w.x+.07*s,w.z-.07*c));
    w.velocity+=dt*(195*(w.ground-w.travel)-18*w.velocity);
    w.travel+=dt*w.velocity;
    h+=w.travel;long+=w.travel*w.u;cross+=w.travel*w.v;
  }
  ride.heave=h/4;
  ride.pitch=long/(4*halfBase**2);
  ride.bank=cross/(4*halfTrack**2);
  for(const w of ride.wheels){
    w.compression=w.ground-ride.heave-w.u*(ride.pitch+(car.tilt||0))-w.v*ride.bank;
  }
  return ride;
}
export function steer(car,p,dt){
  const error=Math.atan2(p.z-car.z,p.x-car.x)-car.yaw;
  const angle=Math.atan2(Math.sin(error),Math.cos(error));
  const limit=dt*3.65;
  car.turn=Math.max(-limit,Math.min(limit,angle));
  car.yaw+=car.turn;
  // Turn on the spot before entering the next collision-checked segment.
  return Math.abs(angle)<=limit;
}
export function roll(car,dt){
  const travel=car.speed*dt,diff=halfTrack*car.turn;
  car.roll[0]+=(travel+diff)/radius;
  car.roll[1]+=(travel-diff)/radius;
  car.motor=dt>0?(travel+Math.abs(diff))/dt:0;
  // Longitudinal weight transfer is additional to the terrain inclination.
  if(dt>0){
    const impulse=car.speed-(car.lastSpeed??car.speed);
    car.lastSpeed=car.speed;
    car.bounce=(car.bounce||0)+impulse*.51;
    car.tilt=car.tilt||0;
    car.bounce-=(140*car.tilt+15*car.bounce)*dt;
    car.tilt+=car.bounce*dt;
  }
  suspension(car,dt);
}

// Unknown sides are reconstructed from the original dark service panel.
// Render at the station's pixel pitch before perspective scaling.
export function roverPainter(parked){
  const sheet=document.createElement('canvas');sheet.width=178;sheet.height=186;
  const ctx=sheet.getContext('2d');
  ctx.imageSmoothingEnabled=false;
  const tau=Math.PI*2;
  let c,s,pitch,bank,heave,contact;
  function point(u,v,h){
    const spring=h>=46?heave+u*pitch+v*bank:contact;
    return [89+Math.round(u*c-v*s),171-Math.round(h+spring+.095*(u*s+v*c))];
  }
  function poly(pts,colour){
    ctx.fillStyle=colour;ctx.beginPath();
    for(const [x,y] of pts)ctx.lineTo(x,y);
    ctx.closePath();ctx.fill();
  }
  function line(a,b,width,colour){
    ctx.strokeStyle=colour;ctx.lineWidth=width;
    ctx.beginPath();ctx.moveTo(...a);ctx.lineTo(...b);ctx.stroke();
  }
  function panel(a,b,h,src){
    const [x,y]=a,[u,v]=b;
    if(x===u)return;
    ctx.save();
    ctx.transform(u-x,v-y,0,h,x,y);
    ctx.drawImage(parked,...src,0,0,1,1);
    ctx.restore();
  }
  function tire(u,v,angle){
    const side=c>0?-1:1;
    const outer=v+side*10,inner=v-side*10;
    const at=(r,a,w=outer)=>point(u+Math.sin(a)*r,w,19+Math.cos(a)*r);
    const circle=(w,r,n=24)=>Array.from({length:n},(_,i)=>at(r,tau*i/n,w));
    const lit=u*s+v*c<0;
    poly(circle(inner,19),'#171e24');
    for(let i=0;i<20;i++){
      const a=angle+tau*i/20,b=a+tau/20;
      if(Math.sin((a+b)/2)*s-.095*Math.cos((a+b)/2)>.02)continue;
      const top=Math.cos(a);
      poly([at(19,a),at(19,a,inner),at(19,b,inner),at(19,b)],
        top>.45?'#30393e':top>-.2?'#242b31':'#141923');
      const crown=top>.56?'#454d51':top>0?'#31383e':'#1c222b';
      line(at(19,a,outer-side*2),at(19,a+.10,v),2,crown);
      line(at(19,a+.10,v),at(19,a,inner+side*2),2,'#191e29');
      if(top>.22&&top<.85)line(at(19,a+.11,v),at(19,a+.15,v+side*3),2,lit?'#939e91':'#48505b');
      line(at(19,a,inner),at(19,b,inner),3,'#10151dd9');
      if(top>.15)line(at(19,a,outer),at(19,b,outer),2,lit?'#414d50':'#242931');
    }
    if(Math.abs(c)<.075)return;
    poly(circle(outer,18.8),lit?'#1a2228':'#121922');
    ctx.save();ctx.clip();
    poly(circle(outer,14),lit?'#2b3238':'#161c25');
    poly(circle(outer,11),'#0f1621');
    poly(circle(outer,8),'#323e44');
    poly(circle(outer+side*2,7),lit?'#52605f':'#39454a');
    poly(circle(outer+side*2,5),'#222e36');
    for(let i=0;i<5;i++){
      const a=angle+tau*i/5;
      line(at(7,a),at(9,a),2,i===0?'#aea887':'#566264');
      line(at(14,a),at(17,a+.12),1.6,'#191e27');
    }
    const [x,y]=at(3,angle);
    ctx.fillStyle=lit?'#b5bba9':'#687378';ctx.fillRect(x-1,y-1,3,3);
    line(at(12,-.88),at(14,-.4),2,lit?'#818d85':'#374547');
    ctx.restore();
  }
  function antenna(u,v,h){
    line(point(u,v,102),point(u,v,h),3,'#1f2931');
    line(point(u,v,103),point(u,v,113),7,'#2d3c43');
    line(point(u,v,111),point(u,v,115),4,'#495956');
    line(point(u,v,h-8),point(u,v,h),5,'#56605b');
    line(point(u,v,h-6),point(u,v,h-1),2,'#c8c0a5');
  }
  function render(g,p,car,cam){
    const k=p.scale/109;
    const yaw=car.yaw+Math.atan2(car.x-cam.x,car.z-cam.z);
    s=Math.sin(yaw);c=Math.cos(yaw);
    const ride=car.ride;
    pitch=(car.tilt||0)+(ride?.pitch||0);
    bank=ride?.bank||0;heave=109*(ride?.heave||0);
    contact=0;
    ctx.clearRect(0,0,178,186);
    const wheels=[];
    for(const u of [-29,29])for(const j of [-1,1]){
      const v=j*halfTrack*109;
      const ground=109*(ride?.wheels[wheels.length].ground||0);
      wheels.push({u,v,ground,depth:u*s+v*c,angle:car.roll[j>0?1:0]});
    }
    wheels.sort((a,b)=>b.depth-a.depth);
    for(const w of wheels){
      contact=w.ground;
      const [x,y]=point(w.u,w.v,0);
      ctx.fillStyle='#1018208a';ctx.beginPath();ctx.ellipse(x,y,17,3,0,0,tau);ctx.fill();
    }
    for(const u of [-29,29]){
      const ends=wheels.filter(w=>w.u===u).map(w=>{
        contact=w.ground;return point(u,w.v,11);
      });
      line(...ends,4,'#172126');
      line(...ends.map(([x,y])=>[x,y-2]),1,'#526060');
    }
    for(const w of wheels){
      contact=w.ground;
      const mount=point(w.u*.71,w.v*.71,52),hub=point(w.u,w.v,19);
      const reach=Math.max(1,Math.hypot(hub[0]-mount[0],hub[1]-mount[1]));
      const strut=d=>mount.map((a,i)=>a+(hub[i]-a)*d/reach);
      const piston=strut(16);
      line(mount,hub,10,'#121923');
      line(mount,hub,6,'#3a4849');
      line(mount,piston,8,'#27313a');
      line([mount[0]-2,mount[1]],[piston[0]-2,piston[1]],2,'#566361');
      line(piston,hub,3,'#84918b');
      line(strut(12),piston,9,'#1a2029');
      tire(w.u,w.v,w.angle);
    }
    contact=0;
    // +u is the full painted front. Both compartments, plug and wire stay
    // on that plane. Only the projecting dark cabinet extends past the seam.
    const side=c>0?-55:55;
    ctx.save();ctx.translate(0,-3);
    const top=(u,v,h=100)=>point(u,v,h);
    function wall(a,b,h,fill){
      const [x,y]=a,[X,Y]=b;
      poly([a,b,[X,Y+h],[x,y+h]],fill);
    }
    function lid(u,v,U,V,h,fill){
      poly([top(u,v,h),top(U,v,h),top(U,V,h),top(u,V,h)],fill);
    }
    // Stepped steel cradle sits below the box, set in from all four faces.
    const end=s<0?35:-35;
    wall(top(-34,side*.91,59),top(34,side*.91,59),12,'#111c23');
    wall(top(end,-51,59),top(end,51,59),12,'#21292e');
    panel(top(end,-51,59),top(end,51,59),11,[25,110,106,12]);
    lid(-36,-55,36,55,100,'#425254');
    lid(-33,-52,33,52,101,'#334446');
    lid(-30,13,35,53,103,'#28343c');
    line(top(-33,-52,101),top(33,-52,101),2,'#819184');
    // Recessed side covers with raised rails. No second cable or headlights.
    const a=top(-36,side),b=top(36,side);
    wall(a,b,43,'#1d2931');
    panel(top(-32,side,97),top(32,side,97),34,[105,91,27,11]);
    // Overlapping service door and recessed vent, lit from the meadow.
    const lip=side*1.035;
    wall(top(-28,side,92),top(17,side,92),27,'#15212add');
    wall(top(-27,lip,94),top(16,lip,94),25,c>0?'#495958':'#35454c');
    panel(top(-25,lip,92),top(15,lip,92),21,[102,89,33,15]);
    line(top(-26,lip,94),top(16,lip,94),2,'#74817a');
    line(top(-26,lip,70),top(16,lip,70),2,'#263238');
    line(top(9,lip,89),top(9,lip,75),5,'#202a31');
    line(top(8,lip,87),top(8,lip,81),3,'#958774');
    line(top(8,lip,88),top(8,lip,86),3,'#ccd0af');
    for(let h=87;h>=73;h-=4){
      line(top(-23,lip,h),top(-4,lip,h),2,'#19262c');
      line(top(-23,lip,h-1),top(-4,lip,h-1),1,'#556361');
    }
    line(a,b,2,'#516260');
    line(top(-33,side,62),top(33,side,62),3,'#101c24');
    for(const u of [-31,22,30]){
      line(top(u,side,98),top(u,side,62),3,'#233136');
      line(top(u-2,side,96),top(u-2,side,64),1,'#495957');
    }
    if(s<0){
      const left=top(36,-55),right=top(36,55);
      wall(left,right,43,'#2e3c40');
      panel(left,right,43,[21,68,119,42]);
      // Slightly proud right bay retains the original lip above the cable.
      wall(top(36,13,103),top(36,55,103),4,'#3c474b');
      line(top(36,-49),top(36,11),1,'#819086');
    }else{
      wall(top(-36,-55),top(-36,55),43,'#24313a');
      for(const v of [-52,2]){
        panel(top(-36,v,97),top(-36,v+50,97),35,[102,91,36,14]);
        line(top(-36,v,97),top(-36,v+50,97),2,'#475556');
      }
    }
    ctx.restore();
    antenna(19,-37,132);antenna(-13,6,142);
    const lamp=point(37,-44,79);
    g.drawImage(sheet,p.x-89*k,p.y-171*k,178*k,186*k);
    return s<0?{x:p.x+(lamp[0]-89)*k,y:p.y+(lamp[1]-174)*k}:null;
  }
  return render;
}
