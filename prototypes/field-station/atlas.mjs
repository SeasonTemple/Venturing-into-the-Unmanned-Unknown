// Hand-placed landmarks on a deterministic, layered pixel map. Grid cells
// are six paint pixels wide. Neither the paint nor the labels decide access.
export function paintAtlas(canvas,{river,places,W,H},facts,visits,day){
  const g=canvas.getContext('2d'),w=W*6,h=H*6;
  canvas.width=w;canvas.height=h;
  let seed=day.seed;
  const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const pick=a=>a[Math.floor(random()*a.length)];
  const box=(x,y,b,d,c)=>{g.fillStyle=c;g.fillRect(Math.floor(x),Math.floor(y),Math.ceil(b),Math.ceil(d))};
  const oval=(x,y,a,b,c)=>{
    for(let i=-b;i<=b;i++){
      const r=Math.round(a*Math.sqrt(1-i*i/(b*b)));
      box(x-r,y+i,2*r+1,1,c);
    }
  };
  const {sin,cos,abs}=Math;
  const meadow=[
    ['#527951','#679359','#88a34f','#9db557','#b2bf5b','#c5c966','#d3cc73','#ded881'],
    ['#826338','#a17b43','#b39049','#d0a450','#dfb153','#edc268','#ebcd7c','#fbe094'],
    ['#467273','#638878','#79a182','#8db28e','#9fbe8b','#adca91','#bed7ab','#d9dfad']
  ][day.season];
  const grass=(x,y)=>3.6+sin(x/49+y/53)+.64*sin(y/17-x/49)+.42*sin(x/14+y/9)+.25*sin(x/6-y/7)+.36*cos(y/8);
  const blade=(x,y,c)=>{
    box(x,y,4,1,c);box(x+1,y-2,1,2,c);box(x+3,y-1,1,1,c);
  };
  for(let y=0;y<h;y++)for(let x=0;x<w;x+=3){
    const a=Math.max(0,Math.min(7,Math.floor(grass(x,y)+random()*.9)));
    box(x,y,3,1,meadow[a]);
    if(random()<.066)box(x,y,2+random()*6,1,meadow[Math.min(7,a+1)]);
  }
  for(let i=0;i<4100;i++){
    const x=random()*w,y=random()*h;
    blade(x,y,pick(['#58793955','#fafa9b66','#71944988','#fff2a577']));
    if(random()<.09)box(x,y-3,2,2,pick(['#fff7cf','#efb45e','#fff3ad']));
  }
  const paths=[
    [[0,46],[14,44],[31,46],[37,53],[43,60],[57,61],[69,57],[80,54],[92,58],[104,62],[120,58]],
    [[14,44],[18,34],[13,21],[23,15],[36,12],[40,0]],
    [[13,21],[27,25],[34,32],[37,53]],
    [[69,57],[74,41],[80,32],[94,25],[102,14],[115,0]],
    [[80,32],[99,41],[104,62]],
  ];
  function line(points,r,c){
    g.beginPath();
    for(let i=0;i<points.length;i++){
      const [x,y]=points[i], [nx,ny]=points[i+1]??points[i];
      if(!i)g.moveTo(x*6,y*6);
      else g.quadraticCurveTo(x*6,y*6,(x+nx)*3,(y+ny)*3);
    }
    g.lineWidth=r;g.strokeStyle=c;g.stroke();
  }
  paths.forEach(p=>{line(p,10,'#7c894766');line(p,7,'#ded18c');line(p,3,'#ecdf9f')});
  // Seasonal wildflowers, hay windrows and peat meadows. Low growth
  // is traversable. The river is the only hard boundary.
  for(let i=0;i<42;i++){
    const x=random()*w,y=random()*h;
    const hue=['#f2ede4','#ffe3a3','#c5d9f0'][day.season];
    for(let j=0;j<24;j++){
      const u=x+random()*40,v=y+random()*14;
      blade(u,v,'#4f743756');box(u,v-2,2,2,j%3?hue:'#fa9863');
    }
  }
  if(day.season===1){
    for(let j=0;j<10;j++)for(let i=0;i<35;i++)box(5+i*3,315+j*4-i*.43,3,1,'#96633477');
    for(const [x,y] of [[42,324],[80,302],[60,330],[106,322]]){
      oval(x+3,y+1,9,4,'#956531');box(x-6,y-9,12,10,'#c18038');
      oval(x,y-9,6,3,'#f7da76');box(x,y-10,2,10,'#804328');
    }
  }
  const edge=y=>river(y/6)*6;
  for(let y=0;y<h;y++){
    const x=edge(y),r=20+sin(y*.053)*4+random()*2;
    for(const [n,c] of [[10,'#648454'],[6,'#3e765b'],[3,'#35675a'],[1,'#e3e2a6'],[0,'#81cfac'],[-3,'#54b8a6'],[-8,'#3fa5a0']])
      box(x-r-n,y,(r+n)*2,1,c);
    for(let i=0;i<3;i++)box(x+(random()-.5)*r*1.66,y,random()*7+1,1,pick(['#afebc9','#c9f2d0','#68c5b0','#3c9e99']));
    for(const s of [-1,1])if(random()<.6)blade(x+s*(r+5+random()*7),y,pick(['#366450','#c9ca63','#8eaf57']));
  }
  function rock(x,y,s){
    oval(x,y,s+2,3,'#253d365c');oval(x,y-2,s,4,'#505d50');
    oval(x-1,y-4,s-1,3,'#8f9376');box(x-s+2,y-6,s,2,'#d3c797');
  }
  for(let i=0;i<100;i++){
    const x=random()*w,y=random()*h;
    if(abs(x-edge(y))>45)rock(x,y,2+Math.floor(random()*4));
  }
  for(let i=0;i<58;i++)rock(edge(366)+(random()-.5)*58,363+random()*11,2+Math.floor(random()*3));
  for(let i=-6;i<=6;i++){
    const x=edge(234)+i*5;box(x-2,230,5,8,'#586853');box(x-2,229,4,6,'#c3b97e');
    box(x-2,230,3,1,'#839055');blade(edge(114)+i*4,114+random()*9,'#aeac55');
  }
  for(let i=0;i<6;i++)box(edge(114)-28,111+i,58,1,pick(['#6d8359','#91a660','#76955b']));
  if(day.season===1){
    for(const dy of [0,5])box(edge(114)-30,114+dy,60,2,'#eac876');
  }
  if(facts.rope){
    box(edge(114)-34,108,68,2,'#fff1b8');
    for(const dx of [-32,32])box(edge(114)+dx,103,3,15,'#633d21');
  }
  if(facts.bridge){
    const x=edge(168);
    box(x-31,163,63,14,'#473c32');
    for(let i=-30;i<=30;i+=4){box(x+i,162,3,12,'#b5834e');box(x+i,162,1,11,'#f8d68e')}
    for(const n of [-29,29])box(x+n,158,3,16,'#654c38');
  }
  function tree(x,y,r){
    oval(x+4,y+1,r,4,'#2f523d70');box(x-1,y-10,3,11,'#504e34');
    for(const [dx,dy,k,c] of [[0,-1,1,'#244e42'],[0,-1.32,.92,'#33654b'],[-.26,-1.62,.73,'#548447'],[.3,-1.55,.52,'#759d45'],[-.24,-1.95,.47,'#a8b953']]){
      oval(x+dx*r,y+dy*r,Math.round(r*k),Math.round(r*k*.87),c);
    }
    box(x-r*.5,y-2*r,4,2,'#ced570');
  }
  const grove=[];
  for(const [cx,cy,r,count] of [[5,5,19,73],[2,66,14,40],[34,77,16,51],[33,34,6,14],[70,6,14,51],[118,25,14,54],[119,74,18,55],[81,73,10,25],[94,41,6,18],[22,59,5,9]]){
    for(let i=0;i<count;i++){
      const a=random()*6.28,d=random()*r;
      const x=(cx+cos(a)*d)*6,y=(cy+sin(a)*d*.65)*6;
      if(abs(x-edge(y))>36)grove.push([x,y,5+Math.floor(random()*8)]);
    }
  }
  grove.sort((a,b)=>a[1]-b[1]).forEach(t=>tree(...t));
  function hut(x,y,b,roof){
    const left=x-b;
    oval(x+5,y+3,b+6,6,'#33534577');box(left,y-18,b*2,20,'#434e43');box(left+1,y-17,b+6,18,'#dfc78a');
    box(left+5,y-10,6,11,'#524634');box(x+3,y-10,6,6,'#f6db7b');box(x+6,y-10,1,6,'#67543d');
    box(x+6,y-34,4,16,'#5e5347');
    for(let i=0;i<14;i++){
      box(left+5-i*.6,y-29+i,2*b-10+i*1.2,1,i===0?'#fff3b4':i%4===0?'#4b594b':roof);
    }
    box(left-4,y-15,b*2+8,3,'#334337');box(left-4,y-16,b*2+8,1,'#ffdc92');
  }
  function post(x,y){
    oval(x+4,y,9,3,'#37503780');box(x-3,y-17,7,19,'#664831');box(x-2,y-15,3,15,'#a07242');
    box(x-3,y-13,7,3,'#f5e6be');box(x-4,y-19,9,4,'#a55f28');box(x-2,y-21,5,4,'#ffbd52');
    box(x-1,y-25,1,10,'#fff9b2');box(x-5,y-21,9,1,'#fff9b2');
  }
  hut(84,264,21,'#556567');hut(78,126,14,'#a45536');
  for(const [x,y] of [[36,12],[37,53],[69,57],[80,32],[102,14],[104,62]])post(x*6,y*6);
  box(215,33,3,29,'#415442');box(202,35,29,2,'#454331');
  for(let i=0;i<11;i++)box(221,30+i,9-i*.55,1,'#c2602c');
  if(facts.signal){box(508,269,4,28,'#303c36');box(497,270,26,2,'#ece5b5');box(503,264,14,2,'#36433b')}
  const [kx,ky]=places.kite.map(n=>n*6),[px,py]=places.prism.map(n=>n*6);
  oval(kx,ky,11,3,'#283b3888');box(kx-8,ky-9,15,10,'#992f27');
  box(kx-6,ky-11,11,8,'#e9582e');box(kx-2,ky-11,2,12,'#ffd889');
  box(kx-8,ky-17,2,10,'#614131');box(kx-6,ky-17,9,5,'#fff2b8');
  oval(px,py,9,3,'#34473499');
  for(let j=0;j<13;j++)for(const s of [1,-1])box(px+s*j*.52,py-13+j,2,2,'#414237');
  box(px-8,py-17,17,6,'#435051');box(px-9,py-17,15,2,'#fae78d');
  box(px+6,py-20,3,12,'#273a31');box(px+7,py-21,1,13,'#fffbc4');box(px+1,py-15,15,1,'#fffcdf');
  // The small clearings are visible to both travellers from the start.
  // Only paint a specific object once the sign has been seen.
  for(const c of day.sectors){
    const [a,b]=c.sign?.pos??c.p,x=a*6,y=b*6;
    oval(x,y,19,8,'#394c3330');oval(x,y-2,18,8,'#f7de8566');
    if(!c.sign)continue;
    if(c.find&&!c.find.real){rock(x,y,5);continue}
    if(c.sign.kind==='well'){
      oval(x,y,17,7,'#468f86');oval(x-2,y,12,5,'#79d6be');
      box(x-7,y-1,12,1,'#e4ffe1');rock(x-12,y+3,4);
      for(let i=0;i<5;i++)blade(x+7+i*2,y+4-i,'#456938');
    }else if(c.sign.kind==='sky'){
      box(x,y-13,1,14,'#584736');box(x-3,y,7,5,'#6e4026');
      oval(x,y-17,8,10,'#9b4533');oval(x-1,y-19,7,9,'#e56939');
      box(x-8,y-21,16,4,'#ffedb6');box(x-5,y-25,4,3,'#ffd490');
    }else{
      for(let j=-12;j<=12;j+=3)blade(x+j,y+Math.sin(j)*4,'#847b39');
      for(const [u,v] of [[x-3,y],[x+6,y-6]]){
        box(u,v-4,1,6,'#6f5835');oval(u,v-6,5,2,'#fff8d7');
        box(u+3,v-12,2,6,'#fffbea');box(u+5,v-12,5,1,'#de7326');
      }
    }
  }
  if(day.project==='bird'||day.prior==='bird'){
    for(let i=0;i<9;i++){
      const x=352+10*i,y=72+abs(i-4)*5;
      box(x-4,y,4,2,'#fffcdf');box(x+3,y,4,2,'#fffcdf');box(x,y+2,3,2,'#e9f9ed');
    }
  }
  // Uncharted country stays legible as silhouettes, without named targets.
  if(!facts.photo){
    const mist=g.createLinearGradient(484,0,694,12);
    mist.addColorStop(0,'#d5ede200');mist.addColorStop(1,'#c0e9dfcb');
    box(482,0,240,h,mist);
  }
  // Fine survey marks and compass.
  for(let x=0;x<w;x+=60)for(let y=0;y<h;y+=60){
    box(x-3,y,7,1,'#284d412d');box(x,y-3,1,7,'#284d412d');
  }
  for(let i=0;i<15;i++)box(25-i*.32,27+i,1+i*.64,1,'#233e32');
  g.font='bold 11px monospace';g.fillStyle='#203c32';g.fillText('N',22,23);
}
