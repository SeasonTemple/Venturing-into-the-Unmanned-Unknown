import assert from 'node:assert/strict';
import { test } from 'node:test';
import { vehicle, placeVehicle } from '../prototypes/field-station/companion.mjs';
import { createScout, trial } from '../prototypes/field-station/scout.mjs';

const crossing = [
  { site: '旧车辙', pool: 0, sink: 6, slip: 0, distance: 12 },
  { site: '石板', pool: 0, sink: 1, slip: 6, distance: 9 },
  { site: '碎石滩', pool: 1, sink: 2, slip: 1, distance: 17 },
];
const loadTests = [false, false, true];

function prepared() {
  const scout = createScout();
  for (const tool of ['record','test','improve']) scout.use(tool);
  return scout;
}

// Replay the public route protocol until the first actual axle contact.
// Rejected sites are visited and tested, never prefiltered on hidden readings.
function firstContact(scout, terrain) {
  const remaining = [...terrain];
  while (remaining.length) {
    const plan = scout.approach(remaining);
    if (!plan) return null;
    const index = remaining.findIndex(row => row.site === plan.site);
    assert.ok(index >= 0);
    const [ground] = remaining.splice(index, 1);
    let called = false;
    const action = trial(scout, plan, ground, {
      probe: () => ({ sink: ground.sink, slip: ground.slip }),
      weigh: () => { called = true; return undefined; },
    });
    const steps = [...action];
    assert.deepEqual(steps.map(s => s.event), ['approach', 'probe']);
    if (called) return ground.site;
  }
  return null;
}

test('方法装上去，车还没凭空学会走水路', () => {
  const scout = prepared();
  assert.equal(scout.state().rule, 1);
  assert.equal(scout.state().changes.length, 0);
  assert.deepEqual(scout.approach(crossing), { site: '石板', mode: 'go' });
  assert.equal(scout.guess(crossing[2]), false);
});

test('人送来湿木板的旧反例，车第一次遇到石板时可以在承重前停下',()=>{
  const sample={site:'维护记录里的湿木板',pool:0,sink:1,slip:5};
  const run=send=>{
    const scout=prepared();
    scout.observe({site:'水洼',pool:1,sink:1,slip:1},true);
    if(send){
      assert.equal(scout.retain(sample,false),true);
      assert.equal(scout.retain(sample,false),false);
      assert.equal(scout.state().records.at(-1).source,'guide');
      assert.equal(scout.state().history.length,1);
    }
    const rock=crossing[1];
    let loaded=0;
    const iter=trial(scout,scout.approach([rock]),rock,{
      probe:()=>rock,weigh:()=>{loaded++;return false},
    });
    let step;
    do{step=iter.next()}while(!step.done);
    return [step.value.event,loaded,scout.state().rule];
  };
  assert.deepEqual(run(false),['contact',1,6]);
  assert.deepEqual(run(true),['detour',0,6]);
});

test('不同示范改变下一次选择，相同目标可以有不同经历', () => {
  const direct = prepared(), bypass = prepared();
  direct.observe({site:'水洼', pool:1, sink:1, slip:0}, true);
  bypass.observe({site:'草脊', pool:0, sink:2, slip:1}, true);
  const fork = [crossing[0],crossing[2]];
  assert.equal(firstContact(direct, fork), '碎石滩');
  assert.equal(firstContact(bypass, fork), '旧车辙');
  assert.equal(direct.state().changes[0].before, bypass.state().title);
});

test('只试过会下陷的路，还会在石板上犯第二种错误，再从实际结果纠正', () => {
  const scout = prepared();
  assert.equal(scout.observe(crossing[0],false).thought,true);
  assert.equal(scout.state().rule,2);
  assert.equal(scout.observe(crossing[1],false).thought,true);
  assert.equal(scout.state().rule,6);
  assert.equal(firstContact(scout, crossing),'碎石滩');
  assert.deepEqual(scout.state().changes.map(x=>x.count),[3,4]);
  for (const {tried} of scout.state().changes) {
    assert.ok(tried.slice(0,-1).every(x=>x.failures.length));
    assert.deepEqual(tried.at(-1).failures,[]);
  }
  assert.ok(scout.state().changes[1].tried.some(x=>x.failures.includes('旧车辙')));
  assert.equal(scout.observe(crossing[2],true).thought,true);
  assert.equal(scout.state().changes.length,2);
});

test('少接一个工具就没有完整的自纠过程，补装也不能编造过去的读数', () => {
  for (const missing of ['test','record','improve']) {
    const scout = createScout();
    for (const tool of ['test','record','improve']) if (tool!==missing) scout.use(tool);
    scout.observe(crossing[0],false);
    assert.equal(scout.state().rule,1);
    scout.use(missing);
    assert.equal(scout.state().rule,missing==='improve'?2:1);
    assert.equal(scout.state().records.length,missing==='improve'?3:2);
    assert.equal(scout.state().history[0].sink,missing==='test'?undefined:6);
  }
});

test('发生无法解释的反例时停止自主决策，不能删除坏例子来通过', () => {
  const scout = prepared();
  scout.observe(crossing[2],true);
  const other = {...crossing[2],site:'暗洞'};
  scout.observe(other,false);
  assert.equal(scout.state().uncertain,true);
  assert.equal(scout.approach(crossing),null);
  assert.equal(scout.guess(crossing[2]),null);
  assert.equal(scout.state().records.length,4);
  assert.equal(scout.state().changes.at(-1).status,'uncertain');
});

test('换地名、换顺序和距离，遇到新读数也能走通。只在接到结果之后使用它', () => {
  for (const order of [[0,1],[1,0]]) {
    const scout = prepared();
    for (const i of order) scout.observe(crossing[i],loadTests[i]);
    const options = [
      {site:'A', pool:1, sink:3, slip:2, distance:22},
      {site:'B', pool:0, sink:5, slip:1, distance:1},
      {site:'C', pool:0, sink:2, slip:5, distance:8},
    ];
    for (const index of [0,1,2]) {
      for(const row of options) {
        Object.defineProperty(row,'passed',{get(){throw Error('提前读到了结果')},configurable:true});
      }
      assert.equal(firstContact(scout, options),'A');
      options.push(options.shift());
    }
    for (const pool of [0,1]) for (let sink = 0;sink<9;sink++) for(let slip=0;slip<8;slip++){
      assert.equal(scout.guess({site:'新地形',pool,sink,slip}),[0,1,2,3].includes(sink)&&[0,1,2].includes(slip));
    }
  }
});

test('交叉检查不能被修改后的回执、畸形输入或缺测绕过', () => {
  const scout=prepared();
  assert.throws(()=>scout.use('constructor'));
  assert.throws(()=>scout.approach([{...crossing[0],distance:-1}]));
  for (const key of ['pool','sink','slip']) for(const v of [undefined,NaN,Infinity,-1,'1']){
    assert.throws(()=>scout.observe({...crossing[1],[key]:v},true));
  }
  assert.throws(()=>scout.observe(crossing[1],1));
  assert.equal(scout.state().records.length,2);
  const input={...crossing[0]};
  scout.observe(input,false);
  input.sink=0;
  const old=scout.state();
  old.records[2].sink=0;
  old.changes[0].tried.length=0;
  assert.equal(scout.state().records[2].sink,6);
  assert.ok(scout.state().changes[0].tried.length);
});


test('未走到位置不能读试脚，未独立承重不能生成走通过的记录', () => {
  const scout = prepared(), calls = [];
  scout.observe(crossing[0],false);
  const ground = {
    site:'看得见的积水',pool:1,distance:2,
    get sink(){throw Error('远处取得了试脚')},
    get slip(){throw Error('远处取得了试轮')},
    get passed(){throw Error('远处取得了实测')},
  };
  const plan = scout.approach([ground]);
  assert.deepEqual(plan,{site:ground.site,mode:'test'});
  const action = trial(scout,plan,ground,{
    probe:site=>{ calls.push('probe '+site); return {sink:2,slip:1}; },
    weigh:site=>{ calls.push('weigh '+site); return true; },
  });
  assert.deepEqual(action.next().value,{event:'approach',site:ground.site,thought:null});
  assert.equal(calls.length,0);
  assert.equal(action.next().value.event,'probe');
  assert.deepEqual(calls,['probe '+ground.site]);
  assert.equal(scout.state().history.length,1);
  assert.equal(action.next().value.event,'contact');
  assert.deepEqual(calls,['probe '+ground.site,'weigh '+ground.site]);
  assert.equal(scout.state().history.length,2);
  assert.equal(action.next().done,true);
});

test('试探后绕开或被召回时不凭空写入反例，缺读数时停止',()=>{
  const scout=prepared();
  scout.observe(crossing[0],false);
  const ground=crossing[0], plan=scout.approach([ground]);
  const denied=()=>assert.fail('还没有承重');
  const abort=trial(scout,plan,ground,{probe:()=>ground,weigh:denied});
  abort.next();abort.next();abort.return();
  assert.equal(abort.next().done,true);
  const bad=trial(scout,plan,ground,{probe:()=>null,weigh:denied});
  bad.next();
  assert.equal(bad.next().value.reason,'missing');
  const blocked=trial(scout,plan,ground,{probe:()=>ground,weigh:denied});
  blocked.next();blocked.next();
  assert.equal(blocked.next().value.event,'detour');
  assert.equal(scout.state().history.length,1);
});

test('走过水洼和只走干路的车，面对同一片软地时实际压上车身的次数不同',()=>{
  const run=wet=>{
    const scout=prepared(),outcomes=[];
    scout.observe({site:'带路',pool:wet?1:0,sink:1,slip:1},true);
    const ground=crossing[0];
    const action=trial(scout,scout.approach([ground]),ground,{
      probe:()=>ground,
      weigh:()=>{outcomes.push('load');return false},
    });
    let r;
    do {r=action.next()} while(!r.done);
    return [r.value.event,outcomes.length,scout.state().rule];
  };
  assert.deepEqual(run(false),['contact',1,2]);
  assert.deepEqual(run(true),['detour',0,2]);
});

test('轻试以后才收到旧记录，也在整车承重前重查决定', () => {
  for (const learned of [true, false]) {
    const scout = prepared();
    if (learned) scout.observe(crossing[0], false);
    const rock = crossing[1];
    const plan = scout.approach([rock]);
    assert.equal(plan.mode, learned ? 'test' : 'go');
    const action = trial(scout, plan, rock, {
      probe: () => rock,
      weigh: () => assert.fail('旧记录已经推翻原判断'),
    });
    assert.equal(action.next().value.event, 'approach');
    assert.equal(action.next().value.thought, true);
    const before = scout.state().history;
    scout.retain({site:'旧栈板', pool:0, sink:1, slip:5}, false);
    assert.equal(action.next().value.event, 'detour');
    assert.deepEqual(scout.state().history, before);
  }
});

test('候选、出发地点和行动类型不符时不调用环境', () => {
  const scout = prepared();
  assert.throws(() => scout.approach(null), TypeError);
  for (const plan of [{site:'别处',mode:'go'},{site:'石板',mode:'bad'},null]) {
    assert.throws(() => trial(scout, plan, crossing[1], {}).next(), /地点或领路方式不符/);
  }
});

test('右侧檐下的箱式机器人在相邻近景保持原稿尺度，远处等比缩小', () => {
  assert.deepEqual([vehicle.x, vehicle.y, vehicle.width, vehicle.height], [1654, 710, 148, 174]);
  assert.equal(vehicle.y + vehicle.sole, 880);
  const element = { style: {} };
  const size = (y, horizon, near) => {
    placeVehicle(element, 0.5, y, horizon, near, false);
    return parseFloat(element.style.width) * 19.2;
  };
  const home = size(880, 584, 880);
  assert.ok(Math.abs(home - 148) < 1e-6);
  assert.equal(size(.944, .501, .944), home);
  assert.ok(Math.abs(size(.7, .5, .9) - home / 2) < 1e-6);
});
