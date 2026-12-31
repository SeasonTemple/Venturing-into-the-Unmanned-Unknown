// Clockwise as seen from above, starting toward the viewer. The two profiles
// have different occlusions. Never reflect the case, recorder or bent elbow.
const tau=Math.PI*2;
const sector=a=>(Math.round((-Math.PI/2-a)*8/tau)%8+8)%8;
const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
export function costumePose(q,view=0){
  const sight=Math.atan(view);
  const chest=q.chest+sight+.08*q.twist;
  const look=chest+Math.max(-.62,Math.min(.62,wrap(q.gaze-q.chest)));
  const arm=chest-.12*wrap(q.chest-q.yaw);
  const side=Math.sin(arm),forward=Math.cos(arm);
  // The right shoulder describes a circle, not a straight line between views.
  const grip=29*side+forward*(q.swing*34-2);
  return {body:sector(chest),head:sector(look),grip,forward,
    nod:Math.cos(look)*1.5};
}

// Horizontal waist centre, collar height, jacket hem, silhouette
// below the elbows including the belt unit, and the cuff of the loaded arm.
const views=[
  [235,80,219,'325 195 289 198 289 241 256 241 256 220 218 221 195 213 195 161 190 182 156 177',178,170],
  [671,80,219,'758 193 726 196 726 243 684 243 684 220 650 220 632 211 632 169 599 169',621,165],
  [1112,81,219,'1163 215 1123 217 1123 239 1087 239 1087 222 1066 219',null],
  [1546,80,216,'1615 176 1587 177 1587 216 1527 217 1527 242 1494 243',1597,170],
  [232,526,662,'307 624 275 625 275 654 243 662 193 659 193 690 168 690 168 643 135 629',287,622],
  [663,526,662,'714 612 701 626 702 658 659 663 628 657 628 689 610 689 611 643 579 638',702,609],
  [1105,527,662,'1148 665 1106 662 1072 660 1044 624',1094,602],
  [1551,526,662,'1625 632 1610 636 1610 684 1583 685 1583 663 1558 665 1517 653 1517 616 1476 618',1500,615],
];
const k=.46;
function piece(image,x,y,w,h,scale,path){
  const c=document.createElement('canvas');
  c.width=Math.round(w*scale);c.height=Math.round(h*scale);
  const g=c.getContext('2d');
  g.imageSmoothingQuality='high';
  g.setTransform(c.width/w,0,0,c.height/h,0,0);
  if(path){g.translate(-x,-y);g.clip(new Path2D(path));g.translate(x,y)}
  g.drawImage(image,x,y,w,h,0,0,w,h);
  const pixels=g.getImageData(0,0,c.width,c.height),p=pixels.data;
  for(let i=3;i<p.length;i+=4)p[i]=p[i]<132?0:255;
  g.putImageData(pixels,0,0);
  return c;
}

export function costume({image,portrait}={},parts){
  if(!image)return (g,pose,q,front)=>{
    if(!front)return;
    g.save();g.translate(-57,-102);
    for(const index of [6,10,11,5,7,8,9])g.drawImage(parts[index],0,0);
    g.restore();
  };
  if(image.width!==1774||image.height!==887)throw Error('Unexpected turn sheet size');
  const faces=heads(portrait,image);
  const drawings=views.map(([x,y,hem,edge,arm,elbow])=>{
    const jacket=piece(image,x-105,y,210,hem-y+32,k,
      'M'+(x-105)+' '+y+'H'+(x+105)+'L'+edge+'Z');
    return {jacket,elbow:arm?[(arm-x)*k,(elbow-hem)*k]:null};
  });
  // A rigid handle with the fingers closed around it. The cuff overlaps the
  // grip. It passes behind the hips on the far side, reappearing at the flank.
  const box=piece(image,1063,660,66,70,k,'M1081 660H1109V673H1118L1129 688V730H1063V687L1081 675Z');
  const sleeve=piece(image,1075,600,35,64,k,'M1076 610L1081 600H1103L1109 610V664H1079Z');
  return (g,p,q,front)=>{
    const {jacket,elbow}=drawings[p.body],head=faces[p.head];
    if(front){
      const neck=Math.round(63+Math.min(1.5,Math.max(-1.5,q.shoulder-(q.drop||0))));
      g.fillStyle='#432b29';
      g.fillRect(-7,-neck-8,14,12);
      g.fillStyle='#281d20';
      g.fillRect(-6,-neck-5,12,9);
      g.drawImage(jacket,-48,-neck);
      g.drawImage(head,Math.round(-head.width/2+p.nod),-neck-26);
    }
    if(front!==(p.forward>.02))return;
    const x=Math.round(p.grip),y=Math.round(-3+q.transfer*.8+q.pace+p.forward*1.8);
    if(elbow){
      // Elbow stays in its sleeve even between the discrete jacket drawings.
      const [ex,ey]=elbow;
      g.save();g.translate(ex,ey);
      g.rotate(Math.atan2(ex-x,y-ey+4));
      g.drawImage(sleeve,-6,-3,13,Math.hypot(x-ex,y-ey)+4);
      g.restore();
    }
    g.save();g.translate(x,y);
    g.rotate(.13*q.swing*p.forward+q.velocity*.024*p.forward);
    const w=Math.round(23+6*Math.abs(p.forward));
    g.drawImage(box,-Math.round(w/2),-4,w,32);
    g.restore();
  };
}

// Separate head registration keeps the chin above the high collar. Light
// comes from screen left for both profiles, even as the nose passes centre.
export function heads(portrait,image){
  if(portrait.width!==2172||portrait.height!==724)throw Error('Unexpected portrait size');
  const front=piece(portrait,210,93,350,457,.062,
    'M217 220V185L261 134L286 132V99L332 111L342 99H470L500 120V144L544 163V192L556 198V219H544V317L533 328L544 331V381L517 407V481L468 531L428 546H341L268 504L260 404L240 381V329L255 326L231 291V230Z');
  const quarter=piece(portrait,893,94,375,456,.062,
    'M896 223V196L921 169L937 145L966 136V115L994 111V98L1100 107L1113 98H1163L1184 121V144L1223 149L1256 186V208L1265 214V311L1252 317L1250 390L1224 423V458L1182 475L1176 499L1061 546H980L967 511V478L954 458L946 379L954 329L942 321V285L954 240L950 191L922 205Z');
  const profile=piece(portrait,1576,94,418,456,.061,
    'M1581 222V199L1604 184V168L1632 158V127L1672 99L1713 111L1757 99H1863L1889 127L1936 143V165L1964 178V195L1979 206V223L1990 229V312L1978 322V357L1954 414L1944 469L1895 471L1846 459L1801 489L1642 546L1629 536V503L1642 494L1631 418L1604 404V381L1631 346L1632 295L1646 223L1616 204Z');
  const rearLeft=piece(image,1502,19,82,67,.425);
  const rear=piece(image,198,467,65,63,.445);
  const rearRight=piece(image,630,465,82,67,.425);
  function opposite(view){
    const c=document.createElement('canvas');c.width=view.width;c.height=view.height;
    const g=c.getContext('2d');g.translate(c.width,0);g.scale(-1,1);g.drawImage(view,0,0);
    const px=g.getImageData(0,0,c.width,c.height),p=px.data;
    for(let j=0;j<p.length;j+=4){
      const x=j/4%c.width;
      const light=1.05-.32*x/c.width;
      for(let ch=0;ch<3;ch++)p[j+ch]*=light;
    }
    g.putImageData(px,0,0);
    return c;
  }
  return [front,quarter,profile,rearLeft,rear,rearRight,opposite(profile),opposite(quarter)];
}
