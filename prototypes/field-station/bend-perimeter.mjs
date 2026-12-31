// Disused flood-control line. Cache each depth plane at its own pixel pitch.
export function perimeter(){
  let n=553;
  const rand=()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
  const list=[];
  function layer(x,z,w,h,paint){
    const pic=document.createElement('canvas');
    pic.width=Math.round(w*30);pic.height=Math.round(h*30);
    const ctx=pic.getContext('2d');
    const sq=(x,y,a,b,c)=>{ctx.fillStyle=c;ctx.fillRect(Math.round(x),Math.round(y),a,b)};
    function line(x,y,u,v,c,d=1){
      const count=Math.max(1,Math.ceil(Math.max(Math.abs(u-x),Math.abs(v-y))));
      for(let i=0;i<=count;i++)sq(x+(u-x)*i/count,y+(v-y)*i/count,d,d,c);
    }
    function wire(x,y,u,v,sag,c){
      for(let i=0;i<=u-x;i++){
        const t=i/(u-x);sq(x+i,y+(v-y)*t+4*sag*t*(1-t),1,1,c);
      }
    }
    paint(sq,line,wire,pic.width,pic.height);
    list.push({x,z,w,h,pic,ruin:true});
  }
  // Remnants of the far industrial bank, interrupted by coppices.
  layer(-31,58,67,13,(sq,line,wire,w,h)=>{
    for(let x=10;x<w;x+=25+rand()*45){
      const y=h-9-rand()*35;
      sq(x,y,48,60,'#607d72');sq(x,y,49,4,'#647a72');
      if(rand()<.45){
        const t=y-35-rand()*115;
        sq(x+9,t,10,158,'#5b736b');sq(x+9,t,3,151,'#899580');
        sq(x+8,t,13,3,'#465d5c');sq(x+9,t+9,10,12,'#77665a');
        line(x+12,t-19,x+14,t,'#5a6863');
      }
      for(let j=0;j<5;j++)sq(x+8*j,y+6,6,5,'#425556');
    }
    for(let i=0;i<380;i++){
      const x=rand()*w,y=h-12-rand()*(40+25*Math.sin(x/101));
      for(let j=0;j<9;j++)sq(x+rand()*19,y+rand()*21,7,56,'#40584c92');
    }
    for(let i=0;i<7;i++){
      const x=86+i*232;
      line(x-15,h,x-5,h-124,'#354953',4);line(x+15,h,x+4,h-124,'#354953',4);
      for(let j=0;j<5;j++){
        const y=h-j*22,r=13-j*2;
        line(x-r,y,x+r,y-24,'#394c51',2);line(x+r,y,x-r,y-24,'#394c51');
      }
      sq(x-20,h-115,44,3,'#364953');wire(x+17,h-114,x+215,h-114,37,'#41585c');
    }
  });
  layer(-23,34,13,12,(sq,line,wire,w,h)=>{
    const dark='#202e34',mid='#394345',rim='#87715a';
    for(let j=0;j<2;j++){
      const x=145+j*80;
      line(x+(j?26:-26),h,x,109,dark,7);
      line(x+(j?26:-26),h,x,109,rim);
    }
    for(let j=0;j<4;j++){
      const r=41+j*6,y=113+j*58;
      line(184-r,y,191+r,y+58,mid,4);line(184+r,y,182-r,y+58,dark,4);
      sq(181-r,y+56,r*2+10,5,dark);
    }
    for(let j=0;j<40;j++)sq(171,122+j*6,12,1,mid);
    for(const x of [170,183])sq(x,120,2,239,dark);
    sq(129,50,116,67,dark);sq(133,49,31,65,'#53615a');
    for(let i=0;i<13;i++)sq(134+i*8,56,2,56,'#121f275e');
    sq(127,46,123,7,mid);sq(127,46,123,2,'#ae9064');
    sq(164,64,75,23,'#111c25');sq(129,66,18,15,'#1c2930');
    for(let i=0;i<5;i++)sq(163+i*17,62,3,28,'#495354');
    sq(112,112,152,7,dark);sq(112,112,152,1,rim);
    for(let j=0;j<13;j++)sq(112+12*j,96,2,17,dark);
    line(112,96,258,96,mid,2);line(246,96,268,109,dark);
    sq(152,3,3,45,dark);sq(213,19,2,28,dark);
    line(152,5,181,45,'#475459');line(152,4,130,47,mid);
    wire(30,205,147,107,43,dark);wire(244,87,355,269,65,dark);
    sq(25,284,159,80,'#374444');sq(22,282,170,9,dark);
    for(let j=0;j<4;j++)sq(34+j*33,300,26,15,'#17262a');
    sq(283,305,77,60,mid);sq(277,301,87,5,dark);
    for(let i=0;i<150;i++){
      const x=rand()*w,y=h-5-rand()*24;
      sq(x,y,2+Math.floor(rand()*4),30,'#243937');
    }
  });
  // Different heights and broken insulators leave the line visibly out of service.
  function thicket(x,z,w,h,near){
    layer(x,z,w,h,(sq,line,wire,width,height)=>{
      const dark=near?'#14212a':x< -10?'#324746':'#506445';
      const leaf=near?'#243835':x< -10?'#516452':'#70814e';
      for(let i=0;i<width/3;i++){
        const base=rand()*width,taper=Math.min(1,base/55,(width-base)/55);
        const tip=base+(rand()*25-5)*taper;
        const top=height*(1-(.28+.66*rand())*Math.sin(Math.PI*base/width));
        line(base,height,tip,top,dark,rand()<.18?3:1);
        for(let b=0;b<8;b++){
          const v=top+(height-top)*rand(),u=base+(tip-base)*(height-v)/(height-top);
          const end=u+(rand()-.5)*37*taper;
          line(u,v,end,v-13*taper,dark);
          if(rand()<.12)continue;
          const c=rand()<.6?dark:leaf;
          for(let j=0;j<13;j++)sq(end+(rand()*17-9)*taper,v+(-17+rand()*11)*taper,1+Math.floor(rand()*4),2,c);
          if(!near&&v<top+height*.3)sq(end-4,v-16*taper,5,2,x< -10?'#758260':'#a3ae62');
        }
      }
    });
  }
  thicket(-26,27,15,6,false);
  thicket(-14,29,11,3.9,false);
  thicket(-6,33,14,3.2,false);
  thicket(.8,37,8,1.75,false);
  thicket(-10,24,7,2.45,false);
  thicket(-19.7,13,6.6,6.4,true);
  thicket(-15.8,11.6,3.8,1.1,true);
  layer(-14,25,32,9,(sq,line,wire,w,h)=>{
    const ink='#222c31',steel='#40423c';
    const poles=[[23,24],[293,124],[644,72],[925,144]];
    poles.forEach(([x,y],i)=>{
      line(x,y,x+(i===1?28:-9),h,ink,7);
      line(x,y,x+(i===1?28:-9),h,'#827055',1);
      line(x-27,y+9,x+28,y+7,ink,4);
      line(x-19,y+12,x+2,y+28,steel,2);
      for(const dx of [-23,-11,19,25]){
        sq(x+dx,y+3,3,7,ink);sq(x+dx-1,y+2,5,3,'#81725a');
      }
      if(i===0||i===2){
        const [u,v]=poles[i+1];
        wire(x-22,y+2,u-22,v+2,37,ink);
        wire(x+21,y+4,u+21,v+4,49,'#343537');
      }else if(i===1){
        wire(x+21,y+5,x+91,y+125,12,ink);
        line(x+76,y+87,x+90,y+113,ink,2);
      }else{
        wire(x+3,y+8,x+29,y+92,14,steel);
        line(x+29,y+93,x+27,y+106,ink);
      }
    });
    for(let i=0;i<190;i++){
      const x=rand()*w,y=h-rand()*(15+10*Math.sin(x*.04)+10*(1-x/w));
      line(x+6,y+2,x,h,'#354435',2);
      for(let j=0;j<9;j++)sq(x+rand()*17-7,y+rand()*13,4,4,'#344534a8');
    }
  });
  function fence(x,z,width,fallen){
    layer(x,z,width,2.9,(sq,line,wire,w,h)=>{
      const iron='#202b2c',lit='#79674c';
      for(let j=0;j<w-2;j+=60){
        const y=fallen&&j+62>=w?32:11+rand()*5,lean=fallen?7:-2;
        line(j,y-6,j+lean,h,iron,3);line(j,y-6,j+lean,h,lit);
        if(j+52>w)break;
        const end=fallen&&j+122>=w?32:13;
        line(j,y,j+59,end,iron,2);wire(j,y-5,j+59,end-5,3,iron);
        for(let t=0;t<60;t+=8)sq(j+t,y-6+(end-y)*t/60,1,3,iron);
        for(let u=0;u<59;u+=4)for(let v=1;v<69;v+=4){
          if(fallen&&j+122>=w&&u+v>66)continue;
          const k=(u+v)%8===1?1:-1;
          line(j+u+lean*v/70,y+(end-y)*u/60+v,j+u+lean*v/70+4,y+(end-y)*u/60+v+4*k,'#22353795');
        }
        if(j===60&&fallen){
          sq(j+28,33,19,16,iron);sq(j+29,34,17,13,'#9e6330');
          for(let i=0;i<4;i++)line(j+30+i*4,37,j+27+i*4,43,'#463729',2);
          sq(j+31,45,10,1,'#372f27');
        }
      }
      for(let i=0;i<w;i++){
        const u=rand()*w;
        line(u,h,u+rand()*6,h-3-rand()*14,rand()<.6?'#415039':'#77683d');
      }
    });
  }
  fence(-18.8,20.5,8.1,true);fence(-10.15,20,4.1,true);
  fence(-16.4,12.3,4.1,true);
  // Surviving posts recede into the pasture. Break the silhouette with a
  // buried drain, a fallen span and reed banks on both sides of the water.
  layer(-4,20.9,11,2.25,(sq,line,wire,w,h)=>{
    const iron='#434936',edge='#ab905a';
    const posts=[[8,8],[64,32],[116,47],[202,39],[282,50]];
    for(let i=0;i<posts.length;i++){
      const [x,y]=posts[i],lean=i===2?18:3;
      line(x,y,x+lean,h,iron,3);line(x,y,x+lean,h,edge);
      if(i<2||i===3){
        const [u,v]=posts[i+1];
        wire(x,y+4,u,v+4,6,iron);wire(x,y+15,u,v+13,12,'#565739');
      }
    }
    for(let i=0;i<5;i++){
      const x=123+14*i,y=h-5-i%2*2;
      sq(x,y,13,10,'#655f48');sq(x,y,13,2,'#aea077');
    }
    for(let i=0;i<210;i++){
      const x=rand()*w,y=h-rand()*9;
      line(x,h,x+3,y,rand()<.6?'#737641':'#959449');
    }
  });
  for(const [x,z,w,height] of [[-13,19.9,6,.86],[-8.6,19.6,5,1.26],[-5,20.4,4.8,.72],[-2,21,6,.55],[1.1,21.8,7,.38]]){
    layer(x,z,w,height,(sq,line,wire,width,h)=>{
      for(let i=0;i<width*2.5;i++){
        const u=rand()*width,mound=Math.sin(Math.PI*u/width);
        const y=h-h*rand()*(.53+.17*Math.sin(u*.18))*mound;
        line(u,h,u+2,y,rand()<.6?'#535d36':'#797c3a',2);
        if(i%3===0)line(u+1,y,u+3,y-4,x< -7?'#8b7b41':'#c4aa56',1);
      }
    });
  }
  return list;
}
