export function mountSurvey(api){
  const {places,W,H,xy,river,crossings,paintAtlas,paintVehicle,expedition}=api;
  const $=id=>document.getElementById(id),root=$('survey'),panel=$('sheets');
  const name=id=>places[id][2],ids=Object.keys(places);
  const text=(id,t)=>{$(id).textContent=t};
  const slot='meadow.survey.2';
  let world,chosen='hill',last=0,elapsed=0,painting='',stamp=-1,offline=false;
  let held=null,picking=false,startOver=false,freeWalk=false,frameId;
  let clueId=null,focus='',coast=false,speed=1;
  const letter=i=>String.fromCharCode(65+i);
  const kinds=['bird','well','sky'];
  function read(){
    try{const v=JSON.parse(localStorage.getItem(slot));return v?.who&&v.events?v:null}
    catch{offline=true;return null}
  }
  function save(){
    try{localStorage.setItem(slot,JSON.stringify(world.state))}catch{offline=true}
  }
  function el(tag,parent,value,cls){
    const e=document.createElement(tag);
    if(value!==undefined)e.textContent=value;
    if(cls)e.className=cls;
    parent.append(e);return e;
  }
  function button(parent,label,fn,cls){
    const e=el('button',typeof parent==='string'?$(parent):parent,label,cls);
    e.type='button';
    e.onclick=()=>{fn();update()};
    return e;
  }
  function pos(e,[x,y]){
    e.style.left=x*100/W+'%';e.style.top=y*100/H+'%';
  }
  function begin(data){
    world=expedition(api,data);
    chosen=data?.pin??'home';painting='';stamp=-1;clueId=null;focus='';coast=false;
    $('stops').replaceChildren();held=null;picking=false;freeWalk=false;elapsed=0;last=0;
    update();
  }
  function open(records,photo){
    $('field').hidden=true;root.hidden=false;api.pauseHome(true);
    if(!world)begin(read());
    if(records&&!world.state.facts.inherited){
      const s=world.state;
      if(!s.events.length&&!s.target){
        s.events=records.filter(r=>Number.isFinite(r.sink)&&Number.isFinite(r.slip));
        s.facts.sent=s.events.some(r=>r.source==='guide');
        s.facts.photo=photo;s.facts.inherited=true;
        s.radio='收到上次的照片和 '+s.events.length+' 条完整路况。';
        s.log.push(['车',s.radio]);begin(s);
      }else{world.state.note='沿用当前地图和车辙，未覆盖已有试路经验。';update()}
    }
    window.scrollTo(0,0);last=0;frameId=requestAnimationFrame(frame);
  }
  $('atlasExit').onclick=()=>{
    cancelAnimationFrame(frameId);
    held=null;save();root.hidden=true;$('field').hidden=false;api.pauseHome(false);
    $('explore').textContent='继续探索　→';window.scrollTo(0,0);
  };
  function local(){
    return ids.find(id=>world.known(id)&&world.near('me',id));
  }
  function walk(p){
    if(!world.walk(p)){
      world.state.note='水太深。点岸上的空地或地名，我会从能走的地方过河。';
    }
  }
  function send(id){picking=false;world.send(id)}
  function controls(){
    const s=world.state,f=s.facts,at=local(),id=chosen,d=s.valley;
    const c=d.sectors[clueId],topic=world.topics[c?.sign?.kind];
    const near=world.near('me',id);
    const art={home:'original',shed:'original',vane:'bend',stake:'bend',ford:'ford',hill:'hill',north:'beyond',south:'beyond',relay:'beyond',kite:'bend',prism:'hill'};
    const stories={
      home:'点字母调查空地。白羽、水汽和脉冲都可能是误报。打开调查簿，挑一件想改变的事。',
      shed:f.case?'旧单上记着湿木板的教训。赶在车压上石板前发去，也许能少滑一次。':'锈铁门只开了一条缝。门后有一摞泡过水的试车单，车钻不进去。',
      vane:f.bridge?'准星下的旧栈桥露出来了。人和车都能抄近路。':'芦苇里藏着一座桥。台上的准星要对齐坡后近桩的白漆带。',
      stake:f.lesson?'看见水，小车也肯先试一试了。':'积水下是硬地。把车叫到身边，亲自带它压一次，让它学会试地面。',
      ford:'顺着碎石可以徒步过河。西北的石板看起来更近，但上面全是青苔。',
      hill:f.photo?'坡后有两道反光。放大照片，选择下一枚想调查的铜帽。':'坡上一点金光，时隐时现。你可以独自翻坡，也可以让车去拍照，自己去查旧工具棚。',
      kite:f.rope?'渡绳系在北面的旧辙上，能承受人的重量。':'车解不开结。走到红布包旁，看看里面是什么。',
      prism:'旧镜筒里的刻度停在第 '+(s.heading+1)+' 格。北边那道反光也许能用上它。',
      north:'北桩装着能转动的反光镜，得用手调。南边的接收管能告诉你光落得准不准。',
      south:'南桩下伸出一根窄管。车载相机停在这里能读出光强，人可以在北桩调镜。',
      relay:f.done?'旧电台还在播报。“沿着雨走。明早，第三盏灯会亮。”':'最后一道光落在草坡下。天线旁有台老式短波机，谁先去听听？',
    };
    const photo=art[id]==='beyond'&&f.photo;
    const region=c?(clueId<5?'bend':'hill'):photo||art[id]!=='beyond'?art[id]:'hill';
    if($('sceneArt').dataset.region!==region){
      $('sceneArt').src=$(region).src;
      $('sceneArt').dataset.region=region;
    }
    $('scene').querySelector('span').textContent=!c&&photo?'坡后照片 ↗':'区域远景 ↗';
    text('siteName',c?c.find?.title??(c.empty?'空地':topic?.sign??'草间空隙'):name(id));
    const v=s.visits[id];
    text('bearing',near?'我在这里':(v?.includes('me')&&v.includes('car')?'共同到访':v==='me'?'我来过':v==='car'?'车来过':'还没去过')+'　/　'+places[id].slice(0,2).join(' · '));
    text('placeInfo',stories[id]);
    if(c){
      text('bearing',letter(clueId)+' 区　/　'+(c.find?(c.find.actor==='me'?'我发现的':'车发现的'):c.empty?'已排查':c.sign?'有迹象':'待查'));
      text('placeInfo',c.find?.detail??(c.empty?'这片空地没有新的发现。':c.sign?'远看像是'+topic.sign+'。走到近处才能分辨，也可能只是风吹草动。':'一片颜色稍浅的空地。走近一些，看看四周有什么。'));
    }
    for(const k of ['orders','localWork','remote'])$(k).replaceChildren();
    const walking=world.route.me.length;
    const dest=c?c.sign?.pos??c.p:places[id];
    if(api.distance(s.who.me,dest)>3)button('orders',walking&&api.distance(world.route.me.at(-1),dest)===0?'正在前往':'我去这里',()=>{picking=freeWalk=false;walk(dest)},'key');
    if(!world.active&&(c?api.distance(s.who.car,dest)>3:!world.near('car',id)||!s.visits[id]?.includes('car')))button('orders','派车前往',()=>{picking=false;if(c)world.scoutPoint(dest);else send(id)},'warm');
    if(world.auto&&!world.auto.back)button('remote','返航',()=>world.returnToStart());
    if(world.active)button('remote','叫停车',()=>world.cancel());
    if(walking)button('orders','停步',()=>{world.route.me=[]});
    if(f.case&&!f.sent)button('remote','传试车单',()=>world.transmit());
    const work=(label,fn,cls='key')=>button('localWork',label,fn,cls);
    if(!d.project)for(const k of kinds){
      const t=world.topics[k];
      if(world.count(k)===2&&t.home===at)work(t.act,()=>show(k),'warm');
      if(world.count(k)<2&&d.scans?.[k]===undefined&&d.prior!=='sky'){
        if(t.home===at){
          el('p',$('localWork'),t.scan+' · 今天可选一岸，标出'+t.sign+'的位置。');
          for(const east of [false,true])work(east?'查东岸':'查西岸',()=>world.scan(k,east));
        }else if(!walking&&world.auto?.goal===k&&!world.auto.back){
          work('去'+t.tool+t.scan,()=>{chosen=t.home;clueId=null;freeWalk=false;walk(places[t.home])});
        }
      }
    }
    if(at==='shed'&&!f.case)work('翻找旧试车单',()=>world.study());
    if(at==='stake'&&!f.lesson&&!world.active){
      if(world.near('car','stake'))work('带车试水洼',()=>world.teach());
      else if(id!==at)work('叫车到旧桩',()=>send(at));
    }
    if(id==='hill'&&!c&&f.photo)work('标记照片上的铜帽',()=>show('photo'));
    if(at==='vane'&&!f.bridge){
      if(f.photo){
        el('p',$('localWork'),'把准星转向白漆线较低的一端。上北下南。');
        for(const d of ['西','北','东'])work('朝'+d,()=>world.align(d));
      }else el('p',$('localWork'),'还缺坡后的照片。你可以留在台上，派车去反光处。');
    }
    if(at==='north'&&!f.signal){
      const ok=world.near('car','south')&&!world.active;
      el('p',$('localWork'),'镜面 '+(s.channel+1)+' / 8　'+(ok?'光强 '+(s.signal===null?'待测':'▰'.repeat(s.signal)+'▱'.repeat(4-s.signal)):'南桩未接收')+(f.lens?'　标尺 '+(s.heading+1):''));
      work('向左转',()=>world.tune(-1));
      if(ok)work('读光强',()=>world.tune(0));
      work('向右转',()=>world.tune(1));
      if(!world.known('south'))el('p',$('localWork'),'在反光处拍张照片，看看另一枚铜帽在哪里。');
      else if(!ok&&!world.active&&id!=='south')work('派车到南铜帽',()=>send('south'));
    }
    if(f.signal&&!f.done&&(c||id!=='relay'))work('定位电台',()=>{chosen='relay';clueId=null});
    if(f.done)work('回看这趟探索',()=>show('log'));
    $('album').hidden=!f.photo;
    text('fieldNote',s.note);
    $('wander').hidden=!!world.active;
    text('wander',picking?'取消探点':'派车探点');
    text('season','第 '+d.day+' 天　·　'+world.climate.title);
    text('selfDrive',world.auto?'查看车的打算':world.active?'派车中':'让车自己找');
    $('selfDrive').disabled=!!world.active&&!world.auto;
    text('findings',d.project?'下一天 →':kinds.map(k=>world.topics[k].title+' '+world.count(k)+'/2').join('　'));
    const ready=kinds.find(k=>world.count(k)===2&&!d.project);
    $('findings').classList.toggle('available',!!ready||!!d.project);
    text('frequency',world.auto?(world.auto.back?'自主返航':'自主探查　/　'+world.auto.why):world.active?'车载回传　/　前往'+(world.active==='point'?'标记点':name(world.active)):'车载回传　/　已停车');
    text('broadcast',picking?'点地图上的草地或地名，交给车去找。':s.radio);
    text('intent',world.auto?'本趟核查 '+world.auto.found+' 处　·　'+(world.auto.bank===null?'可过河':'仅限本岸'):'');
    text('clue',d.project?'今天已完成'+world.topics[d.project].act+'。可以继续探索，也可以收队过夜。':ready?'两份'+world.topics[ready].title+'记录齐了。亲自去'+world.topics[ready].tool+'，或继续追别的线索。':f.done?'收到电台回信。可以继续补图，也可以在手记里重新出发。':
      f.signal?'草地里亮起了一副天线。去接收信号。':
      f.photo?'两枚铜帽隔草相望。北边的镜子和南边的接收管，能一起用吗？':
      '点草地自由走，点字母查线索。凑齐同类两份记录，试试今天能改变什么。');
    text('surveyCount',Object.keys(s.visits).length+' 处足迹');
  }
  function pins(){
    const s=world.state,d=s.valley;
    const signature=[!!s.facts.rope,!!s.facts.bridge,!!s.facts.photo,!!s.facts.signal,d.project,
      ...d.sectors.map(c=>c.empty?'x':c.find?'y':c.sign?'s':'-')].join();
    if(painting!==signature){
      paintAtlas($('land'),api,s.facts,s.visits,d);painting=signature;
      $('echoes').replaceChildren();
      d.sectors.forEach((c,i)=>{
        if(c.empty)return;
        const pt=c.sign?.pos??c.p;
        const b=button('echoes',letter(i),()=>{
          clueId=i;freeWalk=false;
          if(picking){picking=false;world.scoutPoint(pt)}
        },c.find?'surveyed':c.sign?'sighted':'unknown');
        pos(b,pt);
        if(c.sign){
          const tag=c.find?'✓':{bird:'羽',well:'水',sky:'波'}[c.sign.kind];
          b.textContent=letter(i)+' '+(c.find&&!c.find.real?'×':tag);
          b.classList.toggle('westward',pt[0]>100);
        }
        b.title=c.find?.title??(c.sign?world.topics[c.sign.kind].sign:'待查空地');
        b.setAttribute('aria-label',letter(i)+' 区 '+b.title);
      });
      $('stops').replaceChildren();
      for(const c of crossings){
        if(c.y===28&&!s.facts.bridge)continue;
        pos(el('i',$('stops'),c.y===19&&s.facts.rope?'徒步渡绳':c.site,'passLabel'),[river(c.y),c.y-2.6]);
      }
    }
    for(const id of ids){
      if(!world.known(id))continue;
      let e=$('to-'+id);
      if(!e){
        e=button('stops','',()=>{chosen=id;clueId=null;freeWalk=false;if(picking)send(id)});e.id='to-'+id;
        e.setAttribute('aria-label',name(id));
        el('span',e,name(id));pos(e,places[id]);
      }
      e.classList.toggle('marked',s.pin===id);
      e.setAttribute('aria-pressed',String(clueId===null&&id===chosen));
      e.dataset.by=(s.visits[id]?.length>3?'both':s.visits[id]??'');
      e.classList.toggle('occupied',world.near('me',id)||world.near('car',id));
    }
  }
  function traces(){
    const s=world.state,svg=$('tracks');
    svg.replaceChildren();
    // The scale has no known zero until the remote receiver reads a signal.
    // Only the observed strength drives the beam, never the hidden bearing.
    if(s.facts.signal||world.near('me','north')&&world.known('south')){
      const beam=(from,to,opacity,width)=>{
        const ray=document.createElementNS(svg.namespaceURI,'path');
        ray.setAttribute('d','M'+from[0]*6+','+from[1]*6+' L'+to[0]*6+','+to[1]*6);
        ray.setAttribute('stroke',width>3?'#ffbc26':'#fffbd9');
        ray.style.strokeWidth=width;ray.style.opacity=opacity;
        svg.append(ray);
      };
      const origin=places.north,angle=s.channel*Math.PI/4;
      const tip=[origin[0]+8*Math.sin(angle),origin[1]-8*Math.cos(angle)];
      const light=(a,b,k)=>{beam(a,b,.55*k,7);beam(a,b,k,2)};
      if(s.facts.signal){
        light(origin,places.south,.85);light(places.south,places.relay,.9);
      }else{
        light(origin,tip,1);
        if(s.signal!==null)light(origin,places.south,s.signal/4);
      }
    }
    for(const actor of ['me','car']){
      const color=actor==='me'?'#b34413':'#13605d';
      const path=(points,dash)=>{
        if(points.length<2)return;
        const p=document.createElementNS('http://www.w3.org/2000/svg','path');
        p.setAttribute('stroke',color);p.setAttribute('d','M'+points.map(([x,y])=>[x*6,y*6].join(',')).join('L'));
        p.setAttribute('opacity',dash?'1':'.58');if(dash)p.setAttribute('stroke-dasharray','3 7');svg.append(p);
      };
      path(s.tracks[actor].slice(-1500).map(xy),false);
      path([s.who[actor],...world.route[actor]],true);
      pos($(actor==='me'?'walker':'machine'),s.who[actor]);
    }
    $('walker').classList.toggle('beside',api.distance(s.who.me,s.who.car)<3);
  }
  function update(){
    stamp=world.revision;controls();pins();traces();
    paintVehicle($('machine'),$('original'),{test:true,record:true,camera:true,probing:world.probing});
    save();
  }
  function frame(now){
    if(root.hidden)return;
    if(!document.hidden&&!panel.open&&last){
      elapsed+=Math.min(0.6,(now-last)/1000)*(held?1:speed);
      let moved=false;
      while(elapsed>=.09){
        if(held){
          const p=world.state.who.me.map((n,i)=>n+held[i]);
          if(world.walk(p)&&world.route.me.length>1)world.route.me=[];
        }
        const at=local(),busy=world.active||world.route.me.length;
        if(busy)world.tick(.09);
        moved||=!!busy;
        if(freeWalk&&at!==local()&&local()){chosen=local();clueId=null}
        if(at!==local()||stamp!==world.revision)update();
        elapsed-=.09;
      }
      if(moved)traces();
    }
    last=now;frameId=requestAnimationFrame(frame);
  }
  const arrows={ArrowUp:[0,-1],ArrowDown:[0,1],ArrowLeft:[-1,0],ArrowRight:[1,0]};
  document.addEventListener('keydown',e=>{
    if(root.hidden||panel.open||e.ctrlKey||e.altKey||e.metaKey)return;
    if(arrows[e.key]){
      e.preventDefault();held=arrows[e.key];freeWalk=true;
      if(!e.repeat){
        const p=world.state.who.me.map((n,i)=>n+held[i]);
        if(world.walk(p)&&world.route.me.length>1)world.route.me=[];
        elapsed=.09;
      }
    }else if(e.key==='Escape'&&picking){picking=false;update()}
    else if(e.key==='Escape'&&world.active){world.cancel();update()}
    else if(e.key.toLowerCase()==='j')show('log');
  });
  window.addEventListener('keyup',e=>{if(arrows[e.key])held=null});
  window.addEventListener('blur',()=>{held=null});
  document.addEventListener('visibilitychange',()=>{last=0;if(world&&!root.hidden)save()});
  window.addEventListener('pagehide',()=>{if(world)save()});
  root.querySelector('.chart').onclick=e=>{
    if(e.target.closest('button'))return;
    const b=$('land').getBoundingClientRect();
    const p=[Math.round((e.clientX-b.left)*W/b.width),Math.round((e.clientY-b.top)*H/b.height)];
    if(picking){
      if(world.scoutPoint(p))picking=false;
      else world.state.note='水面不能停车，试试旁边的草地。';
    }else {freeWalk=true;walk(p)}
    update();
  };
  $('wander').onclick=()=>{picking=!picking;update()};
  $('tags').onclick=()=>{
    const quiet=$('stops').classList.toggle('quiet');
    $('echoes').hidden=quiet;
    text('tags',quiet?'显示地名':'隐藏地名');
  };
  function fieldBook(paper,which){
    const d=world.state.valley;
    const p=value=>el('p',paper,value);
    const row=()=>el('div',paper,undefined,'paperActions');
    const heading=value=>el('h2',paper,value);
    const item=(k,title)=>el('h3',paper,world.topics[k].title+'　·　'+title);
    const notes=k=>{
      for(const [i,c] of d.sectors.entries()){
        if(c.find?.kind===k&&c.find.real)p(letter(i)+'　'+(c.find.actor==='me'?'我':'车')+' / '+c.find.title+'　'+c.find.detail);
      }
    };
    el('small',paper,'第 '+d.day+' 天　/　'+world.climate.title+'　·　'+world.climate.note);
    if(which==='search'){
      if(world.auto){
        heading(world.auto.back?'它在返航':'它打算去哪儿？');
        p(world.auto.back?'沿已经试过的路回到出发点。':world.auto.why);
        p('本趟核查 '+world.auto.found+' 处。'+(world.auto.bank===null?'这次允许过河。':'这次只能在出发岸活动。'));
        const a=row();
        if(!world.auto.back)button(a,'现在返航',()=>{world.returnToStart();panel.close()},'key');
        button(a,'就地停车',()=>{world.cancel();panel.close()});
      }else{
        heading('这趟，让它自己挑。');
        p('我会先查近处，看到迹象就重新选路。你可以去别的地方，我们共用一张图。');
        const options=row();
        for(const k of ['',...kinds]){
          const b=button(options,k?world.topics[k].title:'自由巡察',()=>{focus=k;show('search')},focus===k?'key':'');
          b.disabled=!!k&&world.count(k)===2;
        }
        const area=row();
        for(const [value,label] of [[true,'只走本岸'],[false,'两岸都查']]){
          button(area,label,()=>{coast=value;show('search')},coast===value?'key':'');
        }
        p(focus?'优先找'+world.topics[focus].title+'。凑齐一对或范围内已查完就回到出发点。':'核查三处迹象后返回出发点，误报也记一处。');
        button(row(),'自主出发',()=>{picking=false;world.release(focus,coast);panel.close()},'warm');
      }
      if(d.plans.length){
        el('h3',paper,'最近的选点');
        for(const r of d.plans.slice(-5).reverse())p(letter(r.id)+' 区　'+r.why);
      }
      return;
    }
    if(kinds.includes(which)){
      const t=world.topics[which];
      heading(t.act);notes(which);p(t.hint);
      p('蓄电池今天只够启动一台设备。选对以后，其他记录仍可收集。');
      const choices=row();
      const feedback=p('');
      for(const answer of d.choices[which])button(choices,answer,()=>{
        if(world.resolve(which,answer))show('notes');
        else feedback.textContent=world.state.note;
      },'key');
      return;
    }
    heading(d.project?'今天留下的改变':'一块电池，三种用法');
    if(d.project){
      p(world.topics[d.project].reward);
      p('明早你和车从站前出发。保留试路经验和历次发现，重新调查当天的河谷。');
      const a=row();
      if(world.active||world.route.me.length)p('等人车停下后可以进入下一天。');
      else button(a,'收队，进入下一天',()=>{
        const next=world.tomorrow();
        if(next){focus='';panel.close();begin(next)}
      },'key');
    }else p('每个主题两岸各有一份记录。凑齐后亲自操作设备，今天只能启用一台。'+(d.prior==='sky'?'中继已标出所有迹象。':'也能提前去设备旁搜查一岸，把可疑位置发给车。'));
    for(const k of kinds){
      const t=world.topics[k],n=world.count(k);
      item(k,n+'/2　'+t.tool+(d.project===k?'　已完成':''));
      notes(k);
      if(!d.project){
        p(t.benefit);
        if(n===2){
          if(world.near('me',t.home))button(row(),t.act,()=>show(k),'key');
          else button(row(),'走到'+t.tool,()=>{chosen=t.home;clueId=null;walk(places[t.home]);panel.close()},'key');
        }else if(!world.active)button(row(),'让车找'+t.title,()=>{focus=k;show('search')});
      }
    }
    if(d.album.length){
      el('h3',paper,'往日记录');
      for(const r of d.album.slice().reverse()){
        p('第 '+r.day+' 天 · '+world.topics[r.project].act+'　'+r.finds.map(v=>(v.actor==='me'?'我':'车')+' / '+v.title).join('，'));
      }
    }
  }
  function show(which){
    held=null;
    const paper=$('paper'),s=world.state;
    paper.replaceChildren();
    if(which==='search'||which==='notes'||kinds.includes(which)){
      fieldBook(paper,which);
    }else if(which==='log'){
      el('small',paper,'野外手记　/　'+(offline?'仅本页保留':'自动保存在本机'));
      el('h2',paper,s.facts.done?'沿着雨走':'脚印与车辙');
      el('p',paper,'车现在看「'+world.title()+'」。本次陷车或打滑 '+s.failures+' 次。');
      const actions=el('div',paper,undefined,'paperActions');
      button(actions,startOver?'确认清除全部天数和手记':'从第一天重开',()=>{
        if(!startOver){startOver=true;show('log');return}
        panel.close();begin(null);
      });
      const list=el('ol',paper);
      for(const [actor,label] of [...s.log].reverse()){
        const row=el('li',list);row.dataset.by=actor;el('b',row,actor);el('span',row,label);
      }
    }else{
      const photo=which==='photo',plate=el('div',paper,undefined,'plate');
      const img=el('img',plate);img.src=photo?$('beyond').src:$('sceneArt').src;
      if(photo){
        for(const [id,x,y] of [['north',14.3,67],['south',68,61]]){
          const mark=button(plate,'',()=>{world.mark(id);chosen=id;clueId=null;panel.close()});
          el('span',mark,name(id));mark.style.left=x+'%';mark.style.top=y+'%';
        }
        el('small',paper,s.facts.photo==='car'?'车载回传　/　坡背后':'亲眼所见　/　坡背后');
        el('h2',paper,'还有两枚铜帽。');
        el('p',paper,'点远处的铜帽，圈出下一站。近处的白漆斜线，是给风标台留的记号。');
      }else el('p',paper,'区域远景　/　'+(clueId===null?name(chosen)+'附近':clueId<5?'西岸':'东岸'));
    }
    if(!panel.open)panel.showModal();
    panel.scrollTop=0;
  }
  panel.onclose=()=>{last=0;startOver=false};
  $('fold').onclick=()=>panel.close();
  $('scene').onclick=()=>show($('sceneArt').dataset.region==='beyond'?'photo':'region');
  $('album').onclick=()=>show('photo');
  $('atlasLog').onclick=()=>show('log');
  $('selfDrive').onclick=()=>{
    if(focus&&world.count(focus)===2)focus='';
    show('search');
  };
  $('findings').onclick=$('collections').onclick=()=>show('notes');
  $('pace').onclick=()=>{
    speed=speed===1?3:1;
    text('pace',speed===1?'常速':'三倍速');
  };
  return {open};
}
