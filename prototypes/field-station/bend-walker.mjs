// Fixed-camera, world-space legs, with painted materials sampled from the
// approved pose. X is screen right, Z recedes, H is height in native pixels.
import {materials} from './bend-cloth.mjs';
import {standing} from './bend-figure.mjs';

import {costume,costumePose} from './bend-costume.mjs';

const unit=102,sole=205;
const round=Math.round;
export function skeleton(me,view=0,tilt=.23){
  const q=me.gait,dx=Math.cos(q.yaw),dz=Math.sin(q.yaw);
  let bob=q.drop||0;
  const hipH=90-bob,shift=3.4*q.transfer;
  // Solve both ankles first. A long planted stride lowers the shared pelvis,
  // never lengthens one shin or slides its foot to meet the hip.
  const anchors=q.feet.map(f=>{
    const side=f.side,depth=(f.z-me.z)*unit;
    const ground=[(f.x-me.x)*unit,depth,0];
    const hip=[side*(dz*8+dx*2.2*q.twist)+dz*shift,
      side*(-dx*8+dz*2.2*q.twist)-dx*shift,hipH+.85*side*q.transfer];
    const pitch=f.pitch;
    const pivot=pitch>=0?9:-6;
    const lift=unit*f.h+Math.sin(pitch)*pivot;
    const offset=pivot*(1-Math.cos(pitch))+10*Math.sin(pitch);
    const ankle=[ground[0]+Math.cos(f.yaw)*offset,depth+Math.sin(f.yaw)*offset,lift+10*Math.cos(pitch)];
    return {hip,ankle,ground,depth,lift,f};
  });
  let lower=0;
  for(const {hip,ankle} of anchors){
    const r2=(hip[0]-ankle[0])**2+(hip[1]-ankle[1])**2;
    lower=Math.max(lower,hip[2]-ankle[2]-Math.sqrt(Math.max(0,81**2-r2)));
  }
  bob+=lower;
  const legs=anchors.map(({hip,ankle,ground,depth,lift,f})=>{
    const {side,pitch}=f;
    hip[2]-=lower;
    const delta=ankle.map((a,i)=>a-hip[i]);
    const span=Math.hypot(...delta);
    // Equal-length links. Pole lies ahead and a little outside the hip.
    const pole=[dx+side*.12*dz,dz-side*.12*dx,0];
    const dot=(pole[0]*delta[0]+pole[1]*delta[1])/(span*span);
    const normal=pole.map((a,i)=>a-dot*delta[i]);
    const bend=Math.sqrt(Math.max(0,40.5**2-span**2/4))/Math.max(.001,Math.hypot(...normal));
    const knee=hip.map((a,i)=>a+delta[i]/2+normal[i]*bend);
    const screen=([x,z,h])=>[round(80+x-view*z),round(sole-h-z*tilt*(1-h/275))];
    return {side,hip:screen(hip),knee:screen(knee),ankle:screen(ankle),
      ground:screen(ground),depth:depth+hip[1],pitch,lift,h:f.h,span,
      heading:Math.cos(f.yaw)-view*Math.sin(f.yaw)};
  }).sort((a,b)=>b.depth-a.depth);
  return {legs,bob,shift,dx,dz};
}

// Continuous trouser panels. Each row crosses one section of the leg, with
// a rounded centre line at the flexed knee and no separate kneecap sprite.
function trousers(parts){
  const maps=[1,4].map(i=>{
    const c=parts[i],g=c.getContext('2d'),p=g.getImageData(0,0,c.width,c.height).data;
    return Array.from({length:72},(_,row)=>{
      const line=[];
      for(let x=0;x<c.width;x++){
        const j=((row+106)*c.width+x)*4;
        if(p[j+3]>150)line.push([p[j],p[j+1],p[j+2]]);
      }
      return line;
    });
  });
  const canvas=document.createElement('canvas');canvas.width=160;canvas.height=226;
  const ctx=canvas.getContext('2d'),buffer=ctx.createImageData(160,226),a=buffer.data;
  return (leg,near,centre,waist,side)=>{
    a.fill(0);
    const [[hx,hy],[kx,ky],[ax,ay]]=[leg.hip,leg.knee,leg.ankle];
    const thigh=Math.max(1,ky-hy),calf=Math.max(1,ay-ky);
    const u=(kx-hx)/thigh,v=(ax-kx)/calf;
    const map=maps[leg.side===1?0:1];
    for(let y=waist-6;y<=ay+1;y++){
      const d=y-ky,t=d<0?Math.max(-1,d/thigh):d/calf;
      const joint=Math.max(0,8-Math.abs(d));
      let mid=kx+(d<0?u:v)*d+(v-u)*joint*joint/32;
      const seat=Math.max(0,Math.min(1,(waist+14-y)/19));
      mid+=seat*(hx-mid);
      const half=(d<0?7-2.7*t:7+.95*Math.sin(t*5)-.2*t)
        *Math.min(1.36,Math.hypot(1,d<0?u:v));
      const w=half+seat*(side?3:1)+(d===3||d===-3||y===ay-2 ? .45 : 0);
      const limit=(side?12:16)+Math.max(0,y-waist)**2*.12;
      const left=round(Math.max(centre-limit,mid-w)),right=round(Math.min(centre+limit,mid+w));
      const row=Math.max(0,Math.min(71,round(36+t*35)));
      const line=map[row];
      for(let x=left;x<right;x++){
        const j=4*(y*160+x);
        const edge=(x-left)/(right-left);
        const tex=line[Math.floor(edge*line.length)]||[30,40,36];
        const light=(near?1:.68)*(1-.31*seat);
        const crease=d+round(3*edge);
        const ridge=(crease===2&&edge<.65||y===ay-2&&edge>.3)?-6:
          (crease===-1&&edge<.53?7:0);
        for(let ch=0;ch<3;ch++){
          a[j+ch]=Math.min(122,tex[ch]*.75+[26,37,35][ch]*.25)*light+ridge;
        }
        a[j+3]=255;
      }
    }
    ctx.putImageData(buffer,0,0);
    return canvas;
  };
}

export function walker(hero,views){
  const parts=materials(standing(hero)),coat=costume(views,parts),panel=trousers(parts);
  const sheet=document.createElement('canvas');sheet.width=160;sheet.height=226;
  const g=sheet.getContext('2d');g.imageSmoothingEnabled=false;
  function boot(l){
    const {ground,lift,pitch,heading}=l;
    const along=Math.min(1,Math.abs(heading));
    g.save();g.translate(ground[0],ground[1]-round(lift));
    g.scale((heading>0?-1:1)*(.65+.35*along),1);
    g.translate(4*(1-along),0);
    g.rotate(-pitch*Math.min(1,.4+along));
    if(pitch>0&&l.h<.01){
      g.drawImage(parts[0],34,171,15,17,-9,-17,15,17);
      g.translate(-9,0);g.rotate(pitch);
      g.drawImage(parts[0],28,171,7,17,-6,-17,7,17);
    }else g.drawImage(parts[0],28,171,21,17,-15,-17,21,17);
    g.restore();
  }
  return (me,view=0,tilt=.23)=>{
    const q=me.gait,pose=costumePose(q,view);
    const {legs,bob,shift,dx,dz}=skeleton(me,view,tilt);
    const centre=80+round(shift*dz),waist=sole-91+round(bob);
    const lean=(3.2*q.pace*dx+1.3*q.transfer*dz-1.75*q.twist*dx)/60;
    function upper(front){
      g.save();g.translate(centre,waist);g.rotate(lean);
      coat(g,pose,q,front);g.restore();
    }
    g.clearRect(0,0,160,226);
    for(const l of legs){
      g.fillStyle='#14211f66';g.beginPath();
      g.ellipse(...l.ground,12,Math.max(.5,2.5-l.h*14),0,0,Math.PI*2);g.fill();
    }
    upper(false);
    g.fillStyle='#192320';g.beginPath();
    g.ellipse(centre,waist+2,11+5*Math.abs(dz),10,0,0,Math.PI*2);g.fill();
    for(const [i,l] of legs.entries()){
      boot(l);
      g.drawImage(panel(l,i,centre,waist,pose.body===2||pose.body===6),0,0);
    }
    upper(true);
    return sheet;
  };
}
