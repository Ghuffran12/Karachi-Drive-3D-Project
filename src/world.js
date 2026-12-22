import * as THREE from "three";

export const MAPS = [
  { id:"dha", name:"DHA-Karachi", short:"DHA", subtitle:"Wide boulevards • coastal city feel", limit:80, traffic:0.78, crowd:1, road:15, lanes:4, drift:true, tone:0x8ba8b3, sky:0x9dc7db, accent:0x4b8b82, preview:"/assets/maps/dha.jpg", detail:"Open boulevards, planted medians and relaxed coastal-city architecture." },
  { id:"johar", name:"Gulistan-e-Johar", short:"JOHAR", subtitle:"Busy neighbourhood streets", limit:30, traffic:0.88, crowd:1, road:11, lanes:3, drift:false, tone:0xb7a58b, sky:0xd2b9a0, accent:0xc28b50, preview:"/assets/maps/gulistan-e-johar.jpg", detail:"Tight streets, rickshaws and sudden stops. Keep your speed low." },
  { id:"nipa", name:"NIPA", short:"NIPA", subtitle:"Safari Park side • road works", limit:null, traffic:1, crowd:1, road:13, lanes:3, drift:false, tone:0xc4a878, sky:0xd8c6a7, accent:0xb58a4d, preview:"/assets/maps/nipa.jpg", detail:"Construction barriers, rough patches and pothole-style road hazards." },
  { id:"nagan", name:"4K-Nagan", short:"4K NAGAN", subtitle:"Dense junction • lane changes", limit:null, traffic:0.66, crowd:1, road:12, lanes:3, drift:false, tone:0x9aa9a6, sky:0xb9c8c8, accent:0x688f88, preview:"/assets/maps/4k-nagan.jpg", detail:"Congested lanes, merging traffic and tight gaps through the junction." },
  { id:"shahrah", name:"Shahrah-e-Faisal", short:"SHAHRAH", subtitle:"Major city artery • heavy traffic", limit:null, traffic:1, crowd:1, road:17, lanes:4, drift:false, tone:0x8296a6, sky:0x9db5c6, accent:0x4b748b, preview:"/assets/maps/shahrah-e-faisal.jpg", detail:"A busy multi-lane corridor with buses, vans and pedestrian crossings." }
];

const mat = (color, roughness=.85) => new THREE.MeshStandardMaterial({color, roughness});
function box(parent, x,y,z, sx,sy,sz, material, rot=0) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz), material);
  m.position.set(x,y,z); m.rotation.y=rot; m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
}
function cylinder(parent,x,y,z,r,h,material,segments=10) {
  const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r,h,segments),material);
  m.position.set(x,y,z); m.castShadow=true; parent.add(m); return m;
}
export function makeVehicle(type) {
  const g = new THREE.Group();
  const body = mat(type==="car"?0x671f2b:0x142b3d,.45), glass=mat(0x172b36,.2), tire=mat(0x101316), chrome=mat(0xb8c5c8,.35), lamp=mat(0xffe8b0,.3);
  if(type==="car") {
    box(g,0,.62,0,1.65,.48,3.25,body);
    box(g,0,1.02,-.12,1.38,.62,1.62,body);
    box(g,0,1.08,-.12,1.25,.48,1.48,glass);
    box(g,0,.38,1.48,1.52,.14,.18,chrome);
    for(const x of [-.72,.72]) {
      box(g,x,.72,1.58,.22,.17,.12,lamp);
      box(g,x,.72,-1.62,.2,.14,.1,mat(0x9e2630));
      for(const z of [-1.05,1.05]) {
        const w=new THREE.Mesh(new THREE.CylinderGeometry(.34,.34,.17,18),tire);
        w.rotation.z=Math.PI/2; w.position.set(x,.36,z); g.add(w);
        const hub=new THREE.Mesh(new THREE.CylinderGeometry(.17,.17,.18,12),chrome);
        hub.rotation.z=Math.PI/2; hub.position.copy(w.position); g.add(hub);
      }
    }
  } else {
    // A recognizable low-poly commuter motorcycle silhouette inspired by the supplied CD70 photo.
    box(g,0,.76,-.05,.34,.28,1.22,body);
    box(g,0,.96,-.48,.46,.18,.55,mat(0x101a22));
    box(g,0,1.12,.34,.34,.42,.35,chrome);
    box(g,0,1.22,.58,.34,.26,.12,lamp);
    const wheelMat=tire;
    for(const z of [-.88,.88]) {
      const w=new THREE.Mesh(new THREE.TorusGeometry(.34,.075,8,20),wheelMat);
      w.rotation.y=Math.PI/2; w.position.set(0,.39,z); g.add(w);
      const hub=new THREE.Mesh(new THREE.CylinderGeometry(.13,.13,.12,12),chrome);
      hub.rotation.z=Math.PI/2; hub.position.set(0,.39,z); g.add(hub);
    }
    cylinder(g,0,.74,-.25,.09,.6,chrome);
    box(g,0,.58,.05,.58,.12,.35,mat(0x222a2c));
    box(g,-.32,1.18,-.5,.06,.05,.62,chrome);
    box(g,.32,1.18,-.5,.06,.05,.62,chrome);
    // Simple rider silhouette
    cylinder(g,0,1.55,-.15,.17,.38,mat(0x202a38));
    const head=new THREE.Mesh(new THREE.SphereGeometry(.17,12,10),mat(0x22252a)); head.position.set(0,1.86,-.15); g.add(head);
  }
  g.userData.type=type; return g;
}

export function buildWorld(scene, map, night=false) {
  const group=new THREE.Group(); scene.add(group);
  const ground=mat(night?0x18242a:0x9b9b88), road=mat(0x30383d), sidewalk=mat(0xaaa99e), line=mat(0xe6e3d4), buildingMats=[0xb7a995,0xc4c0b3,0x8d9da0,0xd0c3ad,0x8b9696].map(c=>mat(c));
  box(group,0,-.38,0,180,.5,500,ground);
  box(group,0,-.08,0,map.road,.12,500,road);
  // sidewalks
  for(const s of [-1,1]) box(group,s*(map.road/2+.8),-.03,0,1.6,.2,500,sidewalk);
  // Lane dividers and dashed centre markings
  for(let lane=-Math.floor(map.lanes/2);lane<=Math.floor(map.lanes/2);lane++) {
    if(lane===0) continue;
    const x=lane*map.road/map.lanes;
    for(let z=-240;z<250;z+=13) box(group,x,.0,z,.09,.025,6,line);
  }
  // Repeated Karachi-inspired blocks, shops and street furniture
  for(let z=-235;z<250;z+=18) {
    for(const side of [-1,1]) {
      const x=side*(map.road/2+5.5+Math.random()*2);
      const h=5+Math.random()*13, w=5+Math.random()*6, d=8+Math.random()*7;
      const b=box(group,x,h/2-.1,z,w,h,d,buildingMats[Math.floor(Math.random()*buildingMats.length)]);
      // dark shopfront / window bands
      for(let yy=1.6;yy<h-1;yy+=2.5) box(group,x,yy,z+side*(d/2+.012),w*.72,.75,.035,mat(0x40545b,.35));
      // roof parapet
      box(group,x,h+.12,z,w+.2,.25,d+.2,mat(0x9b958b));
      if(Math.random()>.4) {
        cylinder(group,x+side*(w*.35),h+1,z,.12,2,mat(0x454d4e));
      }
    }
    // street lamps
    for(const side of [-1,1]) {
      const lx=side*(map.road/2+1.2);
      cylinder(group,lx,2.1,z,.07,4.2,mat(0x50595b));
      box(group,lx-side*.55,4.1,z,.95,.09,.12,mat(0x50595b));
      box(group,lx-side*.98,4.03,z,.3,.13,.3,mat(night?0xffd68a:0xd9d7b9));
    }
  }
  // Crosswalks at repeated intervals
  const crossings=[];
  for(let z=-190;z<230;z+=75) {
    crossings.push(z);
    for(let k=0;k<9;k++) box(group,-map.road/2+.8+k*(map.road-1.6)/8,.015,z, .72,.035,3.1,line);
    // crossing signs
    for(const side of [-1,1]) {
      box(group,side*(map.road/2+1.4),1.5,z,.12,2.8,.12,mat(0x47575a));
      box(group,side*(map.road/2+1.4),2.9,z,.55,.55,.08,mat(0xe6c24d));
    }
  }
  // Map-specific road works / median / city details
  if(map.id==="nipa") {
    for(let z=-160;z<200;z+=28) {
      box(group,map.road/2+2,.65,z,1.2,1.1,2.2,mat(0xd99b38));
      box(group,map.road/2+2,1.2,z,.12,.12,2.1,mat(0xf3e5c7));
    }
    for(let z=-140;z<190;z+=34) box(group,-map.road/2-1,.12,z,2,.18,4,mat(0x706657));
  } else if(map.id==="dha" || map.id==="shahrah") {
    box(group,0,.08,0,1.0,.18,500,mat(0x547d5e));
    for(let z=-220;z<240;z+=24) {
      cylinder(group,-.08,.65,z,.42,1.2,mat(0x3f7651));
      cylinder(group,.08,1.45,z,.78,1.5,mat(0x477b54));
    }
  }
  return {group,crossings};
}

export function makeTrafficVehicle(kind="car") {
  const g=new THREE.Group();
  const colors={car:0x527d9b,bus:0xd1a348,van:0xd5d0c2,rickshaw:0x2e8d65,chinchi:0x2e9b8b,bike:0x242c36,truck:0x8e5d48};
  const body=mat(colors[kind]||0x607d8b), glass=mat(0x263d48,.25), black=mat(0x111416);
  const dims=kind==="bus"?[2.2,2.4,6.5]:kind==="truck"?[2.4,2.3,5.6]:kind==="rickshaw"||kind==="chinchi"?[1.35,1.55,2.7]:kind==="bike"?[.8,1.1,2.2]:[1.8,1.25,3.7];
  box(g,0,dims[1]/2,0,...dims,body);
  box(g,0,dims[1]*.72,-.15,dims[0]*.82,dims[1]*.35,dims[2]*.45,glass);
  for(const x of [-dims[0]*.48,dims[0]*.48]) for(const z of [-dims[2]*.3,dims[2]*.3]) {
    const w=new THREE.Mesh(new THREE.CylinderGeometry(.25,.25,.13,12),black); w.rotation.z=Math.PI/2; w.position.set(x,.28,z); g.add(w);
  }
  return g;
}
export function makePedestrian() {
  const g=new THREE.Group(), cloth=mat([0x345d83,0x8c5b43,0x54765b,0x8c8194,0xb6a16d][Math.floor(Math.random()*5)]);
  cylinder(g,0,.75,0,.16,.72,cloth,8);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),mat(0xb78b69)); head.position.y=1.22; g.add(head);
  return g;
}
