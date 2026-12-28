import {grove,names,paths,things,random} from './grove.mjs';
import {paintScene} from './grove-art.mjs';

export function mountGrove({images,paintVehicle,ambience,pause}){
  const $=id=>document.getElementById(id),root=$('grove'),pages=$('fieldPages'),sheet=pages.querySelector('article');
  const canvas=$('wood'),g=canvas.getContext('2d'),scope=$('scope'),sky=$('skyGlass'),lens=sky.getContext('2d');
  const rover=document.createElement('canvas'),keys=new Set(),slot='station.pines.eye.1';
  const air=ambience($('groveAir'),new AbortController().signal);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
  let game,s,request,last=0,photo='',until=0,saved=0,stamp='',offline=false,previous='',timer,drawn=0;
  let dial=0,goal=0,wind=0,shown=0,mode='';
  const clip=(v,min,max)=>Math.min(max,Math.max(min,v));
  const art={};for(const id of ['bend','ford','hill','beyond'])art[id]=$(id);
  for(const [key,src] of Object.entries(images)){art[key]=new Image();art[key].src=src}
  const load=()=>{try{return JSON.parse(localStorage.getItem(slot))}catch{offline=true;return null}};
  function save(){
    if(!s)return;
    try{localStorage.setItem(slot,JSON.stringify(s))}catch{offline=true}
  }
  function reset(data){
    game=grove(Math.floor(Math.random()*4294967295),data);s=game.s;
    stamp=previous=photo='';saved=s.time;last=0;
    $('radioLine').replaceChildren();$('print').hidden=true;scope.hidden=true;
    if(!data)toast('你们走到了水弯。','点地面行走。溪流转弯的地方，有一点白光。',7);
    else if(s.unread)showPrint(s.unread);
    save();
  }
  function open(){
    $('field').hidden=true;root.hidden=false;pause(true);
    paintVehicle(rover,$('original'),{camera:true,record:true,test:true});
    if(!game)reset(load());
    last=0;step();timer=setInterval(step,40);request=requestAnimationFrame(frame);
  }
  function quiet(){keys.clear();last=0;air(.01,0,0,0,100,false,0)}
  $('out').onclick=()=>{
    save();quiet();cancelAnimationFrame(request);clearInterval(timer);
    if($('groveAir').getAttribute('aria-pressed')==='true')$('groveAir').click();
    root.hidden=true;$('field').hidden=false;pause(false);$('intoGrove').textContent='继续松林来信　→';
  };
  function put(parent,tag,label,fn){
    const el=document.createElement(tag);if(label)el.textContent=label;if(fn)el.onclick=fn;parent.append(el);return el;
  }
  function toast(title,body='',seconds=5){
    const line=$('radioLine');line.replaceChildren(title);
    if(body)put(line,'span',body);
    until=s.time+seconds;
  }
  function picture(c,id){
    const img=art[game.image(id)],draw=()=>c.getContext('2d').drawImage(img,0,0,c.width,c.height);
    if(img.naturalWidth)draw();else img.addEventListener('load',draw,{once:true});
  }
  function showPrint(id){
    s.unread=photo=id;
    const card=$('print');card.hidden=false;picture(card.querySelector('canvas'),id);
    card.querySelector('b').textContent=game.title(id);
  }
  function dismiss(){s.unread='';$('print').hidden=true}
  function go(id){
    if(photo===id)dismiss();
    pages.close();
    if(id===s.me.room){if(things[game.image(id)])game.approach()}else game.travel(id);
    stamp='';
  }
  function sheetStart(label,title){
    quiet();sheet.replaceChildren();put(sheet,'small',label);put(sheet,'h2',title);
    if(!pages.open)pages.showModal();pages.scrollTop=0;
  }
  const act=(label,fn)=>put(sheet,'button',label,fn),p=str=>put(sheet,'p',str);
  function view(id){
    sheetStart('车载影像　 /　 '+(s.photos.findIndex(e=>e.id===id)+1),game.title(id));
    const c=put(sheet,'canvas');c.width=800;c.height=450;picture(c,id);
    const entry=s.logs.find(e=>e.photo===id);
    p(entry.title+' '+entry.detail);
    act('去照片里的地方',()=>go(id));
    if(game.image(id)==='dome'&&s.photos.length<3)act('让车再找找',()=>{dismiss();game.order('search');pages.close()});
    act('先不去',()=>{dismiss();pages.close()});
  }
  $('print').onclick=()=>view(photo);
  function journal(){
    sheetStart('松林来信　 /　 '+(offline?'本页暂存':'本地自动保存'),'沿路留下的事');
    p('点路口走向下一处，也可以点地面或用方向键走动。金色小圈是你的落脚处。按空格叫停车，J 打开手记。');
    if(s.photos.length){put(sheet,'h3','车载影像');for(const {id} of s.photos)act('照片 · '+game.title(id),()=>view(id))}
    put(sheet,'h3','循着记忆走');for(const id of s.seen)act(game.title(id),()=>go(id));
    if(s.photos.length<3&&s.mode!=='search')act('让车继续探林',()=>{game.order('search');pages.close()});
    if(game.known(game.site('dome'))&&!game.docked())act('让车去压踏板',()=>{game.order('dock');pages.close()});
    put(sheet,'hr');act('重新出发',()=>{
      sheetStart('另一次抵达','重走这段路？');p('将清除《松林来信》的本次发现与照片。重开后，通往松林的岔路也会变化。');
      act('确认重新出发',()=>{pages.close();reset(null)});act('留下',journal);
    });
    for(const e of s.logs){put(sheet,'hr');put(sheet,'small',e.who+'　/　'+e.title);if(e.detail)p(e.detail)}
  }
  $('diary').onclick=journal;$('foldPages').onclick=()=>pages.close();
  pages.onclose=()=>{last=0;stamp=''};
  $('sendOut').onclick=()=>{
    if(s.mode!=='search'&&s.mode!=='dock'&&s.photos.length<3)game.order('search');
    else if(s.photos.length===3&&s.mode!=='dock')game.order('dock');
    else{
      sheetStart('四轮车　 /　 近况',game.docked()?'我停在门外。':s.mode==='search'?'正在探林':'去听星台');
      p(s.mode==='search'?s.plan||'先走没去过的路。':'我会留在踏板上。离开后镜架会重新锁住。');
      act('继续',()=>pages.close());act('回来找我',()=>{pages.close();game.order('follow')});
      if(s.mode==='dock'&&s.photos.length<3)act('继续探林',()=>{pages.close();game.order('search')});
      act('就地停车',()=>{pages.close();game.order('stay')});
    }
  };
  $('partner').onclick=()=>game.order('follow');$('halt').onclick=()=>game.order('stay');
  $('guide').onclick=()=>{
    const off=root.classList.toggle('quiet');
    $('guide').textContent=off?'显示路标':'隐去路标';
  };
  function enter(){
    if(s.ending){openSky();return}
    if(!s.power||!game.docked()){
      sheetStart('铜牌　 /　 夜间观测','门还没开。');
      p((s.power?'镜架上有电了。':'铜线通往溪边。回到旧桩，沿溪上行找水车。')+(game.docked()?'小车已经压住踏板。':'踏板上的轮痕正好合适，得让小车停在这里。'));
      if(!game.docked()&&s.mode!=='dock')act('让车去压踏板',()=>{game.order('dock');pages.close()});
      if(!s.power)act(s.seen.includes('mill')?'去水车':'回水弯',()=>go(s.seen.includes('mill')?'mill':'bend'));
      act('再看看',()=>pages.close());
    }else if(s.tape){
      sheetStart('听星台　 /　 信号源','今晚想听什么？');
      p('蓄电轮只够转动一次镜架。插入气球上取下的磁带，或者转向星空。');
      act('接收星光',()=>openSky());act('读取磁带',()=>openSky(true));
    }else openSky();
  }
  function mark(x,y,label,fn,cls){
    const b=put($('crossroads'),'button','',fn);
    b.className=cls;b.style.left=x*100+'%';b.style.top=y*100+'%';
    put(b,'span',label);
  }
  function hud(){
    const id=s.me.room,k=game.image(id),plate=game.docked();
    const key=[id,s.mode,plate,!!s.ending,s.seen.length,s.photos.length,s.power,s.tape,s.me.to?.exit].join('|');
    if(stamp!==key){
      stamp=key;
      $('zone').textContent=names[k];
      $('district').querySelector('small').textContent='松 林 来 信　 /　 '+(s.ending?(k==='dome'?'入 夜':'归 途'):'雨 后');
      const status=plate?'踏板已压下':{search:'自主探林',stay:'原地待命',follow:'正在跟随',dock:'前往听星台'}[s.mode];
      $('statusText').textContent='四轮车　·　'+status;
      $('sendOut').textContent=s.mode==='search'?'查看打算':s.mode==='dock'?'查看近况':s.photos.length===3?'去压踏板':'让车探林';
      $('halt').disabled=s.mode==='stay';$('partner').disabled=s.mode==='follow';
      $('crossroads').replaceChildren();
      for(const [to,x,y,label] of paths[id]){
        mark(x,y,game.known(to)?game.title(to):label,()=>go(to),s.me.to?.exit===to?'walking':'trailhead');
      }
      if(things[k]){
        const [x,y,label]=things[k];
        if(!(k==='kite'&&s.tape||k==='mill'&&s.power))mark(x,y,k==='dome'&&s.ending?'再看夜空':label,()=>game.use(),'object');
      }
    }
    while(game.journal.length){
      const e=game.journal.shift();
      if(e.open){enter();continue}
      if(e.photo)showPrint(e.photo);
      toast(e.title,e.detail,e.photo?7:4);
    }
    if(s.time>until&&$('radioLine').firstChild)$('radioLine').replaceChildren();
    const last=s.logs[0];
    const line=last?last.who+'　/　'+last.title+' '+last.detail:'沿溪水向上游走，或顺着小路翻过山坡。你也可以让车自己挑一条路。';
    if($('lastEntry').textContent!==line)$('lastEntry').textContent=line;
  }
  function frame(now){
    if(root.hidden)return;
    request=requestAnimationFrame(frame);
    if(document.hidden||pages.open||now-drawn<32)return;
    const dt=clip((now-drawn)/1000,0,.2);drawn=now;
    if(!scope.hidden){paintSky(dt);return}
    const width=Math.max(480,Math.min(1920,Math.round(canvas.clientWidth*devicePixelRatio)));
    if(canvas.width!==width){
      canvas.width=width;canvas.height=Math.round(width*9/16);
      g.setTransform(width/1920,0,0,canvas.height/1080,0,0);
    }
    paintScene(g,game,art,rover,reduced);
  }
  function step(){
    const now=performance.now(),dt=last?clip((now-last)/1000,0,1.5):0;last=now;
    if(document.hidden||pages.open)return;
    if(!scope.hidden){air(dt,shown,.2,0,mode==='tape'?2:18,false,0);return}
    const press=(a,b)=>+(keys.has(a)||keys.has(b));
    const dx=press('ArrowRight','d')-press('ArrowLeft','a'),dy=press('ArrowDown','s')-press('ArrowUp','w');
    for(let remain=dt;remain>0;remain-=.033)game.tick(Math.min(.033,remain),dx,dy);
    const plate=s.ending&&game.image(s.me.room)==='dome'?'evening':game.image(s.me.room);
    if(previous!==plate){
      previous=plate;
      $('plate').src=art[plate].src;
      if(!reduced)$('panorama').animate([{opacity:.5},{opacity:1}],{duration:300});
    }
    const bank=['bend','mill','ford'].includes(s.me.room);
    air(dt,s.time,Math.sin(s.time*.5)*.32+.5,s.me.to||dx||dy?4:0,bank?1:16,true,0);
    hud();
    if(s.time-saved>1){save();saved=s.time}
  }
  canvas.onpointerdown=e=>{
    if(e.button!==0)return;
    const b=canvas.getBoundingClientRect(),x=(e.clientX-b.left)/b.width,y=(e.clientY-b.top)/b.height;
    const obj=things[game.image(s.me.room)];
    if(obj&&Math.hypot(x-obj[0],y-obj[1])<.088){game.use();return}
    const line=paths[s.me.room].find(([,u,v])=>Math.hypot(x-u,y-v)<.06);
    if(line)go(line[0]);else if(y>.49)game.walk(x,y);
  };
  window.addEventListener('keydown',e=>{
    if(root.hidden||pages.open||e.ctrlKey||e.altKey||e.metaKey)return;
    const key=e.key.length===1?e.key.toLowerCase():e.key;
    if(!scope.hidden){
      if(key==='Escape')$('backSky').click();
      else if(key==='ArrowLeft'||key==='ArrowRight'){e.preventDefault();adjust(key==='ArrowLeft'?-1:1)}
      return;
    }
    if(['w','a','s','d','ArrowUp','ArrowDown','ArrowRight','ArrowLeft'].includes(key)){e.preventDefault();keys.add(key)}
    if(e.repeat)return;
    if(key==='e')game.use();
    if(key==='j')journal();
    if(key===' '||key==='Escape'){e.preventDefault();game.order('stay')}
  });
  window.addEventListener('keyup',e=>keys.delete(e.key.length===1?e.key.toLowerCase():e.key));
  window.addEventListener('blur',quiet);
  document.addEventListener('visibilitychange',()=>{quiet();if(!root.hidden)save()});
  window.addEventListener('pagehide',()=>{if(!root.hidden)save()});

  const stars=random(40);
  const dust=Array.from({length:65},()=>[.1+.8*stars(),.38*stars(),stars()*7]);
  function openSky(tape=false){
    pages.close();quiet();scope.hidden=false;
    mode=s.ending||(tape?'tape':'sky');
    goal=(s.seed%2?1:-1)*(4+(s.seed>>>4)%8);dial=0;shown=0;wind=0;
    sky.width=1920;sky.height=1080;
    const row=$('dial');row.replaceChildren();
    if(!s.ending){
      put(row,'output','');
      put(row,'button','向左转',()=>adjust(-1));
      const lock=put(row,'button','锁定回波',()=>{
        if(dial!==goal)return;
        if(game.finish(mode==='tape')){
          save();game.journal.length=0;shown=0;row.replaceChildren();caption();
        }
      });
      lock.id='receive';
      put(row,'button','向右转',()=>adjust(1));adjust(0);
    }
    caption();
  }
  function caption(){
    const title=$('lensText');title.replaceChildren();
    if(s.ending){
      const e=s.logs.find(a=>a.who==='一起');
      put(title,'strong',e.title);put(title,'span',e.detail);
      put($('dial'),'button','沿夜路继续走',()=>$('backSky').click()).className='gold';
    }else{
      put(title,'strong',mode==='tape'?'雨声以外':'听星台');
      put(title,'span',s.code?'铜帽上刻着「偏'+(goal>0?'东':'西')+Math.abs(goal)+'格」。':'轻转镜筒，找出回波最强的方向。');
    }
  }
  function adjust(n){
    if(s.ending)return;
    dial=clip(dial+n,-12,12);
    const k=Math.abs(goal-dial);
    $('dial').querySelector('output').textContent=(dial===0?'正中':(dial>0?'东':'西')+Math.abs(dial)+' 格')+'　·　回波 '+Math.max(1,Math.round(100/(1+.045*k*k)))+'%';
    $('receive').disabled=!!k;
  }
  sky.onpointerdown=e=>{
    const b=sky.getBoundingClientRect();
    if(!s.ending)adjust(Math.round(((e.clientX-b.left)/b.width-.5)*1920/59)-dial);
  };
  $('backSky').onclick=()=>{scope.hidden=true;quiet();stamp='';dismiss()};
  function paintSky(dt){
    shown+=dt;wind+=(dial-wind)*(reduced?1:1-Math.exp(-dt*10));
    const g=lens;
    if(art.evening.naturalWidth)g.drawImage(art.evening,0,0,1920,1080);
    if(!s.ending){
      const x=960+wind*59,y=345;
      g.strokeStyle='#fff6c4de';g.lineWidth=2;g.beginPath();g.arc(x,y,41,0,Math.PI*2);g.stroke();
      g.fillStyle='#fff8d6';g.fillRect(x-8,y,17,2);g.fillRect(x,y-8,2,17);
      for(let i=-12;i<=12;i++)g.fillRect(960+i*59,404,2,i===0?18:8);
    }
    for(const [x,y,f] of dust){
      g.fillStyle='#fff9ca';g.globalAlpha=.5+.5*Math.sin(shown+f);g.fillRect(x*1920,y*1080,3,3);
    }
    g.globalAlpha=1;
  }
  return open;
}
