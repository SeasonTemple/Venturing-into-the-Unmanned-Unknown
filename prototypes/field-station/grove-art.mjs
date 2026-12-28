// Locked eye-level plates. The only projected vehicle is the painted
// companion from the right bay of the station. Its wheels meet the road.
const horizons={bend:.5,ford:.5,hill:.47,beyond:.53,mill:.5,bell:.53,kite:.5,dome:.527};
const water={
  bend:[[.145,.81,.09],[.31,.715,.045],[.432,.636,.045]],
  ford:[[.767,.762,.047],[.29,.787,.046]],
  mill:[[.26,.8,.111],[.42,.746,.054],[.59,.674,.034]],
  beyond:[[.21,.79,.058],[.53,.728,.046]],
  kite:[[.18,.662,.084]],dome:[[.29,.652,.053]],
};
export function paintScene(g,game,images,vehicle,reduced){
  const {s,image}=game,k=image(s.me.room),night=s.ending&&k==='dome',t=reduced?0:s.time;
  const n=night?'evening':k;
  if(!images[n].naturalWidth)return;
  g.clearRect(0,0,1920,1080);
  const glow=(x,y,r,c)=>{
    const h=g.createRadialGradient(x,y,0,x,y,r);
    h.addColorStop(0,c);h.addColorStop(1,'transparent');
    g.fillStyle=h;g.fillRect(x-r,y-r,r*2,r*2);
  };
  for(const [u,v,size] of water[k]??[]){
    for(let i=0;i<52;i++){
      const f=Math.cos(i*71+t*2);
      if(f<.23)continue;
      const x=Math.floor(1920*(u+Math.cos(i*3.3)*size)+f*6),y=Math.floor(1080*v+Math.sin(i*34)*15);
      g.fillStyle=night?'#ffc58087':'#ffffe19e';g.fillRect(x,y,Math.floor(3+8*f),2);
      if(f>.997)g.fillRect(x+5,y-4,2,10);
    }
  }
  if(k==='mill'&&s.power){
    for(let j=0;j<28;j++){
      const v=(j*.831+t*1.6)%1;
      g.fillStyle='#d4fffb9e';g.fillRect(484+Math.sin(j*27)*48+v*14,804+Math.sin(j)*8-v*20+v*v*27,5,2);
    }
    glow(786,638,38,'#8ffff4');
  }
  if(k==='dome'&&s.power)glow(1458,587,26,'#ffdc84eb');
  if(s.car.room===s.me.room){
    const h=horizons[k],scale=(s.car.y-h)/(.91-h);
    const a=Math.round(s.car.x*1920),b=Math.round(s.car.y*1080);
    g.imageSmoothingEnabled=false;
    g.drawImage(vehicle,Math.round(a-74*scale),Math.round(b-170*scale),Math.round(148*scale),Math.round(174*scale));
    if(s.mode==='search')glow(a-18*scale,b-124*scale,10*scale,'#abffea');
  }
  // A quiet mark on the ground, with no unapproved actor motion.
  const m=s.me,scale=Math.max(.32,(m.y-horizons[k])/(.91-horizons[k]));
  const x=m.x*1920,y=m.y*1080;
  g.save();g.translate(x,y);g.scale(scale,scale);
  g.lineWidth=3;g.strokeStyle='#fff9db';g.fillStyle='#98512bb0';
  g.beginPath();g.ellipse(0,0,22,7,0,0,Math.PI*2);g.fill();g.stroke();
  g.fillStyle='#ffbc57';g.fillRect(-4,-5,8,8);g.restore();
  for(let i=0;i<64;i++){
    const u=(i*417+Math.sin(t*.3+i)*34+1920)%1920,v=645+(i*63)%415+Math.sin(i+t*.8)*17;
    const f=Math.sin(i+t);
    if(f>.33){g.fillStyle='#fff8bdb5';g.fillRect(u,v,3,2);if(night)glow(u,v,10,'#fff5949c')}
  }
}
