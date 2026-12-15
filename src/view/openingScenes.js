import * as T from 'three';

const { lerp, smoothstep } = T.MathUtils;
const PI = Math.PI;
function mesh(parent, geometry, color, x,y,z) {
  const part = new T.Mesh(geometry,new T.MeshStandardMaterial({color,roughness:.65}));
  part.position.set(x,y,z);
  parent.add(part);
  return part;
}

export function kickstand() {
  const stand=new T.Group();
  mesh(stand,new T.CylinderGeometry(.026,.037,.58,10),0x35485d,0,-.29,0);
  mesh(stand,new T.BoxGeometry(.115,.065,.16),0x151f2c,0,-.58,0);
  mesh(stand,new T.SphereGeometry(.056,10,8),0xd6e0e9,0,0,0);
  return stand;
}

export function mountBike(p, stand, t) {
  const ease=(a,b)=>smoothstep(t,a,b);
  const reach=ease(1.24,1.66), mount=ease(1.58,2.38), pedal=ease(2.28,2.78);
  const lift=Math.sin(PI*mount);
  const parked=1-ease(1.4,1.79);
  p.bike.rotation.z=-.135*parked;
  stand.position.set(.085,.49,.21);
  stand.rotation.set(-1.55*(1-parked),0,.61*parked);
  stand.visible=parked>0;
  // The rider stands alongside the frame, takes the bars and swings the far leg over the saddle.
  p.body.position.set(.84*(1-mount),lerp(-.025,-.08,mount)+.32*lift,.16);
  p.body.rotation.y=.35*(1-mount);
  p.torso.rotation.x=lerp(-.025,p.torso.rotation.x-.15*lift,reach);
  for(const leg of p.seatLegs){
    const far=leg.position.x<0;
    const swing=far?Math.sin(PI*ease(1.52,2.21)):0;
    leg.rotation.x=lerp(-PI/2,leg.rotation.x,pedal)+swing*1.12;
    leg.userData.shin.rotation.x=lerp(PI/2,leg.userData.shin.rotation.x,pedal)-swing*1.4;
    leg.rotation.z=-swing*1.42;
  }
  p.armL.rotation.x=lerp(.24,1.18,reach)*(1-pedal)+p.armL.rotation.x*pedal;
  p.armL.rotation.z=lerp(-.48,p.armL.rotation.z,pedal);
  p.armR.rotation.x=lerp(.1,1.13,mount)*(1-pedal)+p.armR.rotation.x*pedal;
  p.armR.rotation.z=lerp(.24,p.armR.rotation.z,pedal);
}

export function ducklings() {
  const flock=new T.Group();
  const sphere=new T.SphereGeometry(1,14,10);
  const oval=(parent,color,x,y,z,w,h,d)=>mesh(parent,sphere,color,x,y,z).scale.set(w,h,d);
  for(let i=0;i<3;i++){
    const duck=new T.Group(), head=new T.Group();
    flock.add(duck);
    duck.add(head);
    head.position.set(0,.27,-.13);
    oval(duck,0xffbb27,0,.115,0,.19,.16,.265);
    oval(duck,0xffda40,0,.19,.19,.095,.095,.125);
    oval(head,0xffde42,0,0,0,.169,.158,.165);
    oval(head,0xff7617,0,-.05,-.16,.101,.038,.085);
    for(const side of [-1,1]){
      oval(duck,0xffe865,.15*side,.15,.03,.067,.095,.164);
      oval(head,0x23182c,.096*side,.022,-.128,.027,.035,.025);
      oval(head,0xffffff,.097*side,.034,-.149,.009,.009,.009);
    }
    const ripple=mesh(duck,new T.RingGeometry(.305,.323,32),0xd9fbff,0,.033,0);
    ripple.rotation.x=-PI/2;
    duck.userData={head,ripple};
  }
  for(let i=0;i<12;i++) mesh(flock,new T.IcosahedronGeometry(.039,0),i%2?0xffdc87:0xfff0cc,0,0,0);
  return flock;
}

export function feedDucks(player, flock, t, origin) {
  const ease=(a,b)=>smoothstep(t,a,b);
  const scatter=ease(1.33,2.89), cast=ease(.13,.5)*(1-ease(.8,1.2));
  const free=1-ease(1.21,1.94);
  player.armR.rotation.x=lerp(player.armR.rotation.x,1.67-.72*cast,free);
  player.armR.rotation.z=lerp(player.armR.rotation.z,.17+.82*cast,free);
  player.head.rotation.x-=.4*free;
  player.head.rotation.y-=.64*free;
  player.torso.rotation.z-=.16*free;
  for(let i=0;i<3;i++){
    const duck=flock.children[i], {head,ripple}=duck.userData;
    const k=ease(.06+i*.13,1.18+i*.06);
    duck.position.set(1.65+i*.37-.35*k+scatter*(1.9+i*.32),.018*Math.sin(t*7+i),-1.42+i*.68+.27*k+scatter*(i-1)*1.6);
    duck.rotation.y=1.38+(i-1)*.52-PI*scatter;
    head.rotation.x=-.69*Math.abs(Math.sin(t*6+i))*(1-scatter);
    ripple.scale.setScalar(1+.25*((t*2+i*.33)%1));
  }
  if(t<.34 || !flock.userData.released){
    player.armR.localToWorld(origin.set(0,-.69,0));
    flock.userData.released=t>=.34;
  }
  for(let i=0;i<12;i++){
    const crumb=flock.children[3+i], u=Math.min(1,Math.max(0,(t-.34-i*.019)/.51));
    crumb.visible=t<1.17+i*.043;
    crumb.position.set(lerp(origin.x,1.29+.17*(i%4),u),lerp(origin.y,.06,u)+1.45*u*(1-u),lerp(origin.z,-1.23+.135*i,u));
  }
  flock.visible=t<2.86;
}
