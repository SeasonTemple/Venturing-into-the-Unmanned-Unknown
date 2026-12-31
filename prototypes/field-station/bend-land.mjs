import {bank,objects,clamp} from './bend.mjs';
import {pools,submerged,verge} from './bend-ground.mjs';
import {paintVehicle} from './companion.mjs';
import {roverPainter} from './bend-rover.mjs';
import {walker} from './bend-walker.mjs';
import {perimeter} from './bend-perimeter.mjs';

const horizon=584, lens=1200, height=2.7;
export function project(p,cam){
  const scale=lens/(p.z-cam.z);
  return {x:960+(p.x-cam.x)*scale,y:horizon+height*scale,scale};
}
export function unproject(x,y,cam){
  const k=height/(Math.max(y,680)-horizon);
  return {x:cam.x+(x-960)*k,z:cam.z+lens*k};
}
function surface(w,h){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d');
}
function seeded(){
  let n=897;
  return ()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
}
function patch(g,image,outline,x=0,y=0){
  g.save();g.clip(new Path2D(outline));g.drawImage(image,x,y);g.restore();
}
const offset=3200;
function terrain(hero){
  const g=surface(offset+2880,760),rand=seeded();
  g.translate(offset,-horizon);g.imageSmoothingEnabled=false;
  // Road and grass use the cover's ground plane. Fill occluded parts from
  // strips at the same depth before the actors and equipment are placed.
  g.drawImage(hero,0,0);
  const strip=(to,w,from,n,y,h)=>g.drawImage(hero,from,y,n,h,to,y,w,h);
  strip(1209,715,1050,152,584,278);
  strip(1232,72,1030,46,840,19);
  strip(1260,115,1130,82,858,28);
  strip(1652,150,1510,85,847,49);
  strip(556,45,606,50,830,51);
  strip(503,80,402,78,881,62);
  strip(556,47,473,38,943,42);
  strip(817,63,783,30,894,68);
  strip(871,110,995,91,800,121);
  strip(798,210,1005,94,930,86);
  strip(380,42,351,25,745,47);
  for(let i=0;i<13;i++){
    const w=264;
    g.save();g.translate(-i*w,0);if(!(i%2))g.scale(-1,1);else g.translate(-w,0);
    g.drawImage(hero,0,584,176,432,0,584,w,432);g.restore();
  }
  for(let x=1918;x<2880;x+=96)strip(x,96,1550,94,584,496);
  for(let x=-offset;x<0;x+=220)strip(x,220,25,200,1011,69);
  for(let x=-offset;x<2880;x+=265){
    g.drawImage(hero,195,1014,250,66,x,1078,270,266);
  }
  for(let i=0;i<9800;i++){
    g.fillStyle=rand()<.43?'#222b27a3':'#70703957';
    g.fillRect(rand()*6080-offset,1078+rand()*266,3+rand()*16,2+rand()*5);
  }
  const flickers=[];
  // Continue the channel beyond the left edge. Both shorelines live in world metres.
  for(let y=689;y<=842;y+=2){
    const z=3240/(y-584);
    let col='',from=-1360;
    const span=x=>{if(col){g.fillStyle=col;g.fillRect(from,y,x-from,2)}from=x};
    for(let u=-1360;u<1130;u+=3){
      const x=(u-960)*z/1200,b=bank(x);
      const d=z-b+.055*Math.sin(17*x)+.038*Math.sin(48*x);
      const far=(3.6+1.35*Math.sin(.85*x+1.3))*clamp((1120-u)/200,0,1);
      const wet=d>0&&d<far;
      const edge=Math.min(d,far-d);
      let c='';
      if(wet){
        const light=.45*Math.sin(x*.65)+.6*Math.sin(z*2+x*.7)+.17*Math.cos(14*x)+.4*rand();
        c=edge<.13?'#598d76':edge<.27?'#80b798':light>.73?'#c0f4da':light>.42?'#92e2c7':light>-.2?'#79d4bb':'#68beaa';
        if(rand()<.05)flickers.push({x,z,a:rand()*6,w:rand()*.44+.04});
      }
      if(c!==col){span(u);col=c}
    }
    span(1130);
  }
  for(const {x,z,w,a} of flickers){
    const p=project({x,z},{x:0,z:0});
    g.fillStyle=a<2?'#eefcda91':'#47806845';g.fillRect(p.x,p.y,w*p.scale,2);
  }
  return {map:g.canvas,flickers};
}
const houseShape='M1316 862V587L1296 581 1270 565 1258 569 1251 589H1248V625H1282V589H1263V573L1274 566 1295 584H1317V555H1312V530H1272V519H1286L1417 428H1413V419H1422L1487 354H1518V333H1534V325H1465V316H1436V301H1417V292H1432L1443 280H1465L1478 265H1515V253H1537V242H1556V258H1564V280H1552V331H1572V344H1615V350L1757 346V301H1784V347H1920V889Z';
function station(hero){
  const g=surface(710,665);g.translate(-1240,-235);
  patch(g,hero,houseShape);
  g.strokeStyle='#292e32';g.lineWidth=3;
  g.stroke(new Path2D('M1263 590V564L1275 563L1297 581L1318 582'));
  g.save();g.clip(new Path2D(houseShape));
  // Dark bay with a clear exit for the rover.
  g.drawImage(hero,1623,600,46,132,1668,734,133,126);
  g.drawImage(hero,1535,856,118,28,1662,851,141,35);
  g.fillStyle='#141d26aa';g.fillRect(1670,743,129,110);
  for(let x=1686;x<1800;x+=21){g.fillStyle='#39404a55';g.fillRect(x,748,3,97)}
  g.restore();return g.canvas;
}
function tuft(seed){
  const g=surface(48,36),r=seeded();for(let i=0;i<seed*19;i++)r();
  const tones=seed%2?['#626933','#848937','#9c9f37','#c6bb49','#f9db76']:['#485832','#637535','#919334','#acac45','#e8ce55'];
  for(let i=0;i<18;i++){
    const x=3+r()*37,h=r()*21+4,lean=r()*7-1,base=34-Math.floor(r()*8);
    for(let j=0;j<h;j+=2){
      g.fillStyle=tones[clamp(Math.floor(j/h*3+r()*1.7),0,4)];
      g.fillRect(Math.round(x+j/h*lean),base-j,2,2);
    }
    if(i%5===0){g.fillStyle=tones[4];g.fillRect(Math.round(x+lean),base-3-h,2,4)}
  }
  return g.canvas;
}
export function landscape(g,hero,bend,views){
  const car=surface(1,1).canvas;paintVehicle(car,hero);
  const rover=roverPainter(car);
  const paintWalker=walker(hero,views),house=station(hero),{map,flickers}=terrain(hero);
  const tufts=Array.from({length:9},(_,i)=>tuft(i)),random=seeded();
  const clumps=[];
  for(let i=0;i<380;i++){
    const x=random()*28-20,z=6+random()*16;
    if(z>bank(x)||x>2&&z>10||x>1&&z<10||verge(x,z)<0)continue;
    for(let j=0;j<7;j++)clumps.push({x:x+random()*.94,z:z+random()*.21,size:.11+random()*.44,a:random()*7,pic:tufts[(i+j)%9]});
  }
  for(let i=0;i<340;i++){
    const x=-19+random()*24;
    clumps.push({x,z:bank(x)-random()*.32,size:.18+random()*.4,a:random()*6,pic:tufts[i%9]});
  }
  const platform=surface(206,218);
  platform.translate(-803,-799);
  patch(platform,hero,'M932 802H940V829H945V850H940V896L965 915V935H950V953H976V1004H814V957H844V933H833V907L844 895H932V850H912V842H899V835H932Z');
  const pump=surface(95,155);pump.translate(-503,-831);
  patch(pump,hero,'M564 834H574V863H588V872H592V879H582V870H576L572 982H563V900H556V906H508V895H548L562 872Z');
  const stake=surface(54,265);stake.translate(-362,-589);
  patch(stake,bend,'M365 613L382 592 397 590 413 600V841H366Z');
  const crate=surface(72,55);crate.translate(-1277,-806);
  patch(crate,hero,'M1279 814L1293 807H1336L1348 817V858H1279Z');
  const sprites=[
    {x:3.46,z:11.78,pic:crate.canvas,w:.71,h:.54},
    {x:-.54,z:7.96,pic:platform.canvas,w:1.37,h:1.45},
    {x:-2.64,z:8.16,pic:pump.canvas,w:.64,h:1.05},
    {...objects[0],pic:stake.canvas,w:.29,h:1.37},
    ...perimeter()
  ];
  const sky=surface(2040,600);
  sky.drawImage(hero,0,0,1240,600,0,0,1240,600);
  sky.drawImage(hero,1032,0,186,600,1240,0,800,600);
  const continuation=surface(1000,600);
  continuation.drawImage(hero,20,0,953,600,0,0,1000,600);
  continuation.globalCompositeOperation='destination-in';
  const cross=continuation.createLinearGradient(0,0,195,0);
  cross.addColorStop(0,'transparent');cross.addColorStop(1,'white');
  continuation.fillStyle=cross;continuation.fillRect(0,0,1000,600);
  sky.drawImage(continuation.canvas,1040,0);
  const high=surface(1920,540);
  high.drawImage(hero,0,0);
  high.globalCompositeOperation='destination-in';
  const fade=high.createLinearGradient(0,72,0,239);
  fade.addColorStop(0,'white');fade.addColorStop(1,'transparent');
  high.fillStyle=fade;high.fillRect(0,0,1920,540);
  sky.drawImage(high.canvas,0,0);
  function plane(cam){
    const pan=cam.x*6;
    g.drawImage(sky.canvas,0,0,1920,584,-pan,0,1920,584);
    if(pan<0){g.save();g.scale(-1,1);g.drawImage(sky.canvas,0,0,-pan+1,584,pan,0,-pan+1,584);g.restore()}
    if(pan>0)g.drawImage(sky.canvas,1920,0,pan+1,584,1919-pan,0,pan+1,584);
    // Each scan line intersects a horizontal plane at a different distance.
    for(let y=horizon;y<1080;y+=2){
      const d=y+.5-horizon,k=3240/(3240+d*cam.z);
      const sy=d*k,src=offset+960+(cam.x*d/height-960)*k;
      g.drawImage(map,src,sy,1920*k,Math.max(1,2*k*k),0,y,1920,2);
    }
  }
  const rect=(x,y,w,h,color)=>{g.fillStyle=color;g.fillRect(Math.round(x),Math.round(y),Math.ceil(w),Math.ceil(h))};
  function shadow(p,size){
    g.fillStyle='#1c2a2a70';g.beginPath();g.ellipse(p.x+size*.13,p.y,size*.57,size*.115,-.04,0,Math.PI*2);g.fill();
  }
  function glow(x,y,v){
    const c=g.createRadialGradient(x,y,0,x,y,v);
    c.addColorStop(0,'#fff7b0cf');c.addColorStop(1,'#ffbc3900');g.fillStyle=c;g.fillRect(x-v,y-v,v*2,v*2);
  }
  function token(p,o,t){
    g.save();g.translate(p.x,p.y);g.scale(p.scale/95,p.scale/95);
    if(o.id==='relay'){
      rect(-16,-7,34,8,'#344942');rect(-15,-27,30,22,'#382d28');
      rect(-15,-29,24,20,'#93452a');rect(-17,-30,32,4,'#493932');
      rect(-15,-30,22,2,'#e6ae61');rect(-8,-23,15,11,'#2c3631');
      rect(-4,-20,7,2,o.free?'#423937':'#ffa064');rect(-13,-24,2,11,'#b86d3a');
      for(let j=0;j<26;j++)rect(13+j,-15+j*.53+Math.sin(j*.19)*4,2,2,'#262f28');
    }else if(o.id==='glass'){
      rect(-7,-5,16,6,'#306365');rect(-9,-7,12,6,'#7bd0c7');rect(-5,-8,7,2,'#eaffdf');
    }else{
      for(let i=0;i<9;i++)rect(-8+i*2,-i*2,4,i<6?6:3,i%3?'#fff5d5':'#dbdfb9');
    }
    const v=clamp(Math.sin(t*2.3+o.z)-.58,0,.42)*2;
    if(v>0){
      const y=o.id==='relay'?-25:-10;
      glow(0,y,28*v);rect(-13*v,y,26*v,2,'#fffeda');rect(0,y-11*v,2,22*v,'#fffeda');
    }
    g.restore();
  }
  const rain=surface(960,540);
  const puddles=[];
  for(const {x,z,rx,rz} of pools){
    for(let i=0;i<72;i++){
      const v=random()*2-1,r=rx*Math.sqrt(1-v*v),w=r*(.07+.55*random());
      puddles.push({x:x-r+random()*(2*r-w),z:z+v*rz,w,a:random()});
    }
  }
  for(const o of clumps)o.wet=submerged(o.x,o.z);
  function disturbance(s,cam,t){
    g.save();
    for(const mark of s.ground.marks){
      const age=(s.time-mark.time)/mark.duration;
      const p=project(mark,cam);
      if(p.scale<=0||p.x< -100||p.x>2020||p.y>1160)continue;
      if(mark.wet){
        if(!t)continue;
        g.globalAlpha=(1-age)*(mark.wheel?.32:.88);
        const r=p.scale*(.045+age*.35);
        for(let i=0;i<26;i++){
          const a=i*.24;
          rect(p.x+r*Math.cos(a),p.y+r*Math.sin(a)*p.scale*2.7/1200,3,2,i<13?'#eaf5df':'#385c56');
        }
        continue;
      }
      // Project each tread and sole onto the bank, including foreshortening.
      g.globalAlpha=(1-age)*.56;
      const w=mark.wheel?.074:.056,h=mark.wheel?.05:.128;
      g.beginPath();
      for(const [u,v] of [[-w,-h],[w,-h],[w,h],[-w,h]]){
        const q=project({x:mark.x+mark.dx*v-mark.dz*u,z:mark.z+mark.dz*v+mark.dx*u},cam);
        g.lineTo(Math.round(q.x),Math.round(q.y));
      }
      g.fillStyle=mark.wheel?'#42392a':'#3e3b2a';g.fill();
    }
    g.restore();
  }
  function damselfly(o,p,t){
    if(!t)return;
    const rest=o.phase==='rest',x=Math.round(p.x),y=Math.round(p.y-o.h*p.scale);
    const k=clamp(p.scale/94,.64,1.55),wing=rest?1:Math.round(3*Math.sin(o.beat));
    g.save();g.translate(x,y);g.scale(k*o.face,k);
    if(rest){
      rect(-6,-2,5,1,'#bfc695b3');
    }else{
      rect(-4,-wing-1,4,1,'#e2efd9be');
      rect(-2,-wing*.5-1,3,1,'#cceddbb3');
      rect(0,wing-1,3,1,'#e3eee89c');
    }
    rect(-5,0,6,1,'#275252');rect(0,-1,2,2,'#273c38');
    rect(-2,-1,2,1,'#80beb1');
    g.restore();
  }
  for(let i=0;i<134;i++){
    const x=random()*960,y=random()*540,r=.6+random()*1.4;
    rain.fillStyle='#c7ecf2';
    for(let j=0;j<4;j++)rain.fillRect(Math.round(x-j*r),Math.round(y+3*j*r),1,3*r);
  }
  function beacon(p,dx,dy,r){
    const x=p.x+p.scale*dx,y=p.y-p.scale*dy;
    const c=g.createRadialGradient(x,y,0,x,y,r);
    c.addColorStop(0,'#ff4c2bef');c.addColorStop(.26,'#fa230a70');c.addColorStop(1,'#cf241000');
    g.fillStyle=c;g.fillRect(x-r,y-r,r*2,r*2);
    rect(x-3,y-4,6,9,'#ff4028');rect(x-1,y-3,3,5,'#fff2c2');
  }
  function draw(s,cam,t){
    g.imageSmoothingEnabled=false;
    plane(cam);
    for(const wet of puddles){
      const p=project(wet,cam);
      if(p.x<0||p.x>1920||p.y>1080||p.scale<0)continue;
      const flash=Math.sin(t*4+wet.z+wet.a*12);
      rect(p.x,p.y,p.scale*wet.w,2+p.scale*.014,flash>.81?'#eef7dc':'#9ebcb0');
    }
    for(const a of flickers){
      const v=Math.sin(a.a+t*1.68+a.z);
      if(v<.43)continue;
      const p=project(a,cam);
      if(p.x<0||p.x>1920)continue;
      rect(p.x,p.y,p.scale*a.w*v,2,v>.91?'#fffdded5':'#ccfff488');
    }
    disturbance(s,cam,t);
    const west=clamp((1-cam.x)/15,0,1);
    const storm=west*west*(3-2*west);
    let lamp;
    const stems=s.ground.bugs.map(({perch})=>perch);
    const items=[...sprites,{x:3.17,z:11.95,house:true},s.car,s.me,...objects.slice(1),...clumps,...stems,...s.ground.bugs];
    items.sort((a,b)=>b.z-a.z);
    for(const o of items){
      if(o.z<=cam.z+.5)continue;
      const p=project(o,cam);
      if(o.house){
        const k=p.scale/100;
        const edge=p.x-38*k;
        if(edge+680*k<1920){
          g.drawImage(house,634,112,42,537,edge+675*k,p.y-508*k,1920-edge-675*k,537*k);
        }
        g.drawImage(house,edge,p.y-620*k,710*k,665*k);
        glow(p.x-12*k,p.y-239*k,45*k);
        continue;
      }
      if(o.ruin){
        const w=p.scale*o.w,h=p.scale*o.h;
        const haze=clamp((o.z-15)/38,0,1);
        g.globalAlpha=Math.min(.98,1-haze*(.85-storm*.34)-(1-storm)*.14);
        g.drawImage(o.pic,p.x-w/2,p.y-h,w,h);
        g.globalAlpha=1;continue;
      }
      if(p.x< -200||p.x>2120||p.y>1460)continue;
      if(o.perch){
        damselfly(o,p,t);
      }else if(o.stem){
        const h=p.scale*o.h,lean=h*Math.sin(o.x*4)*.21;
        g.fillStyle='#525e34';
        for(let y=0;y<h;y+=2){
          const x=Math.round(p.x+lean*(y/h)**2);
          g.fillRect(x,Math.round(p.y-h+y),2,3);
        }
        rect(p.x-1,p.y-h+1,3,7,'#78613b');
        rect(p.x-1,p.y-h+1,1,4,'#cfb770');
      }else if(o.size){
        if(o.wet)continue;
        const w=o.size*p.scale;
        const bend=Math.max(s.ground.pressure(o.x,o.z,s.time),
          1-Math.hypot(o.x-s.me.x,o.z-s.me.z)/.39,1-Math.hypot(o.x-s.car.x,o.z-s.car.z)/.65);
        const h=w*(1-.72*bend);
        const lean=t?.06*Math.sin(t*1.7+o.x+o.a*.3):0;
        g.drawImage(o.pic,p.x-w*.5+w*(lean+.16*bend),p.y-h*.7,w,h*.75);
      }else if(o.pic){
        const w=o.w*p.scale,h=o.h*p.scale;
        shadow(p,w);g.drawImage(o.pic,p.x-w/2,p.y-h,w,h);
      }else if(o===s.me){
        const person=paintWalker(o,(p.x-960)/lens,(p.y-horizon)/lens);
        const k=p.scale/102;
        shadow(p,80*k);g.drawImage(person,Math.round(p.x-80*k),Math.round(p.y-205*k),160*k,226*k);
      }else if(o===s.car){
        const k=p.scale/109;
        shadow(p,124*k);lamp=rover(g,p,o,cam);
        if(lamp&&(s.mode==='search'||s.mode==='hold'))glow(lamp.x,lamp.y,k*(13+4*Math.sin(t*4)));
      }else token(p,{...o,free:s.sent},t);
    }
    if(storm>0){
      g.save();
      g.globalCompositeOperation='multiply';
      const shade=g.createLinearGradient(0,0,0,1080);
      shade.addColorStop(0,'#344852');shade.addColorStop(.41,'#95aeb4');shade.addColorStop(.57,'#627e92');shade.addColorStop(.75,'#526981');shade.addColorStop(1,'#142337');
      g.globalAlpha=storm;g.fillStyle=shade;g.fillRect(0,0,1920,1080);
      g.globalCompositeOperation='saturation';g.globalAlpha=storm*.56;
      rect(0,0,1920,1080,'#bbbbbb');
      g.globalCompositeOperation='source-over';g.globalAlpha=storm*.18;
      rect(0,0,1920,1080,'#143a52');
      const man=project(s.me,cam),mh=man.scale*1.76;
      const pool=g.createRadialGradient(man.x,man.y-mh*.35,0,man.x,man.y-mh*.35,mh*.93);
      pool.addColorStop(0,'#efbc64');pool.addColorStop(1,'#f0db9700');
      g.globalCompositeOperation='screen';g.globalAlpha=storm*.13;g.fillStyle=pool;
      g.fillRect(man.x-mh,man.y-1.4*mh,2*mh,2*mh);
      g.globalCompositeOperation='source-over';
      for(const wet of puddles){
        const p=project(wet,cam);
        if(p.x<0||p.x>1920||p.y>1080||p.scale<0||wet.x< -14.4&&wet.z>11.6)continue;
        g.globalAlpha=storm*wet.a*.24;
        rect(p.x,p.y,p.scale*wet.w,2,'#afd7d9');
      }
      const p=project(s.car,cam),k=p.scale/109;
      if(lamp&&k>0&&k<5){
        g.globalAlpha=storm;
        glow(lamp.x,lamp.y,27*k);
        rect(lamp.x-3*k,lamp.y-2*k,6*k,4*k,'#fff9bf');
      }
      g.globalAlpha=storm*.24;
      for(let x=0;x<3;x++)for(let y=-1;y<2;y++)
        g.drawImage(rain.canvas,x*960-Math.floor(t*215%960),y*540+Math.floor(t*670%540));
      g.restore();
    }
    const tower=project({x:-23,z:34},cam);
    const answered=s.sent==='reply'&&s.time-s.signal>.85;
    if(!answered){
      beacon(tower,-.59,9.53,22);
      if(t%3.6<2.85)beacon(tower,1.03,9.53,22);
    }else{
      beacon(project(objects[0],cam),.02,1.06,34);
      beacon(project(objects[1],cam),0,.2,21);
    }
  }
  return draw;
}
