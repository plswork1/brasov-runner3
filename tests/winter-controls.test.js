import test from 'node:test';
import assert from 'node:assert/strict';
import { Meta } from '../src/logic/meta.js';
import { createSaveStore } from '../src/logic/save.js';
import { ENTRY, ornamentCount } from '../src/logic/winter.js';
import { WinterEvent } from '../src/ui/winter.js';

// Exercise the real event and scene with no GPU. This checks input and geometry,
// while pixel-level rendering and touch handling still need a browser.
class ElementStub {
  listeners = {};
  style = {};
  dataset = {};
  clientWidth = 390;
  clientHeight = 844;
  classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
  setAttribute() {}
  setPointerCapture() {}
  append() {}
  prepend() {}
  scrollTo() {}
  replaceChildren() {}
  get outerHTML() { return '<svg>' + this.innerHTML + '</svg>'; }
  querySelector() { return new ElementStub(); }
  querySelectorAll(s) {
    return s === '.p-top .p-chip b' ? ['globes','diamonds','flakes'].map(total => ({dataset:{total}})) : [];
  }
  addEventListener(name, fn) { this.listeners[name] = fn; }
  pointer(name, y) {
    this.listeners[name]({ target:{closest:()=>null}, isPrimary:true, button:0, clientY:y, pointerId:100, preventDefault(){} });
  }
}

function setup(t, demo) {
  const mock = {
    window: { addEventListener() {} },
    matchMedia: () => ({ matches:false, addEventListener(){} }),
    document: { createElementNS:()=>new ElementStub(), getElementById:()=>new ElementStub(), createElement:()=>new ElementStub() }
  };
  for (const [key, value] of Object.entries(mock)) {
    const previous = Object.getOwnPropertyDescriptor(globalThis, key);
    Object.defineProperty(globalThis, key, { configurable:true, value });
    t.after(() => previous ? Object.defineProperty(globalThis,key,previous) : delete globalThis[key]);
  }
  const game = {
    state:'menu',
    toMenu() { this.state='menu'; },
    applyCosmetics() {},
    resize() {},
    renderer:{
      domElement:new ElementStub(), info:{reset(){}},
      render(scene, camera) {
        scene.updateMatrixWorld();
        camera.updateMatrixWorld();
        assert(camera.projectionMatrix.elements.every(Number.isFinite));
        scene.traverseVisible(obj=>assert(obj.matrixWorld.elements.every(Number.isFinite)));
      }
    }
  };
  const ui = { startVisible:()=>true, hideAll(){}, el:{start:new ElementStub()}, toast(msg){throw Error(msg);} };
  const sfx = new Proxy({}, {get:()=>()=>{}});
  const data = new Map();
  const storage = demo ? null : { getItem:k=>data.get(k)??null, setItem:(k,v)=>data.set(k,v), removeItem:k=>data.delete(k) };
  const load = () => new Meta({store:createSaveStore({storage})});
  const meta = load();
  const event = new WinterEvent(game,ui,meta,sfx);
  event.demo = demo;
  return { game, meta, event, load };
}

test('polar controls: entry, free pilots, full pull, camera, pause, landing and saved distance', t => {
  const { event, meta, load } = setup(t,false);
  event.enter();
  event.frame(.03);
  event.click('open');
  assert.equal(event.mode,'locked');
  meta.bank(ENTRY);
  event.click('open');
  event.frame(.03);
  assert(event.scene.camera.position.x < -8);
  event.click('help');
  event.click('demo');
  assert.equal(event.w.level,1);
  event.click('back');
  event.click('pilot-bradut');
  event.frame(.03);
  assert(event.scene.pilots.bradut.g.visible);
  assert(!event.scene.pilots.santa.g.visible);
  assert.equal(meta.equip('boy','bradut'),false);
  event.surface.pointer('pointerdown',250);
  event.surface.pointer('pointermove',500);
  event.frame(.03);
  assert.equal(event.power,1);
  event.surface.pointer('pointerup',500);
  assert.equal(event.mode,'air');
  event.frame(.5);
  // There is no side view: the camera stays behind the sleigh and nothing offers another angle.
  assert(event.scene.camera.position.x < -10);
  assert(Math.abs(event.scene.camera.position.z) < 2);
  assert(!event.surface.innerHTML.includes('camera'));
  event.pause();
  assert.equal(event.mode,'pause');
  const checkpoint = load().winter.distance;
  assert(checkpoint>0);
  event.click('resume');
  event.hold('Space');
  event.frame(.1);
  event.release('Space');
  event.frame(50);
  assert.equal(event.mode,'land');
  assert(load().winter.distance>checkpoint);
  event.click('back');
  event.click('pilot-santa');
  event.frame(.01);
  assert(event.scene.pilots.santa.g.visible);
  assert(!event.scene.pilots.bradut.g.visible);
});

test('polar demo: preview both runner outfits without retaining progress', t => {
  const { event, meta, game, load } = setup(t,true);
  meta.bank(ENTRY);
  meta.winterAction({type:'open'});
  game.renderer.domElement={clientWidth:1180,clientHeight:700};
  event.enter();
  event.click('pilot-bradut');
  event.click('help');
  event.click('demo');
  assert.equal(event.w.level,30);
  assert.equal(event.w.pilot,'bradut');
  event.hold('Space');
  event.frame(1.25);
  event.release('Space');
  event.frame(3.1);
  assert.equal(event.mode,'finish');
  assert.equal(ornamentCount(event.w),20);
  for (const id of ['santa','bradut']) {
    event.click('wheel-'+id);
    event.click('add-10');
    assert.equal(event.w.wheels[id],150);
    assert(event.surface.innerHTML.includes('ECHIPEAZĂ'));
  }
  event.click('equip');
  assert.equal(game.state,'menu');
  assert.equal(meta.cosmetics.equipped.boy,'bradut');
  assert.equal(load().winter.open,false);
});
