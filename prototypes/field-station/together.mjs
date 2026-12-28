import { createMeadowMotion } from '../../site/src/scripts/meadow/meadow-motion.mjs';
import { ambience } from './sound.mjs';
import { createScout, trial, describe } from './scout.mjs';
import { vehicle, paintVehicle, placeVehicle } from './companion.mjs';
import { expedition, places, W, H, distance, xy, river, crossings } from './expedition.mjs';
import { paintAtlas } from './atlas.mjs';
import { mountSurvey } from './survey.mjs';
import { mountGrove } from './grove-ui.mjs';

export function start(data) {
  const $ = id => document.getElementById(id);
  const main=$('field'),book=$('book');
  const reduce=matchMedia('(prefers-reduced-motion: reduce)');
  const photos=['original','bend','ford','hill','beyond'];
  const methods = {8:'record',4:'test',7:'improve'};
  const notes = {
    0:['第一次同行','你决定想去哪里。它替你探路。能不能过，由真正落到地上的车轮回答。','把每趟的打算、尝试和结果分开记。'],
    8:['先让车留下足迹','把试脚、试轮和整车承重的结果记在一处。只记下“通过”，下次就不知道为什么。','檐下记录器　／　工具袋夹页','接上记录器'],
    4:['路亮，不一定会陷','镜头只能看见积水。先伸出试脚，再让小轮轻轻转一下。最后看车承不承得住。','旧桩边　／　试脚下沉和车轮打滑是两件事。','放下试脚和试轮'],
    1:['给它一个目的地','带回坡背后的一张照片。路由它自己挑。过不去就掉头，碰见拿不准的事情就叫我。','不跨越坡后的水道。看见了，也先留在照片里。','把相机交给它'],
    5:['把滑过的那次也带上','试过的好路和坏路都要留下。下次换了办法，让那些曾经出过错的地方再考它一次。','旧桩的试车记录　／　湿木板不陷，轮子却能横滑。','把旧记录传给车'],
    7:['再遇见，就换个走法','从判断错的那一步开始。换一种看路的办法，先拿过去走通和没走通的地方都试一遍。','如果没有一种办法说得通，就停下。','让它自己复试、修正'],
  };
  // Spatial anchors and the unladen measurements the rover can observe.
  const road=(site,x,y,distance,pool,sink,slip)=>({site,x,y,distance,pool,sink,slip});
  const legs=[
    {
      name:'临水旧桩',image:'bend',horizon:.501,origin:[.437,.944],stop:[.639,.655],target:[.568,.567],
      roads:[road('岸边草痕',.342,.82,15,0,7,1),road('路心水洼',.505,.847,9,1,2,1),road('坡边干路',.651,.805,18,0,1,1)],
    },
    {
      name:'坡脚浅沟',image:'ford',horizon:.50,origin:[.462,.935],stop:[.585,.602],target:[.655,.526],
      roads:[road('沟边旧辙',.237,.713,13,0,6,1),road('长苔石板',.487,.746,15,0,1,6),road('碎石浅滩',.745,.761,19,1,2,1)],
    },
    {
      name:'最后一道坡',image:'hill',horizon:.49,origin:[.473,.934],stop:[.61,.55],target:[.63,.462],
      roads:[road('浅砾路',.254,.718,21,1,3,2),road('深车辙',.492,.69,12,1,7,1),road('裸岩',.765,.655,14,0,1,4)],
    }
  ];

  // Outcomes belong to the world. They are read only at contact, never during route choice.
  function axle(site) {
    switch(site) {
      case '路心水洼':case '碎石浅滩':case '浅砾路':return [true,'浅水下是硬地，车轮稳稳地压过去了。'];
      case '坡边干路':return [true,'绕了小半圈。草脊上的路很结实。'];
      case '长苔石板':case '裸岩':return [false,'石头撑住了车，轮子却在打滑。车退了回来。'];
      case '岸边草痕':case '沟边旧辙':case '深车辙':return [false,'草皮下面是软泥。车身一沉，又退回来了。'];
      default:throw Error('未测路面');
    }
  }
  let scout, place='poster', back='yard', leg=0, phase='pick', auto=false, goal=false;
  let diary=[],pages=[],page=0,seen=new Set(),tried=new Set();
  let crossed=[], chosen=null, last='', task=null, memo='';
  let shared=false,staying=false;
  let paused=false, still=false, pending=false, camera=null, oldFocus;
  const abort=new AbortController();
  const air=ambience($('sound'),abort.signal);
  function gear() {
    const {tools}=scout.state();
    return {record:tools.record,test:tools.test,probing:phase==='probe',camera:goal};
  }
  const setText=(id,text)=>{$(id).textContent=text};
  const show=(id,on)=>{$(id).toggleAttribute('hidden',!on)};
  const equipped=n=>n===5&&shared||n===0||n===1&&goal||scout.state().tools[methods[n]];
  const area=()=>legs[leg];
  const isField=()=>place==='walk';
  const nowStamp=()=>({poster:'檐下',yard:'檐下',walk:area().name,photo:'坡背后'}[place]);
  function write(text) {
    diary.push({place:nowStamp(),text});
    $('journal').classList.add('fresh');
  }
  function find(n) {
    if(!pages.includes(n)){
      pages.push(n);
      $('journal').classList.add('fresh');
    }
  }
  function fresh(){
    scout=createScout();shared=staying=false;pages=[0];page=0;seen=new Set();
    back='yard';leg=0;goal=auto=false;last='';memo='';diary=[];crossed=[];
    tried=new Set();phase='pick';chosen=null;task=null;pending=false;
    diary.push({place:'檐下',text:'初抵原野。我和一台灰绿色的机器人，停在最后一盏檐灯下。'});
  }

  // One pending physical action. Reading, leaving the cover and hiding the tab
  // freeze the same instant. There are no background completions to flush.
  function later(ms,callback){
    task={left:reduce.matches?Math.max(430,ms*.63):ms,callback,last:performance.now()};
  }
  function halt(){
    task=null;auto=false;pending=false;
  }
  let lastAir=0;
  function tick(now) {
    if(!main.hidden && !document.hidden && !book.open && place!=='poster' && !still) {
      if(task){
        task.left-=Math.max(0,Math.min(80,now-task.last));
        task.last=now;
        if(task.left<=0){const cb=task.callback;task=null;cb()}
      }
      if(now-lastAir>160) {
        lastAir=now;
        air(.16,now/1000,.5+.4*Math.sin(now/3500),0,place==='walk'&&leg<2?1:5,false,0);
      }
    }else if(task)task.last=now;
    requestAnimationFrame(tick);
  }
  function change(to) {
    if(to==='poster'){back=place;still=false}
    place=to;main.dataset.place=to;
    render(true);
  }
  function button(parent,id,label,fn,style='') {
    const b=document.createElement('button');
    b.type='button';b.id=id;b.className=style;b.textContent=label;
    b.addEventListener('click',fn);$(parent).append(b);return b;
  }
  const act=(id,label,fn,primary=false)=>button('actions',id,label,fn,primary?'strong':'');
  function pin(id,x,y,label,fn,type=''){
    const b=button('pins',id,'',fn,'point '+type);
    b.style.left=100*x+'%';b.style.top=100*y+'%';
    b.setAttribute('aria-label',label);
    b.innerHTML='<span class="pin" aria-hidden="true"></span><span class="label" aria-hidden="true">'+label+'</span>';
    return b;
  }
  function title(where,headline,story,cue=''){
    setText('eyeline',where);setText('heading',headline);setText('story',story);setText('cue',cue);
  }
  function foot(line,detail=''){
    const box=$('feedback');
    box.replaceChildren(document.createTextNode(line));
    if(detail){const small=document.createElement('small');small.textContent=detail;box.append(small)}
  }
  function guide(n){find(n);openBook(n)}
  function syncMotion(){
    const cover=place==='poster'||place==='yard';
    show('weather',cover);show('motion',!!camera&&cover&&!reduce.matches);
    if(camera)camera.pause(paused||!cover||book.open);
    setText('motion',paused?'继续动态':'暂停动态');
  }

  function render(focus=false) {
    const home=place==='poster';
    main.classList.toggle('clean',still);
    $('art').setAttribute('aria-pressed',String(still));setText('art',still?(home?'显示标题':'显示标记'):'只看画面');
    show('cover',home);show('chapters',home);
    for(const id of ['voice','bar','leave','journal','sound'])show(id,!home);
    setText('enter',back==='yard'&&!scout.state().tools.record?'第一次同行':'继续同行');
    const current=home||place==='yard'?'original':staying?'bend':isField()?area().image:'beyond';
    for (const id of photos) show(id,id===current);
    syncMotion();
    $('pins').replaceChildren();$('actions').replaceChildren();
    show('rover',place==='yard'||isField()&&!staying);show('trail',isField()&&!staying);
    if(place==='yard') station();
    if(!home&&staying)sideView();
    else if(isField()) {
      walk();
      if(auto&&leg>0)act('stay','回看旧桩',switchView);
    }else if(place==='photo')photo();
    if(focus&&!book.open) (home?$('enter'):$('heading')).focus({preventScroll:true});
  }


  function sideView(){
    const part=scout.state();
    const stalled=phase==='stopped'||!auto;
    title('第一日　/　旧桩旁','你还在水弯。',shared?
      '木板上的旧轮印，已经发给了它。河对面的风标还在。':
      '水退了一点。最靠近脚边的木板上，露出两道横着的轮印。',
      shared?'它会自己决定，旧办法还管不管用。':'桩后的工具袋里，有一张关于这两道印子的试车记录。');
    pin('plank',.464,.916,shared?'湿木板记录':'横着的轮印',()=>guide(5),'item');
    if(place==='photo'){
      foot('对讲机响了。它传回来一张照片。','照片来自铜帽桩。');
      act('return-camera','打开照片',switchView,true);
    }else{
      const action=phase==='try'?'靠近'+chosen.site:phase==='probe'?'试探'+chosen.site:phase==='read'?last:
        phase==='pass'?'已通过'+chosen.site:stalled?'它停下了。':'正在看路。';
      foot('车端　·　'+area().name+'　'+action,part.title);
      act('return-camera',stalled?'回到车边':'看车载画面',switchView,true);
    }
  }
  function switchView(){
    staying=!staying;
    render(true);
  }
  function transmit() {
    if(shared)return;
    const old=scout.state().rule;
    const accepted=scout.retain({site:'旧桩的湿木板',pool:0,sink:1,slip:5},false);
    if(!accepted)return;
    shared=true;
    diary.push({place:'旧桩旁',text:'传去的是旧试车记录。硬木板没有下陷，满载时轮子横滑。'});
    const next=scout.state();
    last=old!==next.rule?'看过湿木板的记录后，它改看「'+next.title+'」。':'湿木板的旧记录，已经留作复试。';
    diary.push({place:'车端',text:last});
    find(7);
    $('journal').classList.add('fresh');
  }

  function station(){
    const ready=equipped(8);
    const parked=$('rover');
    parked.dataset.image='yard';
    placeVehicle(parked,(vehicle.x+vehicle.width/2)/1920,(vehicle.y+vehicle.sole)/1080,vehicle.horizon/1080,(vehicle.y+vehicle.sole)/1080,false);
    paintVehicle($('cart'),$('original'),gear(),true);
    title('第一日　/　檐下','你们刚到。','雨停了。右边檐下那台灰绿色的小机器人，眼下只会跟着你走。',ready?'记录器已经接好。沿路去看看那根木桩。':'它的右侧箱门上，夹着一页纸。');
    pin('kit',.831,.72,ready?'记录器':'车上的夹页',()=>guide(8),ready?'':'item');
    pin('stake',.207,.705,'去临水旧桩',()=>{
      leg=0;place='walk';write('沿维护路到了水边。上游的风标还露在草尖上。');
      last=memo='';change('walk');
    });
    foot(ready?'出发前的两条旧记录都带上了。':'沿着眼前的路，带它走第一段。',ready?'一段硬路能过，一处泥坑会陷。':'点选场景中的纸页或地点。');
    act('inspect','看看机器人',()=>openBook(0));
    if(ready)act('show-kit','看出发记录',()=>guide(8));
    else act('see-kit','取下夹页',()=>guide(8));
  }

  const point=a=>[a.x,a.y];
  function locate(legData){
    const isBack=phase==='pick'||phase==='stopped';
    const xy=phase==='pass'?legData.stop:isBack?legData.origin:point(chosen);
    const rover=$('rover');
    const route=[legData.origin,...(isBack?[]:[point(chosen)]),...(phase==='pass'?[xy]:[])];
    const x=xy[0],y=xy[1];
    const animate=!reduce.matches && rover.dataset.image===legData.image;
    rover.dataset.image=legData.image;
    placeVehicle(rover,x,y,legData.horizon,legData.origin[1],animate);
    paintVehicle($('cart'),$('original'),gear());
    $('path').setAttribute('d',route.map(([u,v],i)=>(i?'L':'M')+(1600*u)+' '+(900*v)).join(' '));
  }

  function markPick(i) {
    if(phase!=='pick'&&phase!=='stopped')return;
    const item=area().roads[i];if(!item)return;
    const belief=scout.sight(item);
    foot(item.site+'　·　'+(tried.has(item.site)?'这里已经试过了。':belief===null?'车拿不准。':belief?'车觉得能走。':'车想避开这里。'),
      item.pool?'能看见积水。':'看起来没有积水。');
  }

  function walk() {
    const here=area(),which=leg+1,caption='第一日　/　'+here.name+(auto?'　·　车载回传':'');
    const state=scout.state();
    const learning=state.tools.improve;
    locate(here);
    if(phase==='pass'){
      const lastStep=crossed.at(-1);
      const take=lastStep.auto?'它选了':'你带它走了';
      const heading=leg===0?'坡上，有什么在闪。':leg===1?'水留在了身后。':'原来是铜帽上的光。';
      title(caption,heading,take+lastStep.site+'。'+memo,
        auto&&leg!==2?'它还在往前探。':leg===0?'可以一起走，也可以留在这里，把相机交给它。':'');
      if(!auto){
        if(leg===0&&equipped(4)&&equipped(8)&&!shared)pin('plank',.465,.91,'横着的轮印',()=>guide(5),'item');
        pin('glint',...here.target,leg===2?'看看坡后':'反光点',()=>leg===2?nextLeg():guide(1));
      }
      foot(last||'这一步走稳了。',lastStep.auto?'车在自己找路。':'你们仍在一起。');
      if(auto)act('interrupt','叫它等一等',interrupt);
      else {
        if(pages.includes(7)&&!learning)act('amend','看车辙补记',()=>guide(7));
        act('follow',leg===2?'一起看坡后':'接着带路',nextLeg);
        if(leg!==2)act('send','让车自己去',()=>goal?release():guide(1),true);
      }
      return;
    }
    if (phase==='try'||phase==='probe'||phase==='read'){
      const wet=chosen.pool?'有积水':'没有积水';
      const expected=scout.sight(chosen);
      if(phase==='try'){
        title(caption,chosen.site,auto?'它想从这里过。':'你把小车领到这里。',wet+'。'+(expected===null?'还得试试地面。':expected?'按旧经验，车觉得能走。':'按旧经验，车会避开这里。'));
        foot(equipped(4)?'到路边再放下试脚。':'车轮在试地面。');
      }else if(phase==='probe'){
        title(caption,chosen.site,memo,last);
        foot('试脚和小轮刚刚碰到地面。');
      }else{
        title(caption,last||chosen.site,memo,state.changes.length&&learning?'现在它会看　'+state.title+'。':'');
        foot('这段路，'+(auto?'它自己试过了。':'你陪它试过了。'));
      }
      if(auto)act('interrupt','叫它等一等',interrupt);
      return;
    }
    const held=phase==='stopped';
    if (held) {
      title(caption,'它停下来等你。',memo,last);
    } else if(auto) {
      title(caption,leg===2?'它先到了坡下。':'它在看路。','眼前的路，它还没有走过。','这次它看的是　'+state.title+'。');
    } else {
      const story=leg===0?'木板前有一片水洼。你要带它穿过浅水，还是从草边绕过去？':
        leg===1?'旧车辙、沾青苔的石板、还有一片碎石浅滩。':'风吹开草叶。前面的光，已经近得能看清了。';
      title(caption,leg===0?'带它走过第一片水。':leg===1?'路被水切开了。':'就差一段了。',story,
        !equipped(4)&&leg===0?'桩上还有一页野外指南。':'在画面上选一条路。');
    }
    if (auto) {
      foot(last||'它会自己试路，拿不准时再回来。',learning?'它会用过去的车辙复试新走法。':'');
      act('interrupt','叫它等一等',interrupt);return;
    }
    if(leg===0)
      pin('guide-post',.233,.679,equipped(4)?'试轮笔记':'桩上的夹页',()=>guide(4),equipped(4)?'':'item');
    if(!equipped(8)&&leg===0)pin('guide-kit',.77,.74,'记录器夹页',()=>guide(8),'item');
    here.roads.forEach((item,i)=>{
      const target=pin('way-'+i,item.x,item.y,item.site,()=>attempt(item),'route'+(tried.has(item.site)?' past':''));
      target.addEventListener('pointerenter',ev=>{if(ev.pointerType!=='touch')markPick(i)});
      target.addEventListener('focus',()=>markPick(i));
    });
    foot(last||(leg===0?'点一下地面，领它试路。':'你也可以接手，亲自选一条路。'),
      '车的想法　'+(state.uncertain?'还拿不准。':state.title+'就能过。'));
    if(!equipped(8))act('log','接上记录器',()=>guide(8));
    else if(!equipped(4))act('sense','看看试脚',()=>guide(4));
    else if(pages.includes(7)&&!learning)act('amend','试试它的新办法',()=>guide(7),true);
    if(leg!==0 && !state.uncertain)act('handoff',goal?'让它接着试':'让车自己去',()=>goal?release():guide(1),!pages.includes(7)||learning);
  }

  function attempt(road,plan={site:road.site,mode:'lead'}) {
    if(place!=='walk'||!['pick','stopped'].includes(phase)||pending)return;
    pending=true;phase='try';chosen=road;last=memo='';
    const trained=plan.mode!=='lead';
    const run=trial(scout,plan,road,{
      probe:()=>({sink:road.sink,slip:road.slip}),
      weigh:site=>axle(site)[0]
    });
    run.next();
    render();
    later(890,progress);
    function progress(){
      const startState=scout.state();
      const result=run.next().value;
      if(result.event==='probe'){
        phase='probe';
        memo='试脚下沉 '+result.sink+' 厘米。试轮打滑 '+result.slip+' 厘米。';
        last=result.thought===false?'照它现在的想法，这里过不去。':'车准备把重量放上去。';
        render();later(1250,progress);return;
      }
      if(result.event==='stop'){
        auto=pending=false;phase='stopped';memo='试轮的结果不全。';last='请你先来看看。';render();return;
      }
      if(result.event==='detour'){
        tried.add(road.site);
        phase='read';last='这次，它提前停了。';
        memo='没有把整车压上去。它想再看一条路。';
        write('在'+road.site+'只探了地，没把车压上去。没有把猜想记成实测。');
        render();
        later(1650,()=>{pending=false;phase='pick';render();if(auto)later(920,choose)});
        return;
      }
      const {passed}=result,source=axle(road.site)[1];
      const mismatch=result.thought!==null&&result.thought!==passed;
      const after=scout.state();
      const changed=after.rule!==startState.rule;
      const detail=equipped(4)?'试脚下沉 '+road.sink+' 厘米，试轮打滑 '+road.slip+' 厘米。':'';
      write((trained?'车自己挑了':'我带它试了')+road.site+'。'+detail+source);
      memo=source;
      last=(result.thought===null?'还拿不准':mismatch?(passed?'它看走了眼，浅水下有路。':'这次，它猜错了。'):passed?'车轮站稳了。':'这条路过不去。');
      if(changed) {
        const item=after.changes.at(-1);
        last='它重新试了 '+item.count+' 条记录。';
        write('改了一回。原先看「'+item.before+'」，复试后改看「'+item.after+'」。');
      }
      if(mismatch&&result.recorded) find(7);
      tried.add(road.site);
      phase='read';
      render();
      later(changed?2360:1370,()=>{
        pending=false;
        if(passed){
          phase='pass';
          crossed.push({site:road.site,auto:trained});
          if (auto) later(1730,nextLeg);
        }else if(auto&&(!equipped(7)||result.uncertain||!result.recorded)) {
          auto=false;phase='stopped';
          last=result.uncertain?'旧记录里有冲突，这次由你带路。':
            !equipped(8)?'记录器还没接上。':!equipped(4)?'光看水面分不清。':'可以用这一回的车辙，试出一个更好的办法。';
        }else{
          phase='pick';
          if(auto)later(1080,choose);
        }
        render();
      });
    }
  }

  function choose() {
    if(!auto||phase!=='pick')return;
    const open=area().roads.filter(item=>!tried.has(item.site));
    const pick=scout.approach(open);
    if(!pick){
      phase='stopped';auto=false;
      memo='按现在的判断，它找不到能走的路。';last='没有继续冒险。';render();return;
    }
    attempt(open.find(r=>r.site===pick.site),pick);
  }

  function release(){
    if(pending||!isField())return;
    goal=auto=true;
    if(phase==='pass'){nextLeg();return}
    phase='pick';
    later(1650,choose);render();
  }
  function interrupt(){
    if(!auto)return;
    staying=false;
    if(phase==='try'||phase==='probe'){task=null;pending=false;phase='pick';chosen=null;}
    auto=false;
    if(!pending)task=null;
    last='你叫停了小车。';render();
  }
  function nextLeg(){
    if(!isField()||phase!=='pass'||pending)return;
    if(leg===2){
      const alone=crossed[crossed.length-1].auto;
      memo=alone?'它的镜头先到了坡背后。':'我们一起翻过坡肩。';
      halt();change('photo');
      write(memo+'水道在这里分开了，远处的雨还没有停。');
      return;
    }
    leg++;phase='pick';tried=new Set();chosen=null;last=memo='';
    if(auto)later(2070,choose);
    render(true);
  }
  function photo() {
    const autonomous=crossed.at(-1).auto, solo=crossed.slice(1).every(c=>c.auto);
    title(autonomous?'第一日　/　车载相机':'第一日　/　坡背后',
      solo?'它先看见了这场雨。':autonomous?'它先翻过了坡。':'你们一起到了。',autonomous?
        '镜头里，河分成了许多条。远处还有两枚同样的铜帽。':'第一枚铜帽在脚下。隔着水，还有两枚。');
    foot(crossed.map((d,i)=>(d.auto?'车':'我')+' · '+d.site).join('　→　'),
      '两枚铜帽都可以标在下一趟的地图上。');
    act('onward','带着经验展开地图',()=>survey.open(scout.state().records.slice(2),autonomous?'car':'me'),true);
    act('restart','重新同行',()=>{fresh();change('yard')});
    if(goal&&!scout.state().uncertain)act('again','保留经验再走一次',()=>{
      leg=0;crossed=[];phase='pick';tried=new Set();chosen=null;memo=last='';auto=true;
      change('walk');write('再走水弯。这一次从第一步就交给它。');later(1800,choose);
    });
    act('report','翻看车辙',()=>openBook(0),true);
  }

  const sketch=(num)=>{
    const paths={
      0:'M12 68Q114 46 163 70T330 50M22 48L45 24L70 45V64M29 45H67M37 60V48H49V59M145 60V29M138 33H158M235 49l28 -18 25 18M304 56V32l5 -4 6 4v20',
      8:'M57 53V22H134V55H57L45 63H146L134 55M64 29H102V47H64ZM111 34H124M111 41H124M146 63C219 80 181 31 235 35M224 24H298V53H224ZM270 24V53M231 24V9M263 24L268 4M231 34L242 41H257L263 32M230 55v9h12v-9M277 55v9h12v-9M284 31H294V45H284Z',
      4:'M30 67Q67 63 77 68T123 64M44 54H137M72 50V24H104V50M88 18V43M83 38L88 44L93 38M177 67H269M210 42a22 22 0 1 0 44 0a22 22 0 1 0 -44 0M224 42H241M233 34V50M255 43H291L285 39M286 47L291 43',
      1:'M16 71Q76 17 136 57T239 38L277 19 310 55M46 52Q104 14 159 46T271 12M271 6V41M253 21H292M54 37V65M48 44H62',
      5:'M38 69L84 19H212L248 69ZM113 19L87 68M161 19L180 68M62 39L220 53M70 33L218 46M248 14L291 20L260 31M291 20L212 11',
      7:'M70 43C70 9 168 10 168 43Q168 72 128 71H112M78 34L70 45L63 35M202 46C202 9 299 12 299 43Q299 72 256 70H235M280 29l20 14 8-18M211 49L228 66L256 31'
    };
    return '<svg viewBox="0 0 340 86" aria-hidden="true"><path d="'+paths[num]+'"/></svg>';
  };
  function showFittings(left) {
    const parts=gear();
    const description=[
      parts.record && '右舱的记录器',
      parts.test && (parts.probing?'落地的试脚和试轮':'底盘下的试脚和试轮'),
      parts.camera && '两根短杆之间的相机',
    ].filter(Boolean);
    const compare=document.createElement('ul');
    compare.className='compare';
    function portrait(label,tools) {
      const line=document.createElement('li');
      const canvas=document.createElement('canvas');
      const name=document.createElement('small');
      canvas.setAttribute('aria-hidden','true');
      name.textContent=label;
      paintVehicle(canvas,$('original'),tools);
      line.append(canvas,name);compare.append(line);
    }
    portrait('初抵原野',{});
    if(description.length)portrait('现在',parts);
    const detail=document.createElement('p');detail.className='fittings';
    detail.textContent=description.length?'装上了'+description.join('、')+'。':'灰绿色的箱体，两根高低不同的短杆。橙色的线从左边接到中间。';
    left.querySelector('svg').replaceWith(compare,detail);
    if(scout.state().changes.length){
      left.querySelector('.marginal').textContent='现在它会看「'+scout.state().title+'」。';
    }
  }
  function openBook(n){
    if(!book.open){
      oldFocus=document.activeElement;
      book.showModal();main.setAttribute('data-notebook-open','');
    }
    if(n!==undefined&&pages.includes(n))page=pages.indexOf(n);
    fillBook();
    $('shut').focus({preventScroll:true});
  }
  function fillBook(){
    const n=pages[page],chapter=data.chapters[n],text=notes[n],state=scout.state();
    seen.add(n);
    $('journal').classList.toggle('fresh',pages.some(p=>!seen.has(p)));
    const left=$('left'),right=$('right');
    left.innerHTML='<small>野外指南　/　'+chapter.label+' · '+chapter.title+'</small><h3>'+text[0]+'</h3><p>'+text[1]+'</p>'+sketch(n)+'<p class="marginal">'+text[2]+'</p><a target="_blank" rel="noopener" href="'+chapter.url+'">翻到书中原章 ↗</a>';
    if(n===0)showFittings(left);
    const details = n===5?'工具袋里的旧记录':n===0?'同行记':n===8?'檐下的两次试车':n===4?'这段路怎么量':n===1?'相机里的约定':'车辙补记';
    right.innerHTML='<small>随身手记　/　'+nowStamp()+'</small><h3>'+details+'</h3>';
    const put=(text,cls='')=>{
      const item=document.createElement('p');item.textContent=text;item.className=cls;right.append(item)
    };
    if(n===0){
      for (const row of [...diary].reverse()) put('〔'+row.place+'〕'+row.text);
    }else if(n===8){
      put('不积水的硬路，通过。下过雨的泥坑，陷车。');
      put('只凭这两次，车以为只要没有积水就能走。');
      if(equipped(8))put('记录器已接好。随车留下的完整试路记录有 '+(state.records.length-2)+' 条。','ink');
    }else if(n===4){
      put('试脚下沉，能看出地软不软。试轮打滑，能看出车抓不抓得住地。');
      if(!equipped(8))put('把记录器也接上，车才有旧记录可查。','ink');
      if(equipped(4))put('试脚与试轮已经放下。','ink');
      for(const row of state.history.filter(x=>x.sink!==undefined).reverse()){
        put(row.site+'　沉 '+row.sink+' 厘米，滑 '+row.slip+' 厘米。'+(row.passed?'能走。':'退回。'));
      }
    }else if(n===1){
      put('去看坡上发光的东西。拍下它背后的原野，把照片传回来。');
      put('我可以留在原地。只要叫停，它就把选路的事交还给我。','marginal');
      if(goal)put('已经交代过这趟的目的。','ink');
    }else if(n===5){
      put('站里曾有一辆满载的车在这块板上滑过。板上没有积水，试脚只沉了 1 厘米，试轮却滑了 5 厘米。');
      put(shared?'它已经收到了这条旧记录。':!equipped(8)||!equipped(4)?'把记录器和试轮接好，才能和今天的试车作比较。':'它连石板也要走。告诉它以前发生过的事，也许这回就不用再滑一次。','marginal');
    }else if(n===7){
      const bad=state.history.find(row=>row.recorded&&row.thought!==row.passed);
      if(bad)put(bad.site+'。'+(bad.thought?'它以为能走，承重时却退了回来。':'它想绕行，轮子却稳稳地站住了。'));
      if(!equipped(7))put('把这次不一样的结果也留下。它会换种办法，把过去试过的路重新核一遍。');
      else {
        put(state.uncertain?'现有办法都解释不通，车已停下。':'现在会看「'+state.title+'」。','ink');
        for(const c of [...state.changes].reverse()){
          put(c.at+'　'+(c.status==='changed'?'从「'+c.before+'」改成「'+c.after+'」。':'未能改好。')+'复试 '+c.count+' 份记录。');
          const rejected=c.tried.find(x=>x.failures.length);
          if(rejected)put('试过「'+describe(rejected.rule)+'」，在'+rejected.failures[0]+'上说不通，没采用。','marginal');
        }
      }
    }
    if(n!==0&&!equipped(n)){
      const canUse=n===5?equipped(8)&&equipped(4)&&place!=='photo':!pending&&(n!==1||(isField()&&(leg>0||phase==='pass')));
      if(canUse){
        const b=button('right','apply',text[3],()=>applyPage(n),'apply');
        right.insertBefore(b,right.children[2]);
      }
    }
    left.scrollTop=right.scrollTop=$('spread').scrollTop=0;
    setText('page',(page+1)+' / '+pages.length);
    $('prev').disabled=page===0;$('next').disabled=page===pages.length-1;
  }
  function applyPage(n){
    if(n===5){transmit();book.close();render();return}
    if(n===1) {
      write('拍下发光处背后的原野。这一段，让它自己选路。');
      goal=true;book.close();release();return;
    }
    const before=scout.state().title;
    scout.use(methods[n]);
    const state=scout.state();
    const change=(state.title!==before);
    last=n===8?'把试路的经过留在一处。':n===4?'试脚和试轮放下了。':change?'它改了主意。现在看「'+state.title+'」。':'它会核对自己走过的路。';
    write(last);
    book.close();render();
    if(n===7&&phase==='stopped'&&goal&&!state.uncertain)release();
  }
  book.addEventListener('close',()=>{
    main.removeAttribute('data-notebook-open');
    if(oldFocus?.isConnected&&!oldFocus.hidden)oldFocus.focus({preventScroll:true});
    else $('journal').focus({preventScroll:true});
  });
  $('enter').onclick=()=>change(back);
  $('rover').onclick=()=>{if(!still)openBook(0)};
  $('art').onclick=()=>{still=!still;render()};
  $('motion').onclick=()=>{paused=!paused;syncMotion()};
  $('journal').onclick=()=>openBook(pages.find(n=>!seen.has(n))??0);
  $('shut').onclick=()=>book.close();
  $('prev').onclick=()=>{if(page>0){page--;fillBook()}};
  $('next').onclick=()=>{if(page<pages.length-1){page++;fillBook()}};
  $('leave').onclick=()=>change('poster');
  document.addEventListener('keydown',e=>{
    if(main.hidden)return;
    if(book.open) {
      if(e.key==='ArrowLeft')$('prev').click();
      if(e.key==='ArrowRight')$('next').click();
      return;
    }
    if(e.key==='Escape'){
      if(still){still=false;render()}
      else if(auto)interrupt();
      else if(place!=='poster')change('poster');
    }
    if(place==='poster'||still||e.ctrlKey||e.altKey||e.metaKey||e.repeat)return;
    if(e.key.toLowerCase()==='j')$('journal').click();
    if(isField()&&!auto&&!pending&&!staying&&['pick','stopped'].includes(phase)&&/^[123]$/.test(e.key))$('way-'+(Number(e.key)-1))?.click();
  });

  fresh();render();
  const survey=mountSurvey({expedition,places,W,H,distance,xy,river,crossings,paintAtlas,
    paintVehicle,createScout,trial,pauseHome:on=>{if(on)camera?.pause(true);else syncMotion()}});
  $('explore').onclick=()=>survey.open();
  if(data.pines){
    const forest=mountGrove({images:data.pines,paintVehicle,ambience,pause:on=>{if(on)camera?.pause(true);else syncMotion()}});
    $('intoGrove').hidden=false;
    $('intoGrove').onclick=forest;
    if(location.hash==='#grove')forest();
  }
  if(location.hash==='#map')survey.open();
  requestAnimationFrame(tick);
  if(!reduce.matches){
    createMeadowMotion({art:$('original'),canvas:$('weather'),maskUrl:data.mask,skyUrl:data.sky,
      onState(){},signal:abort.signal}).then(instance=>{camera=instance;syncMotion();if(main.hidden)camera.pause(true)})
      .catch(()=>{camera=null;show('weather',false)});
  }
}
