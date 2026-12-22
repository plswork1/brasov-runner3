import * as T from 'three';
import { mulberry32 } from '../logic/rng.js';
import { checkpoints, deerCount, tierOf, zoneAt, TRAILS } from '../logic/winter.js';
import { PolarModels, FORK_LOOKS, group, snow, pine, gold, red } from './polarModels.js';
import { buildPass } from './polarPass.js';

// Sky and haze of each zone: horizon, zenith, the two colors of the aurora.
const SKIES = [
  [0x875cc7,0x060e3b,0x008a5c,0x2e2675],
  [0x3f8fd8,0x041a45,0x00a8b8,0x1f5fd0],
  [0x7fa2cf,0x0c1c44,0x4fb6c8,0x7a86d8],
  [0xe07a5a,0x1d0f45,0xc79a1a,0xa8276a],
  [0x9a3fc0,0x0b0630,0xa02fd0,0x2b52d8],
].map(list => list.map(c => new T.Color(c)));
const HAZE = [0x82a8ec,0x7cc4f0,0xa9c8ea,0xe3a7b8,0x9a86e0].map(c => new T.Color(c));

function skyDome() {
  const mat = new T.ShaderMaterial({
    uniforms:{time:{value:0},aspect:{value:1},tint:{value:0},low:{value:SKIES[0][0].clone()},
      high:{value:SKIES[0][1].clone()},glowA:{value:SKIES[0][2].clone()},glowB:{value:SKIES[0][3].clone()}},
    depthTest:false, depthWrite:false,
    vertexShader:`
      varying vec2 v;
      void main(){v=uv; gl_Position=vec4(position.xy,1.,1.);}`,
    fragmentShader:`
      varying vec2 v;
      uniform float aspect, time, tint;
      uniform vec3 low, high, glowA, glowB;
      float hash(vec2 p) {return fract(sin(dot(mod(p,100.),vec2(23.3,79.8)))*4375.1);}
      void main() {
        vec2 p = vec2((v.x-.5)*aspect,v.y);
        vec3 col = mix(low,high,smoothstep(.34,.96,p.y));
        col += vec3(.05,.17,.22)*exp(-abs(p.y-.52)*10.);
        vec2 q = p*55.;
        float seed=hash(floor(q));
        float r=length(fract(q)-.5);
        if(seed>.91) col+=(1.-smoothstep(.012,.126,r))*(.7+.3*sin(time+seed*100.));
        for(int i=0;i<3;i++){
          float fi=float(i);
          float x=p.x+fi*.38+.052*time;
          float y=p.y-.73-fi*.08+.076*sin(5.*x)+.045*sin(8.*x+.45*time);
          float light=exp(-abs(y)*mix(7.,65.,step(y,0.)))*(.74+.14*sin(x*103.)+.12*sin(x*65.));
          col+= mix(glowA,glowB,.5+.45*sin(x*4.+tint))*light*.8;
        }
        float d=distance(p,vec2(.215*aspect,.735));
        col+=vec3(.9,.89,.56)*(.31*exp(-d*11.)+.27*exp(-d*34.));
        col=mix(col,vec3(1.,.992,.853),1.-smoothstep(.055,.058,d));
        gl_FragColor=vec4(col,1.);
      }`
  });
  const sky = new T.Mesh(new T.PlaneGeometry(2,2),mat);
  sky.frustumCulled=false;
  sky.renderOrder=-100;
  return sky;
}

function ground(k,scene) {
  const g = group(scene);
  k.block(g,0xa9d1ff,100,-.33,0,720,.6,420);
  k.block(g,0xd4f4ff,100,-.06,0,720,.111,14);
  for(const z of [-6.95,-6.7,6.7,6.95]) k.block(g,0x70c9fb,100,.005,z,720,.017,.11);
  k.bake(g);
}

function gateway(k,finish) {
  const gate = new T.Group();
  for(const z of [-7.4,7.4]) {
    for(let i=0;i<15;i++) k.block(gate,i%2?snow:red,0,.425+i*.857,z,.304,.856,.327);
    k.put(gate,k.sph(.45),gold,0,13,z);
    k.block(gate,finish?red:pine,1.315,10.22,z,2.66,1.6,.15);
    k.block(gate,gold,1.315,9.49,z,2.66,.14,.181);
    for(let i=0;i<6;i++) for(let j=0;j<3;j++)
      k.block(gate,finish && (i+j)%2 ? 0x22234d : snow,.33+i*.399,9.88+j*.397,z+.09,.399,.397,.05);
  }
  k.block(gate,finish?red:gold,0,12.673,0,.428,.442,15);
  k.block(gate,red,0,.016,0,1.2,.023,14);
  return k.bake(gate);
}

export class PolarScene {
  constructor() {
    const k = this.k = new PolarModels();
    const scene = this.scene = new T.Scene();
    this.camera = new T.PerspectiveCamera(42,1,.1,360);
    scene.fog = new T.FogExp2(0x82a8ec,.0095);
    this.sky = skyDome();
    const sun = new T.DirectionalLight(0xffead1,2.08);
    sun.position.set(6,9,5);
    const rim = new T.DirectionalLight(0x73caff,2.28);
    rim.position.set(-5,5,-4);
    scene.add(this.sky,sun,rim,new T.HemisphereLight(0xe4f6ff,0xbab5ff,1.71));
    ground(k,scene);
    this.pass = buildPass(k,scene);
    this.sled=new T.Group();
    this.fork=new T.Group();
    this.shown={};
    this.models={ sled:[], fork:[] };
    this.gates = [gateway(k,false),gateway(k,true)];
    scene.add(this.sled,this.fork,...this.gates);
    this.pilots = { santa:k.pilot('santa'), bradut:k.pilot('bradut') };
    for(const p of Object.values(this.pilots)) {
      p.g.position.set(.13,-.292,0);
      this.sled.add(p.g);
    }
    this.bandMat=new T.MeshLambertMaterial();
    this.bands=[-1,1].map(() => {
      const b=k.block(scene,0x401c4d,0,0,0,1,.169,.145);
      b.material=this.bandMat;
      return b;
    });
    this.dress({parts:{sling:0,rails:0}});
    this.shadow = k.oval(scene,0x83a6d7,0,.017,0,4.83,.027,1.72);
    const deer=k.deer();
    this.herd=Array.from({length:4},(_,i)=>{
      const root=deer.clone();
      root.scale.setScalar(.896);
      scene.add(root);
      const rope=k.block(scene,0xb46018,0,0,0,1,.056,.048);
      return { root,rope,legs:root.children.filter(o=>o.name==='leg'),phase:i*1.72 };
    });
    this.pools = {};
    for(const [kind,n] of Object.entries({flake:34,ice:4,diamond:3,ring:4,ramp:3,gift:3})) {
      const m=k.item(kind);
      this.pools[kind]=Array.from({length:n},()=>{const o=m.clone(); scene.add(o);return o;});
    }
    const rng=mulberry32(802);
    const positions = new Float32Array(660*3);
    for (let i=0;i<positions.length;i+=3) {
      positions[i]=rng()*64-32;
      positions[i+1]=rng()*24;
      positions[i+2]=rng()*26-20;
    }
    const geo=new T.BufferGeometry();
    geo.setAttribute('position',new T.BufferAttribute(positions,3));
    this.snow = new T.Points(geo,new T.PointsMaterial({color:0xffffff,size:.066,transparent:true,opacity:.83,depthWrite:false}));
    scene.add(this.snow);
    this.tail=Array.from({length:22},(_,i)=>k.put(scene,k.sph(.097,6,5),i%3?0xffce34:0x38fffc));
    // Speed lines: short streaks of air that stretch with the velocity.
    this.dashes=Array.from({length:64},()=>{
      const a=rng()*Math.PI*2, r=5+rng()*9;
      return {x:rng()*130-12,y:Math.max(.4,3+r*Math.sin(a)),z:r*1.25*Math.cos(a)};
    });
    const lines=new T.BufferGeometry();
    lines.setAttribute('position',new T.BufferAttribute(new Float32Array(this.dashes.length*6),3));
    this.streaks=new T.LineSegments(lines,new T.LineBasicMaterial({color:0xe8fbff,transparent:true,opacity:0,depthWrite:false,fog:false}));
    this.streaks.frustumCulled=false;
    scene.add(this.streaks);
    this.z=0;
    this.zone=-1;
    this.t=0;
    this.lens=0;
    this.reducedMotion=globalThis.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  }

  // The slingshot and the sleigh show the material of their upgrade rank. Models are built on first use.
  dress(w) {
    for (const [slot,part] of [['fork','sling'],['sled','rails']]) {
      const tier=tierOf(w.parts[part]);
      if(this.shown[slot]===tier) continue;
      const models=this.models[slot];
      if(!models[tier]) this[slot].add(models[tier]=this.k[slot](tier));
      models.forEach((m,i)=>{ m.visible=i===tier; });
      this.shown[slot]=tier;
      if(slot==='fork') this.bandMat.color.setHex(FORK_LOOKS[tier].band);
    }
  }

  // Colors of the zone ahead fade in; the trail wears the colors chosen in the store.
  paint(zone, trail, dt) {
    const u=this.sky.material.uniforms, k=this.zone<0?1:Math.min(1,dt*1.3);
    this.zone=zone;
    [u.low,u.high,u.glowA,u.glowB].forEach((c,i)=>c.value.lerp(SKIES[zone][i],k));
    this.scene.fog.color.lerp(HAZE[zone],k);
    if(this.trail===trail) return;
    this.trail=trail;
    const colors=TRAILS[trail].colors;
    this.tail.forEach((m,i)=>{ m.material=this.k.mat(colors[i%colors.length]); });
  }

  draw(renderer, dt, w, flight, power, locked, aiming=false) {
    this.t+=dt;
    const t=this.t;
    const aspect=this.camera.aspect = Math.max(1,renderer.domElement.clientWidth) / Math.max(1,renderer.domElement.clientHeight);
    const narrow = aspect < 1;
    const x=flight?.x ?? w.distance;
    const dx=flight?x-flight.from:0;
    const y=flight?.y ?? (1.15-.42*power+Math.sin(t*2)*.049);
    const uniforms=this.sky.material.uniforms;
    uniforms.time.value=t;
    uniforms.aspect.value=aspect;
    uniforms.tint.value=w.level*1.45;
    this.dress(w);
    this.paint(zoneAt(w.level,x),w.trail,dt);
    const z=flight?.z ?? 0;
    // Always seen from behind. In the camp the camera stands a little to the side of the tail,
    // so the sleigh and the slingshot are visible; it swings straight behind for the launch.
    const target=flight || aiming ? 1 : 0;
    const step=this.reducedMotion?1:dt*2.35;
    this.lens+=T.MathUtils.clamp(target-this.lens,-step,step);
    const follow=T.MathUtils.smoothstep(this.lens,0,1);
    this.pass(x,w.level);
    const pull=power*3.65;
    this.sled.position.set(flight?0:-pull,y,z);
    this.sled.rotation.y=flight?-Math.max(-.3,Math.min(.3,flight.vz*.022)):0;
    this.sled.rotation.x=flight?Math.max(-.34,Math.min(.34,flight.vz*.026)):0;
    this.shadow.position.z=z;
    this.sled.rotation.z=flight?Math.atan2(flight.vy,flight.vx+4)*.5+(flight.thrust?.1:0):.04+.13*power;
    this.shadow.position.x=this.sled.position.x;
    this.shadow.scale.x=4.25-y*.236;
    for (const [id,p] of Object.entries(this.pilots)) {
      p.g.visible=w.pilot===id;
      p.head.rotation.y=flight?-.12:T.MathUtils.lerp(1.15+.2*Math.sin(t*.8),.07,follow);
      p.head.rotation.z=Math.sin(t*2.7)*.039;
      p.torso.rotation.x=flight?-.135:.049*Math.cos(t*2)+power*.22;
    }
    this.fork.visible=dx<6;
    this.fork.position.set(-dx-1.72,0,0);
    const span = (o,a,b) => {
      o.position.copy(a).lerp(b,.5);
      o.scale.x=a.distanceTo(b);
      o.quaternion.setFromUnitVectors(new T.Vector3(1,0,0),b.sub(a).normalize());
    };
    this.bands.forEach((b,i)=>{
      const s=i*2-1;
      b.visible=this.fork.visible;
      span(b,new T.Vector3(-dx-1.72,3.55,s*1.65),flight?
        new T.Vector3(-dx-1.72+Math.sin(dx*2)*Math.exp(-dx),3.49,0):
        new T.Vector3(-1.45-pull,y+.77,s*.52));
    });
    const count=flight?.deer ?? deerCount(w);
    this.herd.forEach(({root,rope,legs,phase},i)=>{
      root.visible=rope.visible=i<count;
      if(!root.visible) return;
      const step=t*(flight?10:2.4)+phase;
      root.position.set(this.sled.position.x+3.146+Math.floor(i/2)*2.236,y+.223+.139*Math.sin(step),z+(count===1?0:i%2?.687:-.687)+(flight?flight.vz*.05*(1+Math.floor(i/2)*.6):0));
      legs.forEach((leg,j)=>leg.rotation.z=Math.sin(step+(j===0||j===3?0:Math.PI))*(flight?.73:.126));
      const a=i>=2?this.herd[i-2].root.position.clone():this.sled.position.clone();
      a.y+=1.17;
      span(rope,a,root.position.clone().add(new T.Vector3(-.25,1.11,0)));
    });
    const sizes={flake:0,diamond:0,ring:0,ice:0,ramp:0,gift:0};
    for(const o of flight?.items ?? []) {
      if(o.collected || o.x-x>225 || o.x-x < -5) continue;
      const m=this.pools[o.kind][sizes[o.kind]++];
      if(!m) continue;
      m.position.set(o.x-x,o.y,o.z);
      if(o.kind==='diamond' || o.kind==='gift') m.rotation.y=t*3.1;
      else if(o.kind==='flake') m.rotation.y=-Math.PI/2;
      else if(o.kind==='ring') m.rotation.y=Math.PI/2-.12;
      else if(o.kind==='ice') m.rotation.y=Math.PI/2;
      if(o.kind==='flake') m.rotation.z=t*.87+o.x;
    }
    for(const kind of Object.keys(sizes)) this.pools[kind].forEach((m,i)=>m.visible=i<sizes[kind]);
    const marks=flight?.markers ?? checkpoints(w.level);
    const next=marks.find(m=>m-x>=-6);
    this.gates.forEach((g,i)=>{
      g.visible=next!==undefined && next-x<230 && i===Number(next===marks[3]);
      if(g.visible) g.position.x=next-x;
    });
    const buf=this.snow.geometry.attributes.position;
    for(let i=0;i<buf.count;i++) {
      const px=buf.getX(i)-dt*(1.9+Math.min(34,flight?.vx??0));
      const py=buf.getY(i)-dt*(1.172+(i%7)*.222);
      buf.setXY(i,px<-32?px+64:px,py<0?py+24:py);
    }
    buf.needsUpdate=true;
    const vx=flight?.vx??0, rush=this.reducedMotion?0:Math.min(1,Math.max(0,vx-22)/70);
    this.streaks.visible=rush>0;
    if(rush>0) {
      this.streaks.material.opacity=.1+.5*rush;
      const p=this.streaks.geometry.attributes.position;
      this.dashes.forEach((d,i)=>{
        d.x-=dt*vx*1.15;
        if(d.x<-14) d.x+=134;
        p.setXYZ(i*2,d.x,d.y,d.z+z*.5);
        p.setXYZ(i*2+1,d.x+1+vx*.055,d.y,d.z+z*.5);
      });
      p.needsUpdate=true;
    }
    this.tail.forEach((m,i)=>{
      m.visible=!!flight;
      if(!flight) return;
      const a=(i/22+t*1.921)%1;
      m.position.set(-1.29-a*(flight.thrust||flight.boost?5.6:3.4),y+.51+Math.sin(i*12)*a*.6-flight.vy*a*.05,z+Math.cos(i*13)*.42-flight.vz*a*.05);
      m.scale.setScalar((1-a)*(flight.thrust||flight.boost?2.1:1.05));
    });

    const { lerp }=T.MathUtils;
    const azimuth=-Math.PI/2+lerp(narrow?.42:.5,flight?.06:0,follow);
    const radius=lerp(narrow?15.5:12.4,(narrow?14.55:14.25)+(count?.6:0),follow);
    const aimX=lerp(-.4,0,follow);
    // The camera slides along with the sleigh, a bit later than it. No lean and no shake.
    this.z=flight?this.z+(z*.78-this.z)*Math.min(1,dt*9):0;
    const aimY=lerp(narrow?2.5:2.3,2.76+.74*y,follow);
    const rise=lerp(2.3,2.19+.112*y,follow);
    this.camera.fov=42+(narrow?10:7)+follow*(flight&&!this.reducedMotion?Math.min(13,flight.vx*.13)+Math.min(1,flight.boost)*3:0);
    // On a wide screen the entry panel covers the right side, so the picture slides to the left.
    if(locked && !narrow) this.camera.setViewOffset(aspect,1,aspect*.2,0,aspect,1);
    else this.camera.clearViewOffset();
    this.camera.position.set(aimX+Math.sin(azimuth)*radius,aimY+rise,Math.cos(azimuth)*radius+this.z);
    this.camera.lookAt(aimX,locked&&narrow?aimY-2.4:aimY,this.z);
    this.camera.updateProjectionMatrix();
    renderer.info.reset();
    renderer.render(this.scene,this.camera);
  }
}
