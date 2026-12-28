// Each view is a separate eye-level painting. Coordinates are normalized to
// its full frame. The terrain graph, explored passages and vehicle share time.
export const names={bend:'临水旧桩',ford:'浅溪岔口',hill:'迎风坡',beyond:'坡后原野',mill:'溪口水车',kite:'搁浅的气球',bell:'风铃树',dome:'听星台'};
export const signs={kite:'一道金光',bell:'断续的脆响',dome:'有规律的反光'};
export function random(seed){let n=seed>>>0;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
const dist=(a,b)=>Math.hypot((a.x-b.x)*1.7,a.y-b.y);
const pos=(x,y)=>({x,y});
export const paths={
  bend:[['mill',.32,.59,'沿溪上行'],['ford',.65,.64,'顺小路走']],
  mill:[['bend',.59,.83,'回水弯'],['west',.72,.61,'过溪进草坡']],
  ford:[['bend',.37,.89,'回水弯'],['hill',.56,.61,'上坡'],['east',.78,.72,'沿浅滩走']],
  hill:[['ford',.22,.76,'下坡'],['beyond',.63,.54,'越过坡顶'],['north',.82,.64,'沿山脊走']],
  beyond:[['hill',.82,.78,'回坡顶'],['north',.68,.62,'远处的桩'],['west',.15,.68,'水湾尽头'],['east',.43,.81,'穿过草甸']],
  west:[['mill',.22,.78,'沿溪下去'],['beyond',.5,.66,'往高处走']],
  east:[['ford',.2,.77,'回浅滩'],['beyond',.5,.66,'往高处走']],
  north:[['hill',.22,.78,'回山脊'],['beyond',.5,.66,'穿过草甸']],
};
export const start={bend:[.5,.91],mill:[.59,.9],ford:[.48,.91],hill:[.48,.92],beyond:[.55,.9],bell:[.44,.91],kite:[.46,.9],dome:[.46,.9]};
export const things={
  bend:[.233,.71,'看旧桩'],mill:[.41,.59,'松开水闸'],kite:[.896,.74,'取出磁带'],
  bell:[.73,.34,'拨动瓷片'],dome:[.76,.6,'走进听星台'],beyond:[.81,.56,'读刻度']
};
// Rover routing is a pure decision over reachable trails and local readings.
// The shuffled identities of the three clearings are deliberately absent.
export function chooseTrail({here,visited,verified,hints,friend}){
  const queue=[{at:here,cost:0}],seen=new Set([here]),options=[];
  for(const {at,first,cost} of queue){
    if((at!==here&&!visited.includes(at))||(['west','east','north'].includes(at)&&!verified.includes(at))){
      const why=hints[at]?(hints[at].includes('响')?'听到':'看见')+hints[at]:'前面还没有车辙';
      const score=(hints[at]?45:0)+(hints[at]==='有规律的反光'?12:0)-cost*10-(first===friend?38:0);
      options.push({next:first??at,at,score,why});
    }
    for(const [dest] of paths[at])if(!seen.has(dest)){
      seen.add(dest);queue.push({at:dest,first:first??dest,cost:cost+1});
    }
  }
  return options.sort((a,b)=>b.score-a.score)[0]??null;
}
function nextLeg(from,to){
  const q=[{at:from}],seen=new Set([from]);
  for(const {at,first} of q){
    if(at===to)return first;
    for(const [dest] of paths[at])if(!seen.has(dest)){seen.add(dest);q.push({at:dest,first:first??dest})}
  }
}
export function grove(seed,save){
  const rand=random(seed),pool=['dome','bell','kite'],rooms={};
  for(const key of ['west','east','north'])rooms[key]=pool.splice(Math.floor(rand()*pool.length),1)[0];
  const actor=x=>({room:'bend',x,y:.91,to:null});
  const s=save??{seed,rooms,me:actor(.57),car:actor(.465),mode:'stay',seen:['bend'],visited:['bend'],verified:[],hints:{},photos:[],logs:[],time:0,rest:0,ending:''};
  const image=id=>s.rooms[id]??id,known=id=>s.seen.includes(id)||s.verified.includes(id);
  const title=id=>names[image(id)],site=k=>Object.keys(s.rooms).find(id=>image(id)===k)??k;
  const journal=[],near=(a,q)=>dist(a,q)<.079;
  function note(who,title,detail='',photo=''){
    const event={who,title,detail,photo,time:s.time};
    s.logs.unshift(event);journal.push(event);
  }
  const goal=id=>{
    const [x,y]=things[image(id)]??[.53,.69];
    if(id==='bend')return pos(.342,.916);
    if(id==='beyond')return pos(.81,.885);
    if(image(id)==='mill')return pos(.586,.775);
    return pos(x,Math.max(.62,y+.033));
  };
  const foot=(room,x,y)=>{
    if(room==='bend')x=Math.max(x,.321+Math.max(0,.9-y)*1.12);
    if(room==='mill')x=Math.max(x,.47+Math.max(0,.89-y)*.8);
    if(room==='beyond')y=Math.max(.846,y);
    if(image(room)==='kite'&&x<.36)y=Math.max(y,.76);
    if(room==='ford'&&y>.72&&y<.81)x=Math.max(x,.35);
    return pos(Math.max(.04,Math.min(.96,x)),Math.max(.568,Math.min(.953,y)));
  };
  const go=(a,dest)=>{
    const [,x,y]=paths[a.room].find(p=>p[0]===dest);
    a.to={...foot(a.room,x,y),exit:dest};
  };
  function walk(x,y){s.me.to=foot(s.me.room,x,y);s.intent=''}
  function travel(dest){
    if(!paths[dest]||dest===s.me.room||!known(dest)&&!paths[s.me.room].some(p=>p[0]===dest))return false;
    s.intent=dest;go(s.me,nextLeg(s.me.room,dest));return true;
  }
  function approach(){
    s.intent='';const q=goal(s.me.room);
    s.me.to={...q,x:q.x+(s.me.room==='bend' ? .036 : -.038),inspect:true};
  }
  function order(mode){
    if(!['search','follow','stay','dock'].includes(mode)||mode==='dock'&&!known(site('dome')))return false;
    s.car.to=null;s.rest=0;s.mode=mode;s.plan='';
    if(mode==='search')note('车','我沿岔路找反光。','有东西值得看，我会把照片发给你。');
    if(mode==='stay')note('车','我停下了。','已经拍到的照片留在手记里。');
    if(mode==='follow')note('车','我来找你。');
    return true;
  }
  const docked=()=>image(s.car.room)==='dome'&&near(s.car,goal(s.car.room))&&['dock','stay'].includes(s.mode);
  function plan(){
    const c=s.car,id=c.room;
    if(s.mode==='stay')return;
    if(s.mode==='follow'){
      if(id!==s.me.room)go(c,nextLeg(id,s.me.room));
      else if(dist(s.me,c)>.2)c.to=foot(id,s.me.x+(s.me.x<.5 ? .086 : -.086),s.me.y);
      return;
    }
    if(s.mode==='dock'){
      const d=site('dome');
      if(d!==id)go(c,nextLeg(id,d));
      else if(!docked())c.to=goal(id);
      else if(!s.latched){s.latched=true;note('车','踏板压下去了。',s.power?'镜架通电了。':'这条电缆一直通向溪边。')}
      return;
    }
    if(s.rooms[id]&&!s.verified.includes(id)){
      c.to={...goal(id),verify:true};s.plan='靠近查看，暂时还不能确认。';return;
    }
    for(const [to] of paths[id]){
      if(s.rooms[to]&&!s.hints[to])s.hints[to]=signs[image(to)];
    }
    const route=chooseTrail({here:id,visited:s.visited,verified:s.verified,hints:s.hints,friend:s.me.to?.exit??s.me.room});
    if(!route){order(known(site('dome'))?'dock':'follow');return}
    const leg=paths[id].find(p=>p[0]===route.next);
    s.plan=leg[3]+' · '+route.why;
    go(c,route.next);
  }
  function verify(){
    const id=s.car.room,k=image(id);
    s.verified.push(id);
    s.photos.push({id,time:s.time,power:!!s.power});
    note('车',k==='dome'?(s.seen.includes(id)?'我也到圆顶了。':'松树后面有一座圆顶。'):k==='kite'?'有东西被草挂住了。':'光是碎瓷片反射的。',{
      dome:'门前有两道轮痕。我试着压住踏板，你要过来看看吗？',
      kite:'吊篮里有盒磁带。锁扣太小，我打不开。',bell:'风一吹它就响。我继续找。'}[k],id);
    if(k==='dome'||s.photos.length===3)order('dock');
    else s.rest=3;
  }
  function arrive(a,id){
    const [x,y]=start[image(id)];a.room=id;a.x=x+(a===s.me ? .066 : -.056);a.y=y;
    if(a===s.me){
      if(!s.seen.includes(id)){
        s.seen.push(id);note('我',title(id),{mill:'水闸上缠着旧铜线。',dome:'门外有一道压板，正好够小车停下。',bell:'挂在树上的白瓷片，像是从同一只碗上敲下来的。',kite:'一根绳子从气囊伸向草丛。',ford:'一条路上坡，另一条沿着浅滩。'}[image(id)]);
      }
      if(s.intent&&s.intent!==id)go(a,nextLeg(id,s.intent));else s.intent='';
    }else {if(!s.visited.includes(id))s.visited.push(id);s.rest=.65}
  }
  function advance(a,dt){
    const q=a.to;if(!q)return;
    const d=dist(a,q),v=(a===s.me ? .39 : .166)*dt*(.43+1.8*(a.y-.5));
    if(d>v){a.x+=(q.x-a.x)*v/d;a.y+=(q.y-a.y)*v/d;return}
    a.x=q.x;a.y=q.y;a.to=null;
    if(q.exit)arrive(a,q.exit);
    else if(q.verify)verify();
    else if(q.inspect)use();
  }
  function tick(dt,dx=0,dy=0){
    s.time+=dt;s.rest-=dt;
    if(dx||dy){s.intent='';s.me.to=null;Object.assign(s.me,foot(s.me.room,s.me.x+dt*dx*.22,s.me.y+dt*dy*.31))}
    advance(s.me,dt);
    if(!s.car.to&&s.rest<=0)plan();
    advance(s.car,dt);
    if(!docked())s.latched=false;
  }
  function use(){
    const id=s.me.room,k=image(id);
    if(!things[k])return;
    if(!near(s.me,goal(id))){approach();return}
    if(k==='mill'&&!s.power){s.power=true;note('我','水闸松开了。','水面底下，沿着铜线依次亮起了青光。')}
    if(k==='kite'&&!s.tape){s.tape=true;note('我','捡到一盒磁带。','盒上写着「最后一次值班」。听星台也许还能读它。')}
    if(k==='bell'){s.bell=true;note('我','瓷片背面有一行小字。','「听见水声的时候，别忘了抬头。」')}
    if(k==='bend'){s.post=true;note('我','桩上刻着两行字。','「溪水带动镜架。灯亮了，就去松林等我。」')}
    if(k==='beyond'){s.code=true;note('我','铜帽上的刻度。','镜筒零位偏'+(s.seed%2?'东':'西')+(4+(s.seed>>>4)%8)+'格。')}
    if(k==='dome')journal.push({open:true});
  }
  function finish(tape){
    if(image(s.me.room)!=='dome'||!near(s.me,goal(s.me.room))||!s.power||!docked()||s.ending||tape&&!s.tape)return false;
    s.ending=tape?'tape':'sky';
    note('一起',tape?'最后一次值班':'迟到的星光',tape?'“以后就让它替我听雨吧。要是有人来，记得给他们开灯。”':'相隔十三年的两个信号，终于在这一刻重合。');
    return true;
  }
  return {s,order,walk,travel,approach,tick,use,finish,docked,known,image,title,site,journal};
}
