import { makeDay, rollover, count, topics, weather, sense, rank, finish, sweep } from './traces.mjs';
// Survey grid. Only the player and the rover know their own route.
export const W=120,H=78;
export const places={
  home:[14,44,'观测站'], shed:[13,21,'旧工具棚'], vane:[36,12,'风标台'],
  stake:[37,53,'临水旧桩'], ford:[69,57,'碎石滩'], hill:[80,32,'反光处'],
  north:[102,14,'北铜帽'], south:[104,62,'南铜帽'], relay:[85,49,'地下电台'],
  kite:[21,68,'红布包'], prism:[82,10,'观测镜'],
};
export const river=y=>54+5*Math.sin(y*.14)+2*Math.sin(y*.34);
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1]);
export const key=([x,y])=>x+W*y;
export const xy=k=>[k%W,Math.floor(k/W)];
const right=([x,y])=>x>river(y);
export const water=([x,y])=>Math.abs(x-river(y))<3.3+Math.sin(.32*y)*.65;
export const inside=([x,y])=>x>=1&&y>=1&&x<W-1&&y<H-1;
export const crossings=[
  {y:19,site:'芦苇旧辙',pool:0,sink:6,slip:1,pass:false},
  {y:39,site:'长苔石板',pool:0,sink:1,slip:6,pass:false},
  {y:61,site:'碎石浅滩',pool:1,sink:2,slip:1,pass:true},
  {y:28,site:'旧栈桥',pool:0,sink:1,slip:1,pass:true},
];
const bank=(y,east)=>[Math.round(river(y))+(east?5:-5),y];
const dirs=[[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]];
export const solid=p=>inside(p)&&!water(p);
export function path(a,b,bridges=[]){
  const legal=p=>inside(p)&&(!water(p)||bridges.includes(p[1]));
  if(!legal(a)||!legal(b))return null;
  const prev=new Int32Array(W*H).fill(-1),queue=[key(a)],last=key(b);
  prev[key(a)]=key(a);
  for(let i=0;i<queue.length&&prev[last]<0;i++){
    const [x,y]=xy(queue[i]);
    for(const [dx,dy] of dirs){
      const p=[x+dx,y+dy],k=key(p);
      if(prev[k]>=0||!legal(p))continue;
      if(dx&&dy&&(!legal([x+dx,y])||!legal([x,y+dy])))continue;
      prev[k]=queue[i];queue.push(k);
    }
  }
  if(prev[last]<0)return null;
  const route=[];
  for(let k=last;k!==key(a);k=prev[k])route.push(xy(k));
  return route.reverse();
}

export function expedition({createScout,trial},save=null,day=null){
  const scout=createScout();
  for(const tool of ['test','record','improve'])scout.use(tool);
  const state=save??{
    who:{me:[15,44],car:[20,44]}, tracks:{me:[],car:[]}, visits:{}, facts:{}, events:[],
    log:[], pin:null, heading:null, target:null, checked:[], failures:0, channel:0, signal:null,
  };
  const {who,visits,facts,tracks}=state;
  const d=state.valley??=day??makeDay(Math.floor(Math.random()*4294967296));
  const climate=weather[d.season];
  const fords=crossings.map(c=>c.y===19&&d.season===1?{...c,sink:2,pass:true}:c);
  if(d.prior==='well')facts.bridge=true;
  let auto=null,reevaluate=false;
  for(const row of state.events) {
    if(row.source==='guide')scout.retain(row,row.passed);
    else scout.observe(row,row.passed);
  }
  const name=id=>places[id][2];
  const near=(actor,id)=>distance(who[actor],places[id])<=3;
  const known=id=>!!visits[id]||({north:!!facts.photo,south:!!facts.photo,
    relay:!!facts.signal,kite:false,prism:false}[id]??true);
  const route={me:[],car:[]};
  let aim=null,job=null,clock=0,revision=0;
  const log=(actor,text)=>{
    state.log.push([actor,text]);revision++;
  };
  const bot=text=>{state.radio=text;log('车',text)};
  const note=text=>{state.note=text;log('我',text)};
  const title=()=>scout.state().title;
  function inspect(actor){
    const changes=sense(d,who[actor],actor,distance);
    for(const {id,find,empty} of changes){
      const c=d.sectors[id];
      const label=String.fromCharCode(65+id);
      if(find){
        const message=label+' · '+find.title+'。'+find.detail;
        if(actor==='me')note(message);else bot(message);
        if(actor==='car'&&auto){
          auto.found++;
          auto.report.push(label+' '+find.title);
        }
      }else if(empty)log(actor==='me'?'我':'车',label+' 区没有异常。');
      else log(actor==='me'?'我':'车',label+' 区看见'+topics[c.sign.kind].sign+'，还得靠近确认。');
    }
    if(changes.length)reevaluate=true;
  }
  function record(actor){
    const line=tracks[actor],p=who[actor],k=key(p);
    if(line.at(-1)!==k)line.push(k);
    if(line.length>12000)line.splice(0,1000);
    inspect(actor);
    for(const [id,at] of Object.entries(places)){
      if(distance(p,at)>3||id==='relay'&&!facts.signal)continue;
      if((visits[id]??'').includes(actor))continue;
      visits[id]=(visits[id]??'')+actor;
      log(actor==='me'?'我':'车','到达'+name(id)+'。');
      if(id==='kite'){
        if(actor==='me'){
          facts.rope=true;
          note('红布包里有根渡绳！现在可以沿芦苇旧辙的木桩拉绳过河，车太重，得另找路。');
        }else bot('林边有个红布包。你可以过来拆开看。');
      }
      if(id==='prism'){
        facts.lens=true;
        const clue='旧镜筒里夹着一张标尺。镜架从第 '+(state.heading+1)+' 格附近开始扫。';
        if(actor==='me')note(clue);else bot(clue);
      }
      if(id==='hill'&&!facts.photo){
        facts.photo=actor;
        log('发现',(actor==='me'?'我登上坡肩':'车传回照片')+'，河谷里还有两枚铜帽。');
      }
      if(id==='relay'&&!facts.done){
        facts.done=actor;
        log('电台','沙沙声里传来一句话：“沿着雨走。明早，第三盏灯会亮。”');
      }
    }
  }
  if(!save){
    note(d.prior?topics[d.prior].today:'两岸各有一份记录。你可以先查近处，也可以让车先挑，你去另一岸。');
    bot('我能自己找线索。给我一个搜索范围就行。');
    record('me');record('car');
  }else {
    if(water(who.me))who.me=tracks.me.slice().reverse().map(xy).find(solid)??[15,44];
    inspect('me');inspect('car');
  }
  function walk(p){
    if(!solid(p))return false;
    const steps=path(who.me,p,[61,...(facts.bridge?[28]:[]),...(facts.rope?[19]:[])]);
    if(!steps)return false;
    route.me=steps;revision++;reevaluate=true;
    return true;
  }
  function step(actor){
    who[actor]=route[actor].shift();record(actor);
    if(!route[actor].length)revision++;
  }
  function stop(){
    route.car=[];job=null;aim=null;clock=0;auto=null;
    state.target=null;bot('已停车，保留已测路段。可以另派目的地。');
  }
  // A crossing is committed only on a successful axle test. During the
  // crossing a stop returns the rover to the last dry bank.
  function cancel(){
    if(job?.crossing){who.car=job.from;record('car')}
    stop();
  }
  function choose(){
    return rank(d.sectors,{pos:who.car,goal:auto.goal,bank:auto.bank,
      friend:route.me.at(-1),season:d.season,dist:distance,right});
  }
  function returnToStart(){
    if(!auto||auto.back)return false;
    auto.back=true;
    const p=auto.origin;
    if(job?.crossing){who.car=job.from;record('car')}
    state.point=p;dispatch('point');
    bot('沿可通行的路回到出发点。');return true;
  }
  function decide(){
    reevaluate=false;
    if(!auto||auto.back)return;
    const complete=auto.goal?count(d,auto.goal)===2:auto.found>=3;
    const next=complete?null:choose();
    if(!next){returnToStart();return}
    if(aim&&auto.id===next.id&&distance(next.target,state.point)===0)return;
    const was=auto.id;
    auto.id=next.id;
    auto.why=String.fromCharCode(65+next.id)+' 区 · '+next.why;
    d.plans.push({id:next.id,why:next.why,goal:auto.goal,from:who.car.slice()});
    state.point=next.target;
    dispatch('point');
    bot((was===null?'先去 ':was===next.id?'靠近核实 ':'改去 ')+auto.why+'。');
  }
  function release(goal='',local=true){
    if(aim||goal!==''&&!Object.hasOwn(topics,goal))return false;
    auto={goal,bank:local?right(who.car):null,origin:[...who.car],id:null,found:0,back:false,report:[]};
    if((goal&&count(d,goal)===2)||!choose()){
      auto=null;bot('范围内暂时没有待查目标。可以换方向或扩大搜索范围。');return false;
    }
    decide();return true;
  }
  function scan(kind,east){
    if(!Object.hasOwn(topics,kind)||typeof east!=='boolean'||!near('me',topics[kind].home)
      ||d.scans?.[kind]!==undefined||count(d,kind)===2||d.project)return false;
    (d.scans??={})[kind]=east;
    const hits=sweep(d,kind,east,right).map(i=>String.fromCharCode(65+i));
    note((east?'东岸':'西岸')+(hits.length?' '+hits.join('、')+' 区发现'+topics[kind].sign+'。位置已发给车，真假得去现场看。':'没有未核实的迹象。'));
    reevaluate=true;
    return true;
  }
  function resolve(kind,answer){
    if(!Object.hasOwn(topics,kind)||!near('me',topics[kind].home)||d.project||count(d,kind)!==2)return false;
    if(!finish(d,kind,answer)){note('没有响应。把两条实测记录放在一起再试。');return false}
    if(kind==='well')facts.bridge=true;
    note(topics[kind].reward);return true;
  }
  function tomorrow(){
    if(aim||route.me.length||!d.project)return null;
    const next=expedition({createScout,trial},null,rollover(d));
    // Replay only complete examples, not a saved route or an untested prediction.
    for(const r of state.events){
      if(next.state.events.some(e=>e.site===r.site&&e.passed===r.passed&&e.source===r.source))continue;
      next.state.events.push({...r});
    }
    next.state.facts.sent=next.state.events.some(r=>r.source==='guide');
    return next.state;
  }
  function plan(){
    const dest=aim==='point'?state.point:places[aim];
    const label=aim==='point'?'标记的草地':name(aim);
    if(right(who.car)===right(dest)){
      job={final:true}; route.car=path(who.car,dest);
      bot('驶向'+label+'。');return;
    }
    const toward=right(dest);
    const options=fords.filter(c=>(c.y!==28||facts.bridge)&&!job.tried.includes(c.y))
      .map(({y,site,pool})=>({site,pool,distance:distance(who.car,bank(y,!toward))+distance(bank(y,toward),dest)}));
    const tested=options.filter(o=>state.checked.includes(fords.find(c=>c.site===o.site).y));
    const choice=scout.approach(tested.length?tested:options);
    if(!choice){stop();bot('找不到把握足够的路。等你带回新线索。');return}
    const c=fords.find(r=>r.site===choice.site);
    const from=bank(c.y,!toward);
    job={tried:job.tried,c,from,probe:trial(scout,choice,c,{
      probe:()=>({sink:c.sink,slip:c.slip}),weigh:()=>c.pass,
    })};
    route.car=path(who.car,from);
    job.probe.next();
    bot('去试'+c.site+'，目的地是'+label+'。');
  }
  function send(id){
    if(!Object.hasOwn(places,id)||!known(id)||aim||near('car',id)&&visits[id]?.includes('car'))return false;
    return dispatch(id);
  }
  function scoutPoint(p){
    if(aim||!solid(p))return false;
    state.point=[...p];return dispatch('point');
  }
  function dispatch(id){
    state.signal=null;
    aim=state.target=id;job={tried:[]};clock=0;plan();return true;
  }
  function action(){
    if(job.final){
      const id=aim;
      aim=state.target=null;job=null;
      if(auto){
        if(auto.back){
          const report=auto.report.join('、');
          auto=null;
          bot('已回到出发点。'+(report?'本趟核查了 '+report+'。':'这趟没有新记录。'));
        }else decide();
        return;
      }
      const result={hill:'坡后的照片发来了。打开照片看看那两点光。',south:'南桩上有光敏管。我把接收头对准了北边。',north:'镜架卡住了。这里需要你亲手调节。',vane:'锁销锈住了，人能转动它。',shed:'门缝太窄，我进不去。',stake:'木板上有横向擦痕。',ford:'浅滩底下是硬地。',relay:'收到了那段声音。',home:'回到檐下。'};
      const found=Object.keys(places).find(tag=>known(tag)&&near('car',tag));
      if(found==='prism')bot('观测镜 · 标尺读数 '+(state.heading+1)+'。北桩能用上。');
      else if(found==='kite')bot('发现红布包。包口打了个结，要人来拆。');
      else if(id==='point')bot(found?name(found)+' · '+result[found]:'已到标记点。附近没有新的器物。');
      else bot(name(id)+' · '+result[id]);
      return;
    }
    if(job.crossing||job.again){plan();return}
    const {c,probe}=job;
    const before=title(),res=probe.next().value;
    if(res.event==='probe'){
      job.reading=res;
      bot(c.site+' · 沉 '+res.sink+'，滑 '+res.slip+' 厘米。'+(res.thought?'准备承重。':'正在复核。'));
      clock=2.5;return;
    }
    if(res.event==='stop'){cancel();return}
    if(res.event==='contact')state.events.push({...c,passed:res.passed});
    const changed=title()===before?'':' 改看「'+title()+'」。';
    if(res.passed){
      job.crossing=true;
      route.car=path(who.car,bank(c.y,!right(who.car)),[c.y]);
      if(!state.checked.includes(c.y))state.checked.push(c.y);
      bot(c.site+'承重通过。'+changed);return;
    }
    job.again=true;job.tried.push(c.y);
    if(res.event==='detour'){bot(c.site+'只轻试，收轮绕行。');clock=1}
    else{
      state.failures++;clock=5;
      bot(c.site+(c.sink>3?'陷进软泥':'打滑')+'，退车清轮。'+changed);
    }
  }
  function tick(dt){
    if(route.me.length)step('me');
    if(!aim)return;
    if(clock>0){clock=Math.max(0,clock-dt);return}
    if(auto&&!auto.back&&reevaluate&&!job.crossing&&!job.reading)decide();
    if(route.car.length)step('car');
    else action();
  }
  function teach(){
    if(facts.lesson||!near('me','stake')||!near('car','stake')||aim)return false;
    const sample={site:'路心水洼',pool:1,sink:2,slip:1};
    scout.observe(sample,true);state.events.push({...sample,passed:true});facts.lesson=true;
    note('你带车压过水洼，硬底承住了车。沉 2，滑 1 厘米。');
    bot('试过水洼。现在看「'+title()+'」。');return true;
  }
  function study(){
    if(!near('me','shed')||facts.case)return false;
    facts.case=true;note('翻出一张试车单。木板上没有积水，沉 1 厘米，满载却横滑了 5 厘米。');return true;
  }
  function transmit(){
    if(!facts.case||facts.sent)return false;
    const sample={site:'湿木板',pool:0,sink:1,slip:5,source:'guide',passed:false};
    scout.retain(sample,false);state.events.push(sample);facts.sent=true;
    note('已发送湿木板的旧案。');bot('收到外来的试车单。现在看「'+title()+'」。');return true;
  }
  function align(dir){
    if(!near('me','vane')||facts.bridge||!facts.photo)return false;
    if(dir!=='西'){note('两条刻痕没有相交。看看照片里近桩白漆带向哪边落。');return false}
    facts.bridge=true;
    note('白漆的斜线和风标的准星重合了。芦丛后露出一座旧栈桥，两岸都能走。');
    if(aim&&!job.crossing&&!job.final&&!job.reading&&!job.again)plan();
    return true;
  }
  function mark(id){
    if(!facts.photo||!['north','south'].includes(id))return false;
    state.pin=id;note('在照片上圈出'+name(id)+'。');return true;
  }
  // The mirror scans a different bearing on each new survey. Readings
  // are observable only with a stationary receiver at the opposite post.
  function tune(delta){
    if(!near('me','north')||facts.signal||![-1,0,1].includes(delta))return false;
    state.channel=(state.channel+delta+8)%8;
    if(!near('car','south')||aim){
      state.signal=null;note('镜面已对准第 '+(state.channel+1)+' 格。等车停在南桩再读光强。');return false;
    }
    const diff=Math.abs(state.heading-state.channel);
    state.signal=4-Math.min(diff,8-diff);
    if(state.signal<4){note('南桩传回 '+state.signal+' 格信号，试着转动镜面。');return false}
    facts.signal=true;state.pin='relay';
    note('四格满了。反光扫过坡下的草地，一副天线亮了起来。');return true;
  }
  function valid(){
    if(!aim)return;
    if(!job||!route.car)throw Error('缺少行驶计划');
  }
  if(state.heading===null)state.heading=2+Math.floor(Math.random()*5);
  if(save&&state.target){
    if(water(who.car)){
      const y=who.car[1],prior=tracks.car.slice().reverse().map(xy).find(solid);
      who.car=prior??bank(y,false);
    }
    state.target=null;bot('路线已暂停，等你重新指定目的地。');
  }
  return {state,route,title,known,near,walk,send,scoutPoint,cancel,tick,study,teach,transmit,align,mark,tune,
    release,returnToStart,scan,resolve,tomorrow,climate,topics,count:kind=>count(d,kind),get auto(){return auto},
    get probing(){return !!job?.reading&&!job.again&&!job.crossing},
    get revision(){return revision},get active(){valid();return aim}};
}
