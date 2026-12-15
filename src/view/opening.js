import { kickstand, mountBike, ducklings, feedDucks } from './openingScenes.js';
import * as T from 'three';

export const DURATION = 3.15;
const { lerp, smoothstep } = T.MathUtils;
const v = (x,y,z) => new T.Vector3(x,y,z);
const PI = Math.PI;

function makeProp(id) {
  const g = new T.Group();
  const add = (geometry,color,x=0,y=0,z=0) => {
    const m = new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.55}));
    m.position.set(x,y,z);
    g.add(m);
    return m;
  };
  const ring = (r,w,c,x,y,z) => add(new T.TorusGeometry(r,w,8,28),c,x,y,z);
  const ball = (r,c,x,y,z) => add(new T.SphereGeometry(r,14,10),c,x,y,z);
  if (id === 'partie') {
    // Enamel mug with a dark red spiced drink, orange slice and rising steam.
    add(new T.CylinderGeometry(.166,.14,.31,24),0xc42c3e);
    ring(.164,.018,0xffefcd,0,.155,0).rotation.x=PI/2;
    ring(.106,.03,0xffefcd,-.178,0,0);
    add(new T.CylinderGeometry(.154,.15,.014,24),0x6a132e,0,.146);
    add(new T.CylinderGeometry(.085,.085,.025,16),0xff9926,.1,.165,0).rotation.z=.82;
    for(let i=0;i<3;i++) add(new T.BoxGeometry(.145,.019,.016),0xffffed,0,0,.16).rotation.z=i*PI/3;
    g.userData.steam = Array.from({length:5},()=>{
      const cloud=ball(.045,0xfffafa);
      cloud.material.transparent=true;
      cloud.material.depthWrite=false;
      return cloud;
    });
  } else if(id==='republicii') {
    const pts = [[-.19,-.12],[-.26,.08],[-.16,.19],[.11,-.11],[.24,-.05],[.23,.14],[.13,.18],[-.13,-.1],[0,-.17],[.19,-.12]];
    add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(([x,y],i)=>v(x,y,.035*Math.sin(i*2)))),64,.054,8),0xd97b27);
    for(const [x,y] of pts) ball(.017,0xfff4db,x,y,.066);
  } else if(id==='tractorul') return kickstand();
  else if(id==='noua') return ducklings();
  else if(id==='afi') {
    add(new T.CylinderGeometry(.213,.14,.38,24),0xfff6df);
    for(let i=0;i<12;i++){
      const a=i*PI/6;
      add(new T.CylinderGeometry(.215,.142,.38,4,1,true,a,.26),0xea2447);
    }
    g.userData.corn=Array.from({length:22},(_,i)=>{
      const r=.17*Math.sqrt(i/22);
      return ball(.057,i%2?0xffde79:0xfff4c2,r*Math.cos(i*2.4),.25-r*.3,r*Math.sin(i*2.4));
    });
  }
  g.name=id;
  return g;
}

// All poses are additive over the normal ride rig. No gameplay timers or physics run here.
export class Opening {
  constructor(scene) {
    this.scene=scene;
    this.props=new Map();
    this.release=new T.Vector3();
    this.home=new T.Vector3();
    this.homeQ=new T.Quaternion();
    this.lip=new T.Vector3();
    this.offset=new T.Vector3();
  }

  begin(id) {
    this.end();
    if(!this.props.has(id)) this.props.set(id,makeProp(id));
    this.prop=this.props.get(id);
    this.scene.add(this.prop);
    this.prop.visible=true;
    this.prop.userData.released=false;
    this.prop.scale.setScalar(1);
    this.id=id;
    this.time=0;
    this.thrown=false;
    this.roared=false;
    this.landed=false;
  }

  end() {
    if(this.rider) for(const leg of this.rider.seatLegs) leg.rotation.z=0;
    this.rider=null;
    this.prop?.removeFromParent();
    this.prop=null;
  }

  draw(player,bear,camera,dt,sfx) {
    const t=this.time;
    const ease=(a,b)=>smoothstep(t,a,b);
    const drink=this.id==='partie', snack=this.id==='republicii', bike=this.id==='tractorul';
    const boat=this.id==='noua', popcorn=this.id==='afi';
    const rise=ease(.03,.52)*(1-ease(.91,1.27));
    const look=ease(1.02,1.34)*(1-ease(1.63,2.13));
    const shock=Math.sin(PI*ease(1.21,1.65));
    const flick=ease(1.38,1.67);
    const turn=ease(1.69,2.52);
    const blend=ease(1.74,2.54);
    const prop=this.prop;
    if(t>=1.02 && !this.roared){ this.roared=true; sfx.growl(); }
    player.root.rotation.y=(boat||bike ? 0 : -.12)*(1-turn);
    const spring=Math.sin(PI*ease(1.69,2.52));
    player.root.position.y+=(boat||bike ? 0 : shock*.13+.32*spring);
    player.body.scale.y*=1-.13*Math.sin(PI*ease(1.54,1.88))-.09*Math.sin(PI*ease(2.42,2.88));
    player.torso.rotation.x-=.21*Math.sin(PI*ease(2.18,3.15));
    player.body.rotation.y=(boat||bike?0:.75)*(1-blend);
    player.torso.rotation.y=(boat||bike?0:-.75)+1.16*look;
    player.head.rotation.y=lerp(.04+1.34*look,player.head.rotation.y,blend);
    player.head.rotation.x=lerp((drink ? .18 : -.14)*rise+.16*shock,player.head.rotation.x,blend);
    player.head.rotation.z+=.13*shock;
    player.armR.rotation.x=lerp(1.12+(drink || snack ? .59 : .2)*rise+.85*flick,player.armR.rotation.x,blend);
    player.armR.rotation.z=lerp((drink||snack?-.42:0)*rise+1.03*flick,player.armR.rotation.z,blend);
    player.armL.rotation.z=lerp(-.22-1.9*shock,player.armL.rotation.z,blend);
    if(popcorn) {
      player.armL.rotation.x=lerp(1.05+.67*rise,player.armL.rotation.x,blend);
      player.armL.rotation.z+=.61*rise;
    }
    if(bike) {
      this.rider=player;
      if(prop.parent!==player.bike) player.bike.add(prop);
      mountBike(player,prop,t);
      if(!this.thrown && t>=1.66){this.thrown=true;sfx.lane();}
    } else if(boat) {
      feedDucks(player,prop,t,this.release);
      if(!this.landed && t>=.88){this.landed=true;sfx.splash();}
      if(!this.thrown && t>=1.85){this.thrown=true;sfx.lane();}
    } else if(!this.thrown) {
      // Sample the mitten after the shoulder and board transforms, including the seated rides.
      prop.position.set(0,-.67,0);
      player.armR.localToWorld(prop.position);
      prop.position.y+=.12;
      prop.position.x-=(drink || snack) ? .13*rise : 0;
      prop.position.z-=.06;
      prop.rotation.set(drink ? .54*rise:0,PI,.12);
      if(drink || snack) {
        // Meet the upper rim (or pretzel edge) to the mouth in world space.
        player.head.localToWorld(this.lip.set(0,-.14,-.24));
        this.offset.set(0,drink ? .155 : .14,drink ? -.164 : -.05).applyQuaternion(prop.quaternion);
        prop.position.lerp(this.lip.sub(this.offset),rise);
      }
      if(t>=1.58){
        this.thrown=true;
        this.release.copy(prop.position);
        sfx.lane();
      }
    }
    if(drink) prop.userData.steam.forEach((m,i)=>{
      const u=(t*1.35+i/5)%1;
      m.position.set(.085*Math.sin(6*u+i),.19+.44*u,-.03);
      m.scale.setScalar(.6+u);
      m.material.opacity=(1-u)*.74*(1-flick);
    });
    if(popcorn) prop.userData.corn.forEach((m,i)=>{
      const u=Math.max(0,t-1.58);
      m.position.set((.17*Math.sqrt(i/22)+u*.8)*Math.cos(i*2.4),.23+u*(1+i%5*.43),(.17*Math.sqrt(i/22)+u*.8)*Math.sin(i*2.4));
      if(i===0){
        player.head.localToWorld(this.lip.set(0,-.14,-.25));
        prop.worldToLocal(this.lip);
        m.position.lerp(this.lip,rise);
        m.visible=t<.68;
      }
    });
    if(this.thrown && !bike && !boat){
      const u=t-1.58;
      prop.position.copy(this.release);
      prop.position.x+=u*4.7;
      prop.position.z-=u*1.2;
      prop.position.y+=u*3.65-7.2*u*u;
      prop.rotation.z=-u*9;
      prop.rotation.x=u*4;
      prop.visible=prop.position.y>-.4;
    }

    // The track runs toward -Z. The bear stays behind the rider, on +Z.
    const arrival=ease(.16,2.1), chase=ease(2.15,3.14);
    bear.showcase(lerp(-2.95,-1.23,arrival),lerp(11.8,2.65,arrival)+12*chase,
      -.24*(1-chase),dt,16);
    bear.root.visible=true;
    if(!bear.riding && t>1 && t<1.82) {
      bear.mouth.visible=true;
      bear.mouth.scale.y=.7+.28*Math.sin(t*17);
    }

    // Start near the face and gently pull out to the exact chase camera pose.
    this.home.copy(camera.position);
    this.homeQ.copy(camera.quaternion);
    const wide=boat||bike ? 1 : ease(.48,1.42);
    const orbit=ease(1.54,2.98), follow=ease(2.51,DURATION);
    const tan=Math.tan(camera.fov*PI/360);
    const d=Math.max(lerp(1.19,2.04,wide)/tan,lerp(1.06,2.58,wide)/(tan*camera.aspect));
    // Orbit around the open side of the rider, never through the character or the bear.
    const reveal=ease(.66,1.31);
    const angle=lerp(lerp(bike ? -.46 : boat ? -.29 : -.11,-.11,reveal),PI,orbit);
    const radius=lerp(d,Math.min(d,4.35),Math.sin(orbit*PI));
    camera.position.set(Math.sin(angle)*radius,2.05+wide*.48+orbit*1.58,-Math.cos(angle)*radius);
    camera.lookAt(lerp(boat ? .72 : bike ? .3 : -.46,-.38,reveal)*wide*(1-orbit),lerp(1.83,boat ? .82 : 1.28,wide),0);
    camera.position.lerp(this.home,follow);
    camera.quaternion.slerp(this.homeQ,follow);
  }
}
