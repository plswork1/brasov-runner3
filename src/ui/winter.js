import { PolarScene } from '../view/polarScene.js';
import { chargePower, comboLevel, Flight, GIFT_FLAKES, HALF, PERFECT } from '../logic/sleigh.js';
import { dayKey } from '../logic/dates.js';
import { courseLength, deerCount, giftReady, ornamentCount, partPrice, reached, ROUTES, zoneAt } from '../logic/winter.js';
import { demoNote } from './showcase.js';
import { eventBadge, cabinPanel, popup, number } from './polarPanels.js';

const STEER={ArrowLeft:-1,KeyA:-1,ArrowRight:1,KeyD:1};
const LAUNCH='ȚINE ȘI LANSEAZĂ';
const COMBO=['','','COMBO ×2','SUPER COMBO ×3'];

export class WinterEvent {
  constructor(game,ui,meta,sfx) {
    Object.assign(this,{game,ui,meta,sfx});
    this.keys=new Set();
    this.touch=null;
    const badge=this.badge=document.createElement('button');
    badge.id='btn-winter';
    badge.type='button';
    badge.onclick=()=>this.enter();
    const el=this.surface=document.createElement('section');
    el.id='polar';
    el.hidden=true;
    el.setAttribute('aria-label','Expediția polară');
    document.getElementById('app').append(el);
    const media=matchMedia('(min-width:900px) and (min-aspect-ratio:5/4)');
    const dock=()=> {
      const holder=media.matches?document.querySelector('.menu-side'):ui.el.start;
      holder.prepend(badge);
    };
    media.addEventListener('change',dock);
    dock();
    this.refresh();
    el.addEventListener('click',e=>{
      const button=e.target.closest('button');
      if(button?.dataset.pack) {
        this.sfx.tap();
        return demoNote(this.surface);
      }
      if(!button?.dataset.p || button.disabled) return;
      if(button.dataset.p!=='hold') this.click(button.dataset.p);
    });
    el.addEventListener('pointerdown',e=>{
      if(!e.isPrimary || e.button!==0) return;
      const button=e.target.closest('button');
      if(button && button.dataset.p!=='hold') return;
      // In the air a quick sideways swipe only steers; holding still lifts the sleigh (see `frame`).
      if(this.mode==='air' && !button) { if(this.held) return; this.touch=0; }
      else if(!this.hold('pointer')) return;
      this.sfx.unlock();
      e.preventDefault();
      this.pointer=e.pointerId;
      this.startX=e.clientX;
      this.startAim=this.flight?.aim ?? this.flight?.z ?? 0;
      this.startY=e.clientY;
      this.pullHeight=Math.min(220,Math.max(76,el.clientHeight*.24));
      this.canDrag=!button;
      el.setPointerCapture(e.pointerId);
    });
    el.addEventListener('pointermove',e=>{
      if(this.pointer!==e.pointerId) return;
      if(this.mode==='air') {
        const dx=e.clientX-this.startX;
        if(Math.abs(dx)<8 && this.flight.aim===null) return;
        if(this.touch!==null && Math.abs(dx)>14) this.touch=null;
        this.flight.aim=Math.max(-HALF,Math.min(HALF,this.startAim+dx/Math.min(520,el.clientWidth)*HALF*2.6));
        return;
      }
      if(!this.canDrag || this.mode!=='hub') return;
      const dy=e.clientY-this.startY;
      if(dy>9 || this.pulling) {
        this.pulling=true;
        this.power=Math.max(0,Math.min(1,dy/this.pullHeight));
      }
    });
    el.addEventListener('pointerup',e=>{
      if(this.pointer!==e.pointerId) return;
      if(this.mode==='air') this.resetHold();
      else if(this.pulling && this.power<.06) this.resetHold();
      else this.release('pointer');
    });
    for(const ev of ['pointercancel','lostpointercapture']) el.addEventListener(ev,e=>{
      if(this.pointer===e.pointerId) this.resetHold();
    });
    for(const ev of ['keydown','keyup']) window.addEventListener(ev,e=>{
      if(el.hidden || e.altKey || e.ctrlKey || e.metaKey) return;
      e.stopImmediatePropagation();
      if(e.code==='Escape' || e.code==='KeyP') {
        e.preventDefault();
        if(ev==='keydown' && !e.repeat) this.click(this.mode==='air'?'pause':'back');
      } else if(this.mode==='air' && STEER[e.code]) {
        e.preventDefault();
        if(ev==='keyup') this.keys.delete(e.code); else this.keys.add(e.code);
        this.flight.aim=null;
        this.flight.steer=[...this.keys].reduce((a,k)=>a+STEER[k],0);
      } else if(e.code==='Space' || e.code==='ArrowUp' || e.code==='KeyW') {
        if(this.mode!=='hub' && this.mode!=='air') return;
        e.preventDefault();
        if(ev==='keyup') this.release(e.code);
        else if(!e.repeat) this.hold(e.code);
      }
    },true);
  }
  get w(){return this.meta.winter;}
  refresh(){this.badge.innerHTML=eventBadge(this.w);}
  enter(costume) {
    if(this.game.state!=='menu' || !this.ui.startVisible()) return;
    this.meta.sync();
    this.scene ??= new PolarScene();
    this.sfx.tap();
    this.ui.hideAll();
    this.game.state='winter';
    this.game.resize();
    this.slow=this.slowN=this.slowTimes=0;
    this.surface.hidden=false;
    this.profile=this.meta.store.profile;
    if(this.w.open && Object.hasOwn(this.w.wheels,costume)) {
      this.wheel=costume;
      return this.show('wheel');
    }
    this.show(this.w.open?'hub':'locked');
  }
  leave() {
    if(this.flight && !this.bank()) return;
    this.flight=null;
    this.resetHold();
    this.surface.hidden=true;
    this.surface.classList.remove('p-hit','p-rush','p-lift');
    this.keys.clear();
    this.surface.replaceChildren();
    this.game.toMenu();
    this.game.resize();
  }
  show(mode) {
    const w=this.w;
    if(mode==='hub' && w.distance===courseLength(w.level)) mode='finish';
    this.resetHold();
    this.mode=mode;
    this.surface.dataset.mode=mode;
    const play=mode==='air'||mode==='pause';
    this.surface.innerHTML=(mode==='locked'?'':cabinPanel(w,play,giftReady(w,this.today()))) + popup(mode,w,this.meta.wallet,this.wheel,this.result,this.today());
    const q=s=>this.surface.querySelector(s);
    if (this.demo) {
      const help=q('.p-help');
      if (help) help.textContent='Demo · Cum joc?';
      if (mode==='help' && w.level<30) {
        const jump=document.createElement('button');
        jump.className='p-btn p-blue';
        jump.dataset.p='demo';
        jump.textContent='Testează deblocarea';
        const info=document.createElement('p');
        info.textContent='În demo poți sări la ultimii 30 m ai nivelului 30. După sosire, adaugă câte 10 globuri la fiecare costum. Progresul rămâne doar în această filă.';
        q('.p-panel').append(info,jump);
      }
    }
    this.hud={dist:q('[data-dist]'),gain:q('[data-gain]'),speed:q('[data-speed]'),
      bar:q('.p-track span'),markers:this.surface.querySelectorAll('.p-track i'),
      energy:q('.p-boostbar i'),combo:q('.p-combo'),comboText:q('.p-combo b'),comboBar:q('.p-combo i'),floats:q('.p-floats'),power:q('.p-meter i'),
      launch:q('[data-p="hold"]'),note:q('.p-note')};
    for (const b of this.surface.querySelectorAll('.p-pilots button')) {
      b.setAttribute('aria-pressed',String(b.classList.contains('p-on')));
    }
    for(const el of this.surface.querySelectorAll('.p-top .p-chip b')) this.hud[el.dataset.total]=el;
    this.noteTime=0;
    q('.p-veil')?.scrollTo(0,0);
    this.counters=mode==='land'||mode==='finish'?[...this.surface.querySelectorAll('[data-count]')]:[];
    this.countTime=0;
    if(this.flight) this.updateFlight();
  }
  today(){return dayKey(this.meta.now());}
  click(key) {
    const [action,id]=key.split('-');
    const w=this.w;
    const commit=cmd=>this.meta.winterAction(cmd);
    this.sfx.tap();
    switch(action) {
      case 'demo':
        if (!this.demo || this.mode!=='help' || this.meta.store.status.mode!=='memory' || w.level>=30) return;
        this.meta.store.update(({winter:t})=>{
          t.level=30;
          t.distance=courseLength(30)-30;
          t.total=Array.from({length:29},(_,i)=>courseLength(i+1)).reduce((a,b)=>a+b,0)+t.distance;
          t.wheels={ santa:140, bradut:140 };
        });
        return this.show('hub');
      case 'back':
        if (this.mode==='pause') return this.show('air');
        if (['hub','locked','finish'].includes(this.mode)) return this.leave();
        return this.show('hub');
      case 'leave': return this.leave();
      case 'open':
        if(commit({type:'open'})) this.sfx.claim();
        return this.show(this.w.open?'hub':'locked');
      case 'next':
        commit({type:'next'});
        return this.show('hub');
      case 'pilot':
        commit({type:'pilot',id});
        return this.show('hub');
      case 'help': case 'parts': case 'store': return this.show(action);
      case 'gift':
        if(commit({type:'gift',today:this.today()})) this.sfx.revive();
        return this.show('store');
      case 'deal': case 'boost': case 'trail': {
        const scroll=this.surface.querySelector('.p-veil')?.scrollTop;
        this.sfx[commit({type:action,id})?'claim':'deny']();
        this.show('store');
        this.surface.querySelector('.p-veil')?.scrollTo(0,scroll||0);
        return;
      }
      case 'pause': return this.pause();
      case 'resume': return this.show('air');
      case 'buy': {
        const price=partPrice(w,id);
        if(!price) return;
        if(commit({type:'upgrade',id,rank:w.parts[id],currency:price.diamonds?'diamonds':'flakes'})) this.sfx.powerUp('magnet');
        return this.show(this.mode==='land'?'land':'parts');
      }
      case 'wheel':
        this.wheel=id;
        return this.show('wheel');
      case 'add':
        if(commit({type:'wheel',id:this.wheel,amount:Number(id)})) {
          this.sfx.claim();
          this.show('wheel');
          this.surface.querySelector('.p-big .p-lights').classList.add(id==='10'?'p-ten':'p-one');
        }
        return;
      case 'equip':
        if(this.meta.equip('boy',this.wheel)) {
          this.leave();
          this.game.applyCosmetics();
        }
    }
  }
  resetHold() {
    this.held=this.pointer=this.touch=null;
    this.pulling=false;
    this.surface.classList.remove('p-aim','p-gold');
    this.charge=this.power=0;
    if(this.hud?.power) this.hud.power.style.width='0%';
    if(this.mode==='hub' && this.hud?.launch) this.hud.launch.textContent=LAUNCH;
  }
  hold(source) {
    if(!['hub','air'].includes(this.mode) || this.held) return false;
    this.sfx.unlock();
    this.held=source;
    if(this.mode==='hub') {
      this.sfx.tap();
      this.surface.classList.add('p-aim');
    }
    return true;
  }
  release(source) {
    if(this.held!==source) return;
    if(this.mode==='hub') {
      this.meta.store.reload();
      if(!this.w.open || this.w.distance>=courseLength(this.w.level)) return this.show(this.w.open?'hub':'locked');
      const kit={rocket:this.w.boost.rocket>0,double:this.w.boost.double>0};
      if((kit.rocket||kit.double) && !this.meta.winterAction({type:'launch'})) return this.show('hub');
      const f=this.flight=new Flight(this.w,Math.max(.2,this.power),kit);
      this.keys.clear();
      this.level=1;
      this.zone=zoneAt(this.w.level,this.w.distance);
      this.awarded=ornamentCount(this.w);
      this.saved={distance:this.w.distance,flakes:0,diamonds:0};
      this.sfx.superJump();
      this.show('air');
      if(f.perfect) this.float('LANSARE PERFECTĂ!','p-epic');
      if(kit.rocket) this.float('START TURBO','p-hot');
      if(kit.double) this.float('FULGI DUBLI','p-cool');
    } else this.resetHold();
  }
  pause() {
    this.resetHold();
    if(this.mode==='air' && this.bank()) this.show('pause');
  }
  bank() {
    const f=this.flight;
    if(!f || f.x<=this.saved.distance) return true;
    const oldCount=deerCount(this.w);
    const before=ornamentCount(this.w);
    if(this.profile!==this.meta.store.profile || !this.meta.winterAction({
      type:'progress',level:f.level,from:this.saved.distance,to:f.x,
      flakes:f.flakes-this.saved.flakes,diamonds:f.diamonds-this.saved.diamonds,
    })) {
      this.flight=null;
      this.leave();
      this.ui.toast('Progresul s-a schimbat. Am încărcat ultima salvare.','warn');
      return false;
    }
    this.saved={distance:f.x,flakes:f.flakes,diamonds:f.diamonds};
    const earned=ornamentCount(this.w)-before;
    if(earned>0) {
      this.sfx.claim();
      this.notify('Punctul '+reached(f.level,f.x)+' · +'+earned+' globuri');
    } else if(deerCount(this.w)>oldCount) {
      this.sfx.claim();
      this.notify('Ren nou pentru următoarea lansare!');
    }
    return true;
  }
  notify(text) {
    this.noteTime=2.2;
    this.hud.note.textContent=text;
    this.hud.note.classList.add('visible');
  }
  // A short word that jumps out of the sleigh. At most three at once.
  float(text,style='') {
    const box=this.hud.floats;
    if(!box) return;
    while(box.childElementCount>2) box.firstElementChild.remove();
    const el=document.createElement('b');
    el.className=style;
    el.textContent=text;
    el.addEventListener('animationend',()=>el.remove());
    box.append(el);
  }
  pickup(kind) {
    const f=this.flight, level=comboLevel(f.combo);
    switch(kind) {
      case 'flake': this.sfx.flake(f.combo); break;
      case 'ring': this.sfx.boost(); this.float('TURBO!','p-hot'); break;
      case 'ramp': this.sfx.jump(); this.float('SĂRITURĂ!','p-cool'); break;
      case 'gift': this.sfx.claim(); this.float('CADOU +'+number(GIFT_FLAKES*f.flakeValue),'p-epic'); break;
      case 'diamond': this.sfx.crown(); this.float('+1 DIAMANT','p-gemmy'); break;
      case 'land': this.sfx.slide(); return;
      default: this.sfx.bump(); this.float('AU!','p-bad');
    }
    if(level>this.level) { this.sfx.combo(level*10); this.float(COMBO[level],'p-epic'); }
    this.level=level;
  }
  updateFlight() {
    const f=this.flight, hud=this.hud;
    hud.speed.textContent=Math.round(f.vx*3.6);
    this.surface.style.setProperty?.('--rush',Math.min(1,f.vx/110).toFixed(2));
    const level=comboLevel(f.combo);
    hud.combo.classList.toggle('visible',f.combo>=5);
    hud.combo.dataset.level=level;
    hud.comboText.textContent=f.combo+(level>1?' · ×'+level:'');
    hud.comboBar.style.width=Math.max(0,f.comboTime/1.7*100)+'%';
    hud.dist.textContent=number(f.x);
    hud.gain.textContent='+'+number(f.x-f.from)+' m';
    hud.bar.style.width=(100*f.x/f.finish)+'%';
    hud.markers.forEach((mark,i)=>mark.classList.toggle('lit',f.x>=f.markers[i]));
    hud.energy.style.width=(100*f.energy/f.tank)+'%';
    hud.flakes.textContent=number(this.w.flakes+f.flakes-this.saved.flakes);
    hud.diamonds.textContent=number(this.w.diamonds+f.diamonds-this.saved.diamonds);
    hud.globes.textContent=ornamentCount(this.w);
    this.surface.classList.toggle('p-hit',f.flash>0);
    this.surface.classList.toggle('p-rush',f.boost>0);
    this.surface.classList.toggle('p-lift',f.thrust);
  }
  // The polar scene is light, so phones draw it sharp. Only a really slow GPU lowers the resolution.
  watchSpeed(real) {
    if(document.hidden || !real || real>.5) return;
    this.slow+=real;
    this.slowN++;
    if(this.slow<2) return;
    // Two slow windows in a row: one can be just the start-up of the scene.
    this.slowTimes=this.slowN/this.slow<25 ? (this.slowTimes||0)+1 : 0;
    if(this.slowTimes>=2 && this.game.polarDpr>1.5) {
      this.slowTimes=0;
      this.game.polarDpr=Math.max(1.5,this.game.polarDpr-.5);
      this.game.resize();
    }
    this.slow=this.slowN=0;
  }
  frame(dt, real=0) {
    this.watchSpeed(real);
    if(this.mode==='hub' && this.held) {
      this.charge+=dt;
      if(!this.pulling) this.power=chargePower(this.charge);
      this.hud.power.style.width=(this.power*100)+'%';
      this.surface.classList.toggle('p-gold',this.power>=PERFECT);
      this.hud.launch.textContent=this.pulling && this.power<.06?'ELIBEREAZĂ PENTRU A ANULA'
        :this.power>=PERFECT?'ACUM! · PERFECT':'ELIBEREAZĂ · '+Math.round(this.power*100)+'%';
    }
    if(this.mode==='air') {
      const f=this.flight;
      if(this.touch!==null && (this.touch+=real||dt)>.11) { this.touch=null; this.hold('pointer'); }
      f.advance(dt,!!this.held,kind=>this.pickup(kind));
      if(this.noteTime>0 && (this.noteTime-=dt)<=0) this.hud.note.classList.remove('visible');
      if(f.done || f.x-this.saved.distance>=100 || reached(f.level,f.x)>reached(f.level,this.saved.distance)) {
        if(!this.bank()) return;
      }
      this.updateFlight();
      const zone=zoneAt(f.level,f.x);
      if(zone!==this.zone && !f.done) {
        this.zone=zone;
        this.notify('Ai ajuns în '+ROUTES[zone]);
      }
      if(f.done) {
        const meters=this.w.distance-f.from;
        const record=this.w.best>0 && meters>this.w.best;
        this.meta.winterAction({type:'best',meters});
        this.result={meters,record,combo:f.bestCombo,top:Math.round(f.topSpeed*3.6),bonus:f.bonus,flakes:f.flakes,diamonds:f.diamonds,
          ren:deerCount(this.w)>f.deer,globes:ornamentCount(this.w)-this.awarded};
        this.flight=null;
        this.surface.classList.remove('p-hit','p-rush','p-lift');
        this.sfx[record||f.first?'revive':'claim']();
        this.show(this.w.distance===f.finish?'finish':'land');
      }
    }
    if(this.counters?.length && this.countTime<1) {
      this.countTime=Math.min(1,this.countTime+(real||dt)/.9);
      const k=1-(1-this.countTime)**3;
      for(const el of this.counters) el.textContent=(el.dataset.plus||'')+number(el.dataset.count*k);
    }
    this.sfx.update(dt,{state:this.mode==='air'?'playing':'menu',biome:'polar',timeScale:1,speedK:(this.flight?.vx??0)/90,chasing:false});
    this.scene.draw(this.game.renderer,this.mode==='pause'?0:dt,this.w,this.flight,this.power,this.mode==='locked',this.mode==='hub' && !!this.held);
  }
}
