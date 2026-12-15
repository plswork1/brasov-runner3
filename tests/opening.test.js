import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Opening, DURATION } from '../src/view/opening.js';
import { PlayerView } from '../src/view/playerView.js';
import { PlayerState } from '../src/logic/playerState.js';
import { BearView } from '../src/view/bearView.js';
import { BIOMES } from '../src/logic/biomes.js';
import { buildTampa } from '../src/view/scenery/tampa.js';
import { Game } from '../src/game.js';

test('Mountain sign uses the plain S',()=>{
  const hill=buildTampa();
  assert.ok(hill.getObjectByName('BRASOV'));
  assert.equal(hill.getObjectByName('BRAȘOV'),undefined);
});

for (const map of BIOMES) test('Opening: '+map.id,()=>{
  const scene=new T.Scene(), boy=new PlayerView(scene), bear=new BearView(scene);
  const p=new PlayerState(), opening=new Opening(scene);
  boy.setRide(map.ride,!!map.winter);
  bear.setMode(map.bear || 'run');
  for(const aspect of [.46,1.78]){
    let growls=0,tosses=0,splashes=0;
    const sfx={growl(){growls++},lane(){tosses++},splash(){splashes++}};
    const camera=new T.PerspectiveCamera(aspect<1?82:58,aspect,.1,300);
    opening.begin(map.id);
    for(let i=0;i<=189;i++){
      camera.position.set(0,5.6,8.6);
      camera.lookAt(0,.9,-9);
      boy.update(p,1/60,{speed:0,riding:true,state:'intro'});
      opening.time=i/60;
      opening.draw(boy,bear,camera,1/60,sfx);
      camera.updateMatrixWorld();
      const prop=opening.prop;
      assert.ok(bear.root.position.z>boy.root.position.z, 'bear must be behind the player');
      if(map.id==='tractorul'){
        if(i===20) assert.ok(boy.body.position.x>.75 && prop.visible && prop.parent===boy.bike);
        if(i===160) assert.ok(!prop.visible && Math.abs(boy.body.position.x)<.01);
      }
      if(map.water && i===60){
        assert.equal(prop.children.length,15);
        for(const duck of prop.children.slice(0,3)){
          const position=duck.position.clone().project(camera);
          assert.ok(Math.abs(position.x)<1 && Math.abs(position.y)<1,'duck visible');
        }
      }
      assert.ok(prop.position.toArray().every(Number.isFinite));
      if(i===36 || i===82){
        const face=boy.head.getWorldPosition(new T.Vector3()).project(camera);
        assert.ok(Math.abs(face.x)<1 && Math.abs(face.y)<1);
        const point=prop.position.clone().project(camera);
        assert.ok(Math.abs(point.x)<1 && Math.abs(point.y)<1);
      }
      if(i===82){
        assert.ok(bear.root.visible);
        const dir=new T.Vector3(0,0,-1).applyQuaternion(boy.head.getWorldQuaternion(new T.Quaternion()));
        assert.ok(dir.z>0,'looking back');

        const point=bear.root.position.clone().add(new T.Vector3(0,1.2,0)).project(camera);
        assert.ok(Math.abs(point.x)<1 && Math.abs(point.y)<1, 'bear inside frame '+point.x);
        const head=boy.head.getWorldPosition(new T.Vector3()).project(camera);
        assert.ok(Math.abs(point.x-head.x)>.12, 'bear not hidden behind rider');
      }
    }
    assert.equal(opening.time,DURATION);
    assert.deepEqual([growls,tosses,splashes],[1,1,map.water?1:0]);
    assert.ok(camera.position.distanceTo(new T.Vector3(0,5.6,8.6))<1e-5);
    opening.end();
    assert.equal(opening.prop,null);
    assert.equal(opening.props.size,1);
  }
});

test('Skip and timed completion can only launch once',()=>{
  let starts=0;
  const game=Object.assign(Object.create(Game.prototype),{
    state:'intro', opening:{end(){}},skipIntro:{},bearView:{reset(){}},
    ui:{showHud(){},setBear(){},setMuted(){}},sfx:{start(){starts++}},
    meta:{settings:{hints:100}},emit(){}
  });
  game.actions.enter();
  game.finishIntro();
  assert.equal(starts,1);
  assert.equal(game.state,'playing');
  assert.equal(game.skipIntro.hidden,true);
});
