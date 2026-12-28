// A surveyor can see terrain patches on the chart. Only local observations
// enter the notebook passed to the planner. No truth table enters rank().
export const topics={
  bird:{title:'候鸟',sign:'白羽',home:'vane',act:'转动引鸟旗',tool:'风标台',unit:'栖地',
    scan:'架镜观鸟',benefit:'引回鹭群，次日能循鸟声发现更远的迹象。',today:'昨天引来的鹭群还在。今天能循着鸟声发现更远的迹象。',
    hint:'环志上留了东西方向，另一群鸟的影子指向南北。合起来才知道该往哪边引。',
    reward:'鹭群落进芦苇了。明早循鸟声找线索，感知距离增加。'},
  well:{title:'泉水',sign:'水汽',home:'stake',act:'接通暗渠',tool:'临水旧桩',unit:'泉眼',
    scan:'听水辨泉',benefit:'排走积水，今天和明天都能走旧栈桥。',today:'暗渠还在排水。今天仍可走旧栈桥。',
    hint:'取上游与下游的水位差，把旧桩的闸门降到对应的刻度。',
    reward:'暗渠引走积水，旧栈桥露出来了。明天仍能从这里过河。'},
  sky:{title:'气球',sign:'脉冲',home:'shed',act:'接通中继',tool:'旧工具棚',unit:'探空记录',
    scan:'调谐天线',benefit:'恢复探空气球的坐标，次日出发前就能看到两岸的迹象。',today:'昨晚的中继已标出两岸的迹象，还得去现场辨别真伪。',
    hint:'白天发短码，夜里发长码。按白天、夜里的顺序接好两根线。',
    reward:'探空气球的坐标恢复了。明早能提前看清两岸所有异常迹象。'},
};
export const weather=[
  {title:'雨后',fav:'well',note:'青苔打滑，积水会反光。'},
  {title:'晴秋',fav:'bird',note:'北边的芦苇旧辙晒干了，车能走近路。'},
  {title:'薄雾',fav:'sky',note:'能见度低，南滩仍可通行。'},
];
// Separated from paths and existing labels. Some are empty every day.
export const patches=[[10,9],[29,24],[8,62],[39,69],[36,36],[68,14],[74,46],[91,66],[111,32],[111,48]];
export function makeDay(seed,day=1,album=[]){
  let z=seed>>>0;
  const rand=n=>{z=(Math.imul(1664525,z)+1013904223)>>>0;return Math.floor(z/4294967296*n)};
  function shuffle(input){
    const a=input.slice();
    for(let i=a.length-1;i>0;i--){const j=rand(i+1);[a[i],a[j]]=[a[j],a[i]]}
    return a;
  }
  const season=(day-1)%weather.length,prior=album.at(-1)?.project;
  const x=rand(2)?'东':'西',y=rand(2)?'南':'北',high=6+rand(4),low=1+rand(4);
  const a=rand(2)?'红':'蓝',b=rand(2)?'白':'黄';
  const rows={
    bird:[['环志羽','脚环内侧刻着「向'+x+'」。'],['过境群','长队贴着水面往'+y+'飞。']],
    well:[['上游泉','石上的水痕在第 '+high+' 格。'],['下游泉','芦根旁的水痕在第 '+low+' 格。']],
    sky:[['昼间舱','短码线是'+a+'色。'],['夜间舱','长码线是'+b+'色。']],
  };
  const sectors=patches.map(p=>({p})),truth={};
  for(const offset of [0,5]){
    const order=shuffle([0,1,2,3,4].map(i=>i+offset));
    const list=[...shuffle(['well','sky','bird']),weather[season].fav];
    list.forEach((kind,i)=>{
      const id=order[i],at=patches[id];
      const [title,detail]=i===3?['误报',{bird:'风吹开了芦花。',well:'沾露水的石头，没有泉眼。',sky:'断铁丝在风里发响。'}[kind]]:rows[kind][offset?1:0];
      truth[id]={pos:[at[0]+(rand(2)?4:-4),at[1]+rand(5)-2],kind,title,detail,real:i!==3};
      if(prior==='sky')sectors[id].sign={kind,pos:truth[id].pos};
    });
  }
  const levels=shuffle([2,3,4,5,6,7,8].filter(n=>n!==high-low)).slice(0,2);
  const choices={bird:['东北','东南','西北','西南'],well:shuffle([high-low,...levels].map(n=>n+' 格')),
    sky:['红白','红黄','蓝白','蓝黄']};
  return {day,seed,album,season,prior,sectors,truth,choices,
    answers:{bird:x+y,well:(high-low)+' 格',sky:a+b},project:null,plans:[],misses:0};
}
export const count=(d,kind)=>d.sectors.filter(c=>c.find?.real&&(!kind||c.find.kind===kind)).length;
// A directional instrument can locate signals, including decoys. It cannot
// identify the source, verify a reading or add a record from afar.
export function sweep(d,kind,east,right){
  const hits=[];
  d.sectors.forEach((c,id)=>{
    const item=d.truth[id];
    if(item?.kind!==kind||right(item.pos)!==east||c.find)return;
    c.sign={kind,pos:item.pos};
    hits.push(id);
  });
  return hits;
}
export function sense(d,pos,actor,dist){
  const changes=[];
  const range=d.prior==='bird'?35:d.season===2?14:23;
  d.sectors.forEach((c,id)=>{
    if(c.find)return;
    const item=d.truth[id];
    if(!item){
      if(!c.empty&&dist(c.p,pos)<=3){c.empty=true;changes.push({id,empty:true})}
      return;
    }
    if(!c.sign&&dist(item.pos,pos)<=range){
      c.sign={kind:item.kind,pos:item.pos};changes.push({id,sign:true});
    }
    if(dist(item.pos,pos)<=3){
      c.find={...item,actor};changes.push({id,find:c.find});
      if(!item.real)d.misses++;
    }
  });
  return changes;
}
// Rank from the public chart alone. Unknown patches get a coverage score.
// A high match can outweigh a shorter drive, or prompt an en-route turn.
export function rank(sectors,{pos,goal,bank,friend,season,dist,right}){
  const candidates=[];
  sectors.forEach((c,id)=>{
    if(c.find||c.empty)return;
    const target=c.sign?.pos??c.p,kind=c.sign?.kind;
    const across=right(target)!==right(pos);
    if(bank!==null&&right(target)!==bank)return;
    if(goal&&kind&&kind!==goal)return;
    const found=kind?sectors.filter(r=>r.find?.real&&r.find.kind===kind):[];
    const pair=found.length===1&&right(found[0].find.pos)!==right(target);
    // Each pair spans both banks. Another echo on a verified bank is noise.
    if(kind&&found.some(r=>right(r.find.pos)===right(target)))return;
    const leave=friend&&dist(friend,target)<5;
    if(leave)return;
    const why=!kind?'还没有近照':pair?'能补齐'+topics[kind].title+'记录':
      goal?'符合委托的'+topics[kind].sign:topics[kind].sign+'值得核实';
    const weight=kind?(90+(pair?85:0)+(kind===weather[season].fav?18:0)+(goal?70:0)):0;
    candidates.push({id,target,kind,why,score:weight-dist(pos,target)-(across?36:0)});
  });
  return candidates.sort((a,b)=>b.score-a.score)[0]??null;
}
export function finish(d,kind,answer){
  if(d.project||count(d,kind)!==2||d.answers[kind]!==answer)return false;
  d.project=kind;return true;
}
export function rollover(d){
  const archive={day:d.day,season:d.season,project:d.project,seed:d.seed,
    finds:d.sectors.flatMap(c=>c.find?.real?[{actor:c.find.actor,title:c.find.title}]:[])};
  return makeDay((Math.imul(d.seed,1103515245)+12345)>>>0,d.day+1,[...d.album,archive]);
}
