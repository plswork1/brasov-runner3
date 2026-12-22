import test from 'node:test';
import assert from 'node:assert/strict';
import { Meta } from '../src/logic/meta.js';
import { createSaveStore, defaultState, sanitizeState } from '../src/logic/save.js';
import { SHOWCASE } from '../src/logic/shop.js';
import { Flight, chargePower, comboLevel, section, HALF } from '../src/logic/sleigh.js';
import { checkpoints, courseLength, newWinter, ornamentCount, partPrice, deerCount, TARGET, MAX_PART, PRICES, GEM_PRICES, FLAKE_VALUE, TIERS, tierOf, changeWinter, sanitizeWinter } from '../src/logic/winter.js';

function setup() {
  const values = new Map();
  const storage = { getItem:k=>values.get(k)??null,setItem:(k,v)=>values.set(k,v),removeItem:k=>values.delete(k) };
  const make=()=>new Meta({store:createSaveStore({storage})});
  const m=make();
  const command=(type,data={})=>m.winterAction({type,...data});
  const advance=to=>command('progress',{level:m.winter.level,from:m.winter.distance,to});
  return { m, make, command, advance };
}

test('old profiles keep the normal wallet, winter starts locked and both prices are mandatory',()=>{
  const old=defaultState();
  delete old.winter;
  old.wallet.coins=777;
  const updated=sanitizeState(old);
  assert.deepEqual(updated.winter,newWinter());
  assert.deepEqual(updated.wallet,old.wallet);
  const {m,make,command,advance}=setup();
  m.bank({coins:49999,crowns:50});
  assert.equal(advance(1),false);
  assert.equal(command('open'),false);
  assert.deepEqual(m.wallet,{coins:49999,crowns:50});
  m.bank({coins:1});
  assert.ok(command('open'));
  assert.deepEqual(m.wallet,{coins:0,crowns:0});
  m.bank({coins:50000,crowns:50});
  assert.equal(make().winterAction({type:'open'}),false);
  assert.deepEqual(make().wallet,{coins:50000,crowns:50});
  m.store.switchProfile('u.second');
  assert.equal(m.winter.open,false);
  m.store.switchProfile('guest');
  assert.ok(m.winter.open);
});

test('each checkpoint pays once even after reload or from a stale tab, next level preserves materials and deer',()=>{
  const {m,make,command,advance}=setup();
  m.bank({coins:50000,crowns:50});
  command('open');
  const other=make();
  assert.equal(command('next'),false);
  for (const [i,to] of checkpoints(1).entries()) {
    assert.ok(advance(to-1));
    assert.equal(ornamentCount(make().winter),i*2);
    const cmd={type:'progress',level:1,from:to-1,to,flakes:18,diamonds:1};
    assert.ok(m.winterAction(cmd));
    assert.equal(other.winterAction(cmd),false);
    assert.equal(ornamentCount(make().winter),[2,4,6,10][i]);
    assert.equal(advance(to),false);
  }
  assert.equal(m.winter.flakes,72);
  assert.equal(m.winter.diamonds,4);
  assert.equal(deerCount(m.winter),4);
  assert.ok(command('next'));
  assert.equal(command('next'),false);
  assert.equal(m.winter.distance,0);
  assert.equal(ornamentCount(make().winter),10);
  assert.equal(make().winter.total,courseLength(1));
  assert.equal(make().winter.flakes,72);
  assert.equal(make().winter.diamonds,4);
  assert.equal(deerCount(make().winter),4);
});

test('only use diamonds as a fallback and never pay twice for the same upgrade rank',()=>{
  const {m,make,command}=setup();
  m.bank({coins:51234,crowns:57});
  command('open');
  const flakes=partPrice(m.winter,'lift').flakes;
  const second=GEM_PRICES[1], diamonds=second+2;
  command('progress',{level:1,from:0,to:500,flakes,diamonds});
  const buy=(rank,currency)=>command('upgrade',{id:'lift',rank,currency});
  assert.equal(buy(0,'diamonds'),false);
  assert.ok(buy(0,'flakes'));
  assert.equal(buy(0,'diamonds'),false);
  assert.equal(buy(1,'flakes'),false);
  assert.ok(buy(1,'diamonds'));
  assert.equal(buy(2,'diamonds'),false);
  assert.deepEqual(make().wallet,{coins:1234,crowns:7});
  assert.equal(make().winter.parts.lift,2);
  assert.equal(m.winter.flakes,0);
  assert.equal(m.winter.diamonds,diamonds-second);
  assert.equal(command('upgrade',{id:'missing',rank:0,currency:'diamonds'}),false);
});

test('one and ten ornaments are exact, separate, saved and never give duplicate costumes',()=>{
  const {m,command,make,advance}=setup();
  m.bank({coins:50000,crowns:50});
  command('open');
  const add=(id,amount)=>command('wheel',{id,amount});
  assert.equal(add('santa',1),false);
  for(const id of ['santa','bradut']) {
    assert.equal(m.buy('boy',id).ok,false);
    assert.equal(m.equip('boy',id),false);
    for(let i=1;i<=15;i++) {
      assert.ok(advance(courseLength(m.winter.level)));
      assert.equal(add(id,9),false);
      if (i===1) for(let j=0;j<10;j++) assert.ok(add(id,1));
      else assert.ok(add(id,10));
      assert.equal(m.equip('boy',id),i===15);
      assert.equal(ornamentCount(m.winter),0);
      assert.ok(command('next'));
    }
    assert.equal(make().winter.wheels[id],TARGET);
    assert.equal(make().cosmetics.equipped.boy,id);
    assert.equal(add(id,1),false);
  }
  assert.equal(m.winter.level,31);
  assert.equal(new Set(make().cosmetics.owned.boy).size,3);
  assert.equal(advance(150000),true);
  assert.equal(add('santa',10),false);
  assert.equal(ornamentCount(m.winter),10);
});

test('invalid winter values cannot grant negative balances or skip buying access',()=>{
  assert.deepEqual(sanitizeWinter({open:1,level:5,parts:{rails:4}}),newWinter());
  const w=sanitizeWinter({open:true,level:1,distance:-5,flakes:Infinity,diamonds:'10',pilot:'bad',parts:{rails:99},wheels:{santa:150}});
  assert.equal(w.distance+w.flakes+w.diamonds+w.wheels.santa,0);
  assert.equal(w.parts.rails,MAX_PART);
  assert.equal(w.pilot,'santa');
  assert.equal(changeWinter({winter:w},{type:'wheel',id:'__proto__',amount:1}),false);
});

test('flight has identical timing and rewards across frame rates and pilots, with skill and power affecting distance',()=>{
  assert.equal(chargePower(1.24),1);
  assert.ok(chargePower(0)<.3);
  const run=(pilot,power,hz,part=0)=>{
    const w=newWinter();
    w.pilot=pilot;
    w.parts.sling=part;
    const f=new Flight(w,power);
    while(!f.done && f.time<100) f.advance(1/hz,false);
    assert.ok(f.done && f.flakes>0);
    return [f.x,f.time,f.flakes,f.diamonds];
  };
  const normal=run('santa',1,30);
  assert.deepEqual(run('bradut',1,120),normal);
  assert.ok(run('bradut',.22,60)[0]<normal[0]);
  assert.ok(run('santa',1,60,8)[0]>normal[0]);
  const w=newWinter();
  assert.equal(deerCount(w),0);
  const f=new Flight(w,.87);
  f.advance(.35,true);
  assert.ok(f.energy<f.tank);
  const stopped=new Flight({...w,distance:courseLength(1)-1},.9);
  stopped.advance(10,true);
  assert.ok(stopped.done);
  assert.equal(stopped.x,courseLength(1));
  assert.notDeepEqual(section(1,1),section(2,1));
  assert.equal(Array.from({length:7},(_,i)=>section(3,i)).flat().filter(o=>o.kind==='diamond').length,1);
});

test('upgrades climb to hundreds of thousands, the multiplier pays per flake and the last rank is diamond',()=>{
  for(const list of [PRICES,GEM_PRICES,FLAKE_VALUE]) assert.ok(list.every((v,i)=>i===0||v>list[i-1]));
  assert.equal(PRICES.length,MAX_PART);
  assert.equal(GEM_PRICES.length,MAX_PART);
  assert.equal(FLAKE_VALUE.length,MAX_PART+1);
  assert.ok(PRICES.at(-1)>=300000);
  const fly=rank=>{
    const w=newWinter();
    w.parts.flakes=rank;
    w.total=1; // (the first flight ever has a guaranteed minimum)
    const f=new Flight(w,1);
    f.advance(60,false);
    return f;
  };
  const plain=fly(0), rich=fly(MAX_PART);
  assert.equal(plain.x,rich.x);
  assert.ok(plain.flakes>=plain.picked+plain.bonus);
  assert.equal(rich.flakes,plain.flakes*FLAKE_VALUE[MAX_PART]);
  for(const names of Object.values(TIERS)) {
    assert.equal(names[tierOf(MAX_PART)],'Diamant');
    assert.equal(names.length,tierOf(MAX_PART)+1);
  }
});

test('a save made before the multiplier keeps its parts and starts the new one at zero',()=>{
  const w=sanitizeWinter({open:true,level:3,parts:{sling:8,rails:2,lift:1,magnet:4}});
  assert.deepEqual(w.parts,{sling:8,rails:2,flakes:0,lift:1,magnet:4});
});

test('the first launch always pays for an upgrade, even the weakest one that never steers',()=>{
  const w=newWinter();
  const f=new Flight(w,.2);
  f.advance(60,false);
  assert.ok(f.done);
  assert.ok(f.flakes>=PRICES[0]);
});

test('steering stays on the track, ramps lift the sleigh and a combo multiplies the flakes',()=>{
  const w=newWinter();
  const f=new Flight(w,1);
  f.steer=1;
  f.advance(1.5,false);
  assert.equal(f.z,HALF);
  f.aim=0;
  f.advance(1.5,false);
  assert.ok(Math.abs(f.z)<1);
  const g=new Flight(w,1);
  g.y=0; g.vy=0; g.z=0;
  assert.ok(g.collect({kind:'ramp',x:0,y:0,z:0}));
  assert.ok(g.vy>10);
  g.combo=20;
  const before=g.flakes;
  assert.ok(g.collect({kind:'flake',x:0,y:1,z:0}));
  assert.equal(g.flakes-before,2);
  g.y=0;
  assert.ok(g.collect({kind:'ice',x:0,y:0,z:0}));
  assert.equal(g.combo,0);
  assert.equal(comboLevel(50),3);
});

test('even a perfect autopilot always lands: no endless run at any rank',()=>{
  for(const rank of [0,5,MAX_PART]) {
    const w=newWinter();
    w.level=21; w.total=1e5;
    for(const k in w.parts) w.parts[k]=rank;
    const f=new Flight(w,1,{rocket:true});
    while(!f.done && f.time<300) {
      const o=f.items.find(i=>!i.used && i.kind!=='ice' && i.x>f.x+f.vx*.2);
      if(o) f.aim=o.z;
      f.advance(1/60,!!o && o.y>f.y+2);
    }
    assert.ok(f.done && f.time<150,`rank ${rank}: ${f.time}`);
  }
});

test('a position saved on the shorter 3.8 routes keeps its share of the level and its ornaments',()=>{
  const old=60400;
  const at=distance=>sanitizeWinter({open:true,level:2,distance,total:60000+distance,wheels:{santa:16}});
  assert.equal(at(old).distance,courseLength(2));
  assert.equal(at(old).wheels.santa,16);
  assert.equal(ornamentCount(at(old/2)),ornamentCount(sanitizeWinter(at(old/2))));
  assert.equal(at(old/2).distance,courseLength(2)/2);
  assert.deepEqual(sanitizeWinter(at(old/3)),at(old/3));
});

test('winter store: gift once a day, boosters are used up by launches, trails are bought once',()=>{
  const {m,make,command}=setup();
  const gift=today=>command('gift',{today});
  assert.equal(gift('2026-12-22'),false);
  m.bank({coins:53000,crowns:50});
  command('open');
  assert.ok(gift('2026-12-22'));
  assert.equal(gift('2026-12-22'),false);
  assert.equal(gift('2026-12-21'),false);
  assert.deepEqual([m.winter.flakes,m.winter.diamonds],[150,3]);
  assert.equal(command('boost',{id:'double'}),false);
  assert.ok(gift('2026-12-23'));
  assert.ok(command('boost',{id:'rocket'}));
  assert.equal(make().winter.boost.rocket,3);
  for(let i=0;i<3;i++) assert.ok(command('launch'));
  assert.equal(command('launch'),false);
  assert.ok(command('deal',{id:'coins'}));
  assert.ok(command('deal',{id:'coins'}));
  assert.equal(command('deal',{id:'coins'}),false);
  assert.equal(m.wallet.coins,0);
  assert.equal(command('trail',{id:'aurora'}),false);
  m.store.update(({winter})=>{winter.diamonds=30;});
  assert.ok(command('trail',{id:'aurora'}));
  assert.equal(command('trail',{id:'aurora'}),false);
  assert.ok(command('trail',{id:'aur'}));
  assert.ok(command('trail',{id:'aurora'}));
  assert.equal(make().winter.diamonds,5);
  assert.equal(command('deal',{id:'__proto__'}),false);
});

test('runner store: one present a day; the packs in lei are only a window and give nothing',()=>{
  let day=22;
  const m=new Meta({store:createSaveStore({storage:null}),now:()=>new Date(2026,11,day,12)});
  assert.deepEqual(m.claimShopGift(),[{type:'coins',amount:300}]);
  assert.equal(m.claimShopGift(),null);
  day=21;
  assert.equal(m.claimShopGift(),null);
  day=23;
  assert.ok(m.claimShopGift());
  assert.equal(m.wallet.coins,600);
  for(const pack of [...SHOWCASE.runner,...SHOWCASE.winter]) {
    assert.equal(m.buy('boy',pack.id).ok,false);
    assert.equal(m.winterAction({type:'deal',id:pack.id}),false);
  }
  assert.equal(m.wallet.coins,600);
});
