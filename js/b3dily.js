/* RS GARAGE – 3D modely dílů, které nejsou vyříznuté z modelu vozu (ES modul, načítá se až při otevření dílu).
   Každý stavitel vrací seznam částí {n, g, ex:[x,y,z], pin:[x,y,z]}: n = název do legendy (bez n = jen kontext),
   ex = posun při rozložení, pin = kotva popisku. DRUH říká, který stavitel patří ke kterému dílu z data.js. */
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
function cvs(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')]; }
const car = { vin: '', pr: '' };
export const DRUH = {"rozvody":"timing","drazkovy":"belt","lambda":"sensor","spojka":"clutch","pbrzdy":"brakeF","pdes":"brakeF","cepy":"brakeF","tlumice":"strut","ramena":"arm","trmeny":"brakeR","zbrzdy":"brakeR","dpfjed":"dpf","dpfsen":"sensor","egr":"egr","olej":"oil","vzduch":"panel","palivo":"fuel","kabina":"cabin","brzdkap":"fluid","chladic":"radiator","termostat":"thermostat","ventilator":"fan","kondenzator":"radiator","kompresor":"compressor","pumpa":"thermostat","baterie":"battery","alternator":"alternator","starter":"starter","zhaveni":"glow","pdc":"pdc","zhaveniS":"glow","spz":"fog","spoiler":"spoiler","podbehy":"arch","lapace":"flap","krytmotor":"undertray","sterace":"wiper","sterz":"sensor","tesneni":"seal","loziska":"hub","stab":"arm","koberce":"mat","mrizkufr":"grille"};
const V3=(x,y,z)=>new THREE.Vector3(x,y,z);
const MT={
 steel:()=>new THREE.MeshPhysicalMaterial({color:0xc8ccd2,metalness:.9,roughness:.22,clearcoat:.2,clearcoatRoughness:.3}),
 iron:()=>new THREE.MeshStandardMaterial({color:0x6e7279,metalness:.8,roughness:.42}),
 dark:()=>new THREE.MeshStandardMaterial({color:0x3c3f45,metalness:.75,roughness:.36}),
 alu:()=>new THREE.MeshStandardMaterial({color:0xd6d9dd,metalness:.85,roughness:.34}),
 ss:()=>new THREE.MeshStandardMaterial({color:0xdde0e4,metalness:.95,roughness:.18}),
 rubber:()=>new THREE.MeshPhysicalMaterial({color:0x17171a,metalness:0,roughness:.62,sheen:.3,sheenRoughness:.6}),
 plastic:()=>new THREE.MeshPhysicalMaterial({color:0x1c1e21,metalness:.05,roughness:.38,clearcoat:.35,clearcoatRoughness:.25}),
 red:()=>new THREE.MeshPhysicalMaterial({color:0xc4121b,metalness:.1,roughness:.3,clearcoat:1,clearcoatRoughness:.08}),
 pad:()=>new THREE.MeshStandardMaterial({color:0x4b453e,metalness:.05,roughness:.95}),
 paper:()=>new THREE.MeshStandardMaterial({color:0xe6dbbf,metalness:0,roughness:.9,side:THREE.DoubleSide}),
 carbon:()=>new THREE.MeshStandardMaterial({color:0x34363a,metalness:0,roughness:.92,side:THREE.DoubleSide}),
 blue:()=>new THREE.MeshStandardMaterial({color:0x2a5cc0,metalness:.45,roughness:.35}),
 copper:()=>new THREE.MeshStandardMaterial({color:0xb87333,metalness:.9,roughness:.3}),
 lens:()=>new THREE.MeshPhysicalMaterial({color:0xffffff,metalness:0,roughness:.05,transparent:true,opacity:.25}),
 led:()=>new THREE.MeshStandardMaterial({color:0xffffff,emissive:0xe8f0ff,emissiveIntensity:2})
};
const M3=(geo,mat)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;return m};
const merge=a=>mergeGeometries(a.map(g=>g.index?g.toNonIndexed():g));
function circlePath(x,y,r,cw){const p=new THREE.Path();p.absarc(x,y,r,0,Math.PI*2,cw);return p}
function ring(R,r,holes,depth,segs=64){const s=new THREE.Shape();s.absarc(0,0,R,0,Math.PI*2,false);s.holes.push(circlePath(0,0,r,true));(holes||[]).forEach(([x,y,hr])=>s.holes.push(circlePath(x,y,hr,true)));return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false,curveSegments:segs})}
function rrect(w,h,r){const s=new THREE.Shape(),x=-w/2,y=-h/2;s.moveTo(x+r,y);s.lineTo(x+w-r,y);s.quadraticCurveTo(x+w,y,x+w,y+r);s.lineTo(x+w,y+h-r);s.quadraticCurveTo(x+w,y+h,x+w-r,y+h);s.lineTo(x+r,y+h);s.quadraticCurveTo(x,y+h,x,y+h-r);s.lineTo(x,y+r);s.quadraticCurveTo(x,y,x+r,y);return s}
function gear(r,teeth,depth,hole=.15){const s=new THREE.Shape(),n=teeth*4;for(let i=0;i<=n;i++){const a=i/n*Math.PI*2,k=i%4,rr=(k===1||k===2)?r:r*.9;const x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?s.lineTo(x,y):s.moveTo(x,y)}if(hole)s.holes.push(circlePath(0,0,hole,true));return new THREE.ExtrudeGeometry(s,{depth,bevelEnabled:false})}
function hexBolt(len,r,mat){const g=new THREE.Group();g.add(M3(new THREE.CylinderGeometry(r*1.8,r*1.8,r*1.2,6),mat));const t=M3(new THREE.CylinderGeometry(r,r,len,16),mat);t.position.y=-len/2-r*.6;g.add(t);
 for(let i=0;i<Math.floor(len/(r*.9));i++){const th=M3(new THREE.TorusGeometry(r,r*.12,4,16),mat);th.rotation.x=Math.PI/2;th.position.y=-r*1.2-i*r*.9;g.add(th)}return g}
function part(n,obj,ex,pin){return{n,g:obj,ex:ex||[0,0,0],pin:pin||[0,0,0]}}
const zAxis=g=>{g.rotateX(Math.PI/2);return g};

/* --- brzdy --- */
function bBrake(){const parts=[];
 const disc=new THREE.Group();const holes=[];for(let r=0;r<3;r++)for(let i=0;i<18;i++){const a=(i+r/3)/18*Math.PI*2,rr=1.12+r*.2;holes.push([Math.cos(a)*rr,Math.sin(a)*rr,.045])}
 const st=MT.steel(),ir=MT.iron();
 const p1=M3(ring(1.7,.95,holes,.09,72),st);p1.position.z=.06;const p2=M3(ring(1.7,.95,holes,.09,72),st);p2.position.z=-.15;disc.add(p1,p2);
 const vanes=[];for(let i=0;i<40;i++){const a=i/40*Math.PI*2;vanes.push(new THREE.BoxGeometry(.7,.035,.12).rotateZ(a).translate(Math.cos(a)*1.33,Math.sin(a)*1.33,0))}disc.add(M3(merge(vanes),ir));
 const hat=M3(new THREE.CylinderGeometry(.9,.9,.5,48,1,true),ir);hat.rotation.x=Math.PI/2;hat.position.z=-.4;disc.add(hat);
 const bh=[];for(let i=0;i<5;i++){const a=i/5*Math.PI*2+Math.PI/2;bh.push([Math.cos(a)*.55,Math.sin(a)*.55,.07])}const face=M3(ring(.9,.33,bh,.07,48),ir);face.position.z=-.72;disc.add(face);
 parts.push(part('Brzdový kotouč',disc,[0,0,0],[0,1.45,0]));
 const padG=(lining)=>{const g=new THREE.Group();const s=rrect(.5,1.25,.14);const bp=M3(new THREE.ExtrudeGeometry(s,{depth:.05,bevelEnabled:false}),MT.dark());g.add(bp);if(lining){const f=M3(new THREE.ExtrudeGeometry(rrect(.42,1.1,.12),{depth:.12,bevelEnabled:false}),MT.pad());f.position.z=.05;g.add(f)}return g};
 const pa=padG(true);pa.position.set(1.32,0,.17);const pb=padG(true);pb.rotation.y=Math.PI;pb.position.set(1.32,0,-.17);
 const pads=new THREE.Group();pads.add(pa,pb);parts.push(part('Destičky',pads,[0,0,1.25],[1.32,.62,.25]));
 const cal=new THREE.Group();const body=M3(new THREE.ExtrudeGeometry(rrect(.85,1.55,.22),{depth:.62,bevelEnabled:true,bevelSize:.06,bevelThickness:.06,bevelSegments:3}),MT.red());body.position.set(1.62,0,-.31);cal.add(body);
 const bore=M3(new THREE.CylinderGeometry(.27,.27,.08,32),MT.dark());bore.rotation.x=Math.PI/2;bore.position.set(1.62,0,.37);cal.add(bore);
 const nip=M3(new THREE.CylinderGeometry(.04,.05,.18,8),MT.steel());nip.position.set(1.85,.78,0);cal.add(nip);
 parts.push(part('Třmen',cal,[0,0,2.6],[1.62,.8,.3]));
 const pins=new THREE.Group();[-.62,.62].forEach(y=>{const b=hexBolt(.55,.05,MT.steel());b.rotation.x=-Math.PI/2;b.position.set(1.9,y,.6);pins.add(b)});parts.push(part('Vodicí čepy',pins,[0,0,3.5],[1.9,.62,.6]));
 const bolts=new THREE.Group();[-.5,.5].forEach(y=>{const b=hexBolt(.4,.07,MT.dark());b.rotation.x=Math.PI/2;b.position.set(1.15,y,-.75);bolts.add(b)});parts.push(part('Šrouby třmenu',bolts,[0,0,-1.3],[1.15,.5,-.75]));
 const sen=new THREE.Group();const sb=M3(new THREE.BoxGeometry(.12,.22,.1),MT.plastic());sb.position.set(1.32,.72,.3);sen.add(sb);
 const cable=M3(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(1.32,.8,.3),V3(1.4,1.2,.35),V3(1.1,1.5,.4),V3(.8,1.6,.3)]),24,.025,6),MT.rubber());sen.add(cable);
 parts.push(part('Čidlo opotřebení',sen,[0,.6,1.25],[.85,1.6,.3]));
 return parts}

/* --- přední brzda podle ETKA 615-025 (PR 1ZA, kotouč 312×25, jednopístkový plovoucí třmen). Rozměry v mm/100.
   Díly jsou modelované podle skutečných tvarů: větraný kotouč s lopatkami, třmen s mostem a prsty, držák s výstupky,
   destičky tvaru VW s drážkou, lisovaný kryt s lemem. c = číslo pozice v ETKA --- */
const BT={};   // sdílené textury (vytvoří se jednou)
function texSoustruh(){if(BT.s)return BT.s;const[c,x]=cvs(1024,1024);x.fillStyle='#808080';x.fillRect(0,0,1024,1024);
 for(let r=8;r<512;r+=1.6){const v=118+Math.random()*22|0;x.strokeStyle=`rgb(${v},${v},${v})`;x.lineWidth=1;x.beginPath();x.arc(512,512,r,0,Math.PI*2);x.stroke()}
 const t=new THREE.CanvasTexture(c);t.repeat.set(1/3.3,1/3.3);t.offset.set(.5,.5);t.wrapS=t.wrapT=THREE.ClampToEdgeWrapping;return BT.s=t}
function texZavit(){if(BT.z)return BT.z;const[c,x]=cvs(16,64);for(let y=0;y<64;y++){const v=Math.round(128+110*Math.sin(y/64*Math.PI*2*4));x.fillStyle=`rgb(${v},${v},${v})`;x.fillRect(0,y,16,1)}
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;return BT.z=t}
function texLitina(){if(BT.l)return BT.l;const[c,x]=cvs(256,256);const d=x.createImageData(256,256);for(let i=0;i<d.data.length;i+=4){const v=110+Math.random()*40|0;d.data[i]=d.data[i+1]=d.data[i+2]=v;d.data[i+3]=255}x.putImageData(d,0,0);
 const t=new THREE.CanvasTexture(c);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(3,3);return BT.l=t}
const MB={
 trecny:()=>new THREE.MeshStandardMaterial({color:0xd2d5d9,metalness:.7,roughness:.34,bumpMap:texSoustruh(),bumpScale:.6,roughnessMap:texSoustruh()}),
 litina:()=>new THREE.MeshStandardMaterial({color:0x8a8e95,metalness:.45,roughness:.66,bumpMap:texLitina(),bumpScale:.8}),
 surovy:()=>new THREE.MeshStandardMaterial({color:0x9a9fa6,metalness:.45,roughness:.6,bumpMap:texLitina(),bumpScale:1}),
 lak:()=>new THREE.MeshPhysicalMaterial({color:0x6d7178,metalness:.55,roughness:.5,clearcoat:.25,clearcoatRoughness:.4,bumpMap:texLitina(),bumpScale:.7}),   // pozinkovaná litina, nelakovaná (PR 1ZA)
 zinek:(L)=>{const m=new THREE.MeshStandardMaterial({color:0xb4b8bc,metalness:.9,roughness:.32});if(L){const t=texZavit().clone();t.needsUpdate=true;t.repeat.set(1,L);m.bumpMap=t;m.bumpScale=1.2}return m},
 plech:()=>new THREE.MeshStandardMaterial({color:0x9ba1a8,metalness:.75,roughness:.42,side:THREE.DoubleSide}),
 guma:()=>new THREE.MeshPhysicalMaterial({color:0x141416,metalness:0,roughness:.7,sheen:.4,sheenRoughness:.7}),
 oblozeni:()=>new THREE.MeshStandardMaterial({color:0x3f3a35,metalness:.05,roughness:.95,bumpMap:texLitina(),bumpScale:2}),
 plast:()=>new THREE.MeshStandardMaterial({color:0x1b1c1f,metalness:.05,roughness:.45}),
 modra:()=>new THREE.MeshStandardMaterial({color:0x2a64c8,metalness:.1,roughness:.6})
};
/* rotační tvar: profil [r, z] kolem osy Z */
const rotZ=(pr,seg,mat)=>M3(new THREE.LatheGeometry(pr.map(([r,z])=>new THREE.Vector2(r,z)),seg||64).rotateX(Math.PI/2),mat);
/* výseč mezikruží ve rovině XY */
function vysec(r0,r1,a0,a1){const s=new THREE.Shape();s.absarc(0,0,r1,a0,a1,false);s.absarc(0,0,r0,a1,a0,true);s.closePath();return s}
const exZ=(shape,d,bev,curve)=>new THREE.ExtrudeGeometry(shape,{depth:d,bevelEnabled:!!bev,bevelThickness:bev||0,bevelSize:bev||0,bevelSegments:3,curveSegments:curve||32});
const pol=(r,a,z)=>[Math.cos(a)*r,Math.sin(a)*r,z||0];
/* šroub s přírubou: hlava šestihran, příruba, dřík se závitem (osa -> +Z) */
function sroubPrir(L,d,mat,modry){const g=new THREE.Group(),zm=MB.zinek(),zt=MB.zinek(Math.max(2,L/d*1.4));
 const hl=M3(new THREE.CylinderGeometry(d*.82,d*.82,d*.62,6),zm);hl.rotation.x=Math.PI/2;hl.position.z=-d*.31-d*.12;g.add(hl);
 const fl=M3(new THREE.CylinderGeometry(d*1.05,d*1.0,d*.12,32),zm);fl.rotation.x=Math.PI/2;fl.position.z=-d*.06;g.add(fl);
 const dr=M3(new THREE.CylinderGeometry(d*.5,d*.5,L,24),zt);dr.rotation.x=Math.PI/2;dr.position.z=L/2;g.add(dr);
 const sp=M3(new THREE.ConeGeometry(d*.5,d*.18,24),zm);sp.rotation.x=Math.PI/2;sp.position.z=L+d*.09;g.add(sp);
 if(modry){const m=M3(new THREE.CylinderGeometry(d*.52,d*.52,L*.35,24),MB.modra());m.rotation.x=Math.PI/2;m.position.z=L*.72;g.add(m)}
 return g}
function bBrakeF(){const parts=[],P=(c,n,g,ex,pin,rel)=>{if(rel)pin=[g.position.x+pin[0],g.position.y+pin[1],g.position.z+pin[2]];const p=part(n,g,ex,pin);p.c=c;parts.push(p)};
 const S=(r,u,d)=>[r*.825+(d||0)*.55,u,-r*.565+(d||0)*.8],PI=Math.PI,AC=PI;   // AC = úhel, kde sedí třmen (vlevo)
 /* 12 kotouč 312×25 větraný, 5/112, středicí otvor 65 */
 const disc=new THREE.Group(),tr=MB.trecny(),li=MB.litina();
 [[.04,.085],[-.125,.085]].forEach(([z,t])=>{const m=M3(exZ(vysec(.97,1.56,0,PI*2),t,0,96),tr);m.position.z=z;disc.add(m)});
 const lop=[];for(let i=0;i<37;i++){const a=i/37*PI*2,s0=new THREE.Shape();s0.moveTo(1.0,-.022);s0.quadraticCurveTo(1.28,-.06,1.555,-.03);s0.lineTo(1.555,.03);s0.quadraticCurveTo(1.28,.0,1.0,.022);s0.closePath();
  lop.push(new THREE.ExtrudeGeometry(s0,{depth:.08,bevelEnabled:false}).rotateZ(a).translate(0,0,-.04))}disc.add(M3(merge(lop),li));
 const okraj=[];[1.555,.975].forEach(r=>okraj.push(new THREE.CylinderGeometry(r,r,.25,96,1,true).rotateX(PI/2)));   // obvod a vnitřek třecích ploch
 const ok=M3(merge(okraj),li);ok.material.side=THREE.DoubleSide;disc.add(ok);
 disc.add(rotZ([[.975,.125],[.95,.13],[.9,.17],[.875,.22],[.86,.42],[.85,.455],[.83,.47]],72,li));   // stěna klobouku s rádiusy
 const dira=[];for(let i=0;i<5;i++)dira.push([...pol(.56,PI/2+i/5*PI*2).slice(0,2),.075]);dira.push([...pol(.56,PI/2+PI/5).slice(0,2),.033]);
 const cel=M3(exZ((()=>{const s=new THREE.Shape();s.absarc(0,0,.84,0,PI*2,false);s.holes.push(circlePath(0,0,.327,true));dira.forEach(([x,y,r])=>s.holes.push(circlePath(x,y,r,true)));return s})(),.055,.008,64),li);cel.position.z=.44;disc.add(cel);
 P('12','Brzdový kotouč 312×25',disc,S(2.4,-.3),[.9,1.3,.13]);
 /* 13 šroub kotouče M6×16, zápustná hlava s vnitřním šestihranem */
 const scr=new THREE.Group(),zm=MB.zinek();const hl=rotZ([[0,.0],[.07,.0],[.032,.035],[.03,.035]],32,zm);scr.add(hl);
 const sx=M3(new THREE.CylinderGeometry(.024,.024,.02,6),MB.plast());sx.rotation.x=PI/2;sx.position.z=.003;scr.add(sx);
 const sd=M3(new THREE.CylinderGeometry(.03,.03,.16,16),MB.zinek(5));sd.rotation.x=PI/2;sd.position.z=-.1;scr.add(sd);scr.rotation.x=PI;
 scr.position.set(...pol(.56,PI/2+PI/5,.5));P('13','Šroub kotouče M6×16',scr,S(4.3,-.9,1),[0,.07,0],1);
 /* 14 kryt kotouče: lisovaný plech s lemem, prolisy a úchyty */
 const shg=new THREE.Group(),pl=MB.plech(),gap=.72;
 const shG=exZ(vysec(.86,1.6,AC+gap,AC-gap+PI*2),.02,0,96);bendGeo(shG,(x,y)=>{const r=Math.hypot(x,y);return -.08*Math.max(0,(r-.9)/.7)});shg.add(M3(shG,pl));
 const lem=M3(new THREE.CylinderGeometry(1.6,1.6,.14,96,1,true,PI/2-AC+gap,PI*2-2*gap).rotateX(PI/2),pl);lem.position.z=-.02;shg.add(lem);
 [1.08,1.36].forEach(r=>{const t=M3(new THREE.TorusGeometry(r,.018,8,96,PI*2-2*gap-.3),pl);t.rotation.z=AC+gap+.15;t.position.z=.012-.08*Math.max(0,(r-.9)/.7);shg.add(t)});
 [1.9,3.1,4.4].forEach(a=>{const u=M3(exZ((()=>{const s=new THREE.Shape();s.absarc(0,0,.11,0,PI*2,false);s.holes.push(circlePath(0,0,.035,true));return s})(),.02),pl);u.position.set(...pol(.98,a,-.005));shg.add(u)});
 shg.position.z=-.36;P('14','Kryt kotouče',shg,S(.8,1.5,-.6),[...pol(1.25,1.2,-.38)]);
 /* 15 šrouby krytu M6×12, oválná hlava s vnitřním šestihranem */
 const b15=new THREE.Group();[1.9,3.1,4.4].forEach(a=>{const b=new THREE.Group();b.add(rotZ([[0,0],[.075,0],[.07,.02],[.045,.045],[0,.05]],24,MB.zinek()));const s6=M3(new THREE.CylinderGeometry(.022,.022,.02,6),MB.plast());s6.rotation.x=PI/2;s6.position.z=.045;b.add(s6);
  const t=M3(new THREE.CylinderGeometry(.03,.03,.12,12),MB.zinek(4));t.rotation.x=PI/2;t.position.z=-.06;b.add(t);b.position.set(...pol(.98,a,-.33));b15.add(b)});
 P('15','Šrouby krytu M6×12',b15,S(1.9,2.3,-.3),[...pol(.98,1.9,-.28)]);
 /* těhlice (kontext, bez čísla): náboj, horní objímka tlumiče, spodní čep, rameno řízení, oka pro držák */
 const kn=new THREE.Group(),km=MB.surovy();
 const nab=rotZ([[.4,-.25],[.66,-.25],[.7,-.2],[.7,.05],[.62,.1],[.4,.1]],56,km);kn.add(nab);
 const telo=M3(exZ(shapeXY([[-.35,-.75],[.35,-.75],[.62,-.35],[.66,.4],[.45,1.0],[.3,1.75],[-.05,1.8],[-.2,1.05],[-.55,.55],[-.7,-.2]]),.2,.05),km);telo.position.z=-.22;kn.add(telo);
 const obj=M3(new THREE.CylinderGeometry(.27,.27,.55,32,1,true),km);obj.material.side=THREE.DoubleSide;obj.position.set(.12,1.95,-.12);kn.add(obj);
 [-.08,.32].forEach(x=>{const e=M3(new THREE.BoxGeometry(.12,.5,.25),km);e.position.set(.12+x,1.75,.08);kn.add(e)});
 const cep=M3(new THREE.CylinderGeometry(.16,.2,.3,24),km);cep.position.set(.05,-.95,-.12);kn.add(cep);
 const rr=M3(exZ(shapeXY([[.5,-.35],[1.35,-.55],[1.45,-.38],[.6,-.05]]),.14,.03),km);rr.position.z=-.18;kn.add(rr);
 [-.62,.62].forEach(y=>{const e=M3(new THREE.CylinderGeometry(.16,.16,.26,24),km);e.rotation.x=PI/2;e.position.set(...pol(1.12,AC+y*.95,-.12));kn.add(e);
  const sp=M3(new THREE.BoxGeometry(.5,.22,.2),km);sp.position.set(...pol(.85,AC+y*.95,-.12));sp.rotation.z=AC+y*.95;kn.add(sp)});
 kn.position.z=-.72;parts.push(part('',kn,S(-1.2,2.6,-1.2),[0,0,0]));
 /* 6 držák třmenu: vnitřní rám, dva mosty přes kotouč, vnější ramena, oka pro šrouby, nerezové vodítka destiček */
 const car=new THREE.Group(),cm=MB.surovy(),aw=.58;
 [-1,1].forEach(sg=>{const n=M3(exZ(vysec(.98,1.62,sg<0?AC-aw:AC+aw-.17,sg<0?AC-aw+.17:AC+aw),.12,.02,24),cm);n.position.z=-.42;car.add(n)});   // dvě nohy rámu
 const pricka=M3(exZ(vysec(.9,1.04,AC-aw,AC+aw),.12,.02,40),cm);pricka.position.z=-.42;car.add(pricka);   // spodní příčka u náboje, nad ní okno pro píst
 [-1,1].forEach(sg=>{const a=AC+sg*(aw-.07);
  const most=M3(exZ(vysec(1.57,1.71,a-.07,a+.07),.74,.015,16),cm);most.position.z=-.4;car.add(most);
  const ven=M3(exZ(vysec(1.15,1.71,a-.08,a+.08),.08,.012,16),cm);ven.position.z=.27;car.add(ven);
  const oko=rotZ([[.055,-.1],[.13,-.1],[.15,-.08],[.15,.08],[.13,.1],[.055,.1]],28,cm);oko.position.set(...pol(1.1,AC+sg*.66,-.48));car.add(oko);
  [1.08,1.46].forEach(r=>{const vod=M3(new THREE.BoxGeometry(.06,.05,.56),MB.zinek());vod.position.set(...pol(r,a-sg*.075,-.02));vod.rotation.z=a;car.add(vod)})});
 P('6','Držák třmenu',car,S(-.5,-2.1),[...pol(1.64,AC+.5,-.1)]);
 /* 4 šrouby držáku M14×1,5×55 (z vnitřní strany přes těhlici) */
 const b4=new THREE.Group();[-1,1].forEach(sg=>{const b=sroubPrir(.55,.14);b.position.set(...pol(1.1,AC+sg*.66,-1.05));b4.add(b)});P('4','Šrouby držáku M14×1,5×55',b4,S(-2.8,1.9),[...pol(1.1,AC+.66,-1.1)]);
 /* 10 destičky: nosná deska tvaru VW s oušky, obložení s drážkou a zkosením, tlumicí plech */
 const pad=(vnitrni)=>{const g=new THREE.Group(),a0=.36;
  const s=new THREE.Shape();s.absarc(0,0,1.52,AC-a0,AC+a0,false);s.lineTo(...pol(1.42,AC+a0+.07).slice(0,2));s.lineTo(...pol(1.18,AC+a0+.07).slice(0,2));s.absarc(0,0,1.02,AC+a0,AC-a0,true);s.lineTo(...pol(1.18,AC-a0-.07).slice(0,2));s.lineTo(...pol(1.42,AC-a0-.07).slice(0,2));s.closePath();
  const deska=M3(exZ(s,.05,.006,40),MB.lak());g.add(deska);
  const plech=M3(exZ(vysec(1.06,1.48,AC-a0+.04,AC+a0-.04),.008,0,32),MB.zinek());plech.position.z=-.008;g.add(plech);
  [-1,1].forEach(sg=>{const ob=M3(exZ(vysec(1.06,1.48,sg<0?AC-a0+.03:AC+.012,sg<0?AC-.012:AC+a0-.03),.1,.012,32),MB.oblozeni());ob.position.z=.05;g.add(ob)});
  if(vnitrni){const pr=M3(new THREE.TorusGeometry(.12,.012,6,24,PI*1.4),MB.zinek());pr.position.set(-1.27,0,-.03);pr.rotation.z=PI*.8;g.add(pr)}
  return g};
 const pa=pad(true);pa.position.z=-.29;const pb=pad(false);pb.rotation.y=PI;pb.position.set(0,0,.29);pb.rotation.z=0;
 const pbw=new THREE.Group();pbw.add(pb);pbw.rotation.y=0;const pads=new THREE.Group();pads.add(pa);
 const pb2=pad(false);pb2.scale.z=-1;pb2.position.z=.29;pads.add(pb2);
 P('10','Sada destiček s čidlem',pads,S(.5,-.4,.8),[...pol(1.52,AC-.2,.27)]);
 /* 11 kontakt čidla: klip na destičce, kabel s průchodkou, konektor */
 const sen=new THREE.Group(),sp0=pol(1.5,AC+.25,-.3);const klip=M3(new THREE.BoxGeometry(.09,.13,.08),MB.plast());klip.position.set(...sp0);sen.add(klip);
 sen.add(M3(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(sp0[0],sp0[1],sp0[2]),V3(sp0[0]-.08,sp0[1]+.25,-.35),V3(-1.55,.95,-.5),V3(-1.35,1.35,-.62),V3(-1.0,1.55,-.7)]),40,.016,8),MB.guma()));
 const pruch=rotZ([[.0,-.03],[.04,-.03],[.04,.03],[0,.03]],16,MB.guma());pruch.position.set(-1.55,.95,-.5);sen.add(pruch);
 const kon=new THREE.Group();kon.add(M3(new THREE.BoxGeometry(.16,.09,.1),MB.plast()));const zam=M3(new THREE.BoxGeometry(.06,.02,.06),MB.plast());zam.position.y=.055;kon.add(zam);kon.position.set(-.94,1.57,-.7);sen.add(kon);
 P('11','Kontakt čidla opotřebení',sen,S(.4,1.0,.8),[-.94,1.63,-.7]);
 /* 1 těleso třmenu: válec pístu s víkem, most přes kotouč s oknem, vnější prsty, oka vodicích čepů, přípoj hadice */
 const cal=new THREE.Group(),lk=MB.lak(),ab=.4;
 const pc=pol(1.27,AC);const val=rotZ([[.0,-.86],[.2,-.86],[.3,-.83],[.36,-.76],[.38,-.66],[.38,-.32],[.4,-.3],[.4,-.27]],48,lk);val.position.set(pc[0],pc[1],0);cal.add(val);
 [-1,1].forEach(sg=>{const m=M3(exZ(vysec(1.6,1.84,sg<0?AC-ab+.04:AC+.1,sg<0?AC-.1:AC+ab-.04),.82,.04,24),lk);m.position.z=-.44;cal.add(m)});   // most přes kotouč s oknem uprostřed
 const pas=M3(exZ(vysec(1.6,1.86,AC-ab,AC+ab),.14,.03,32),lk);pas.position.z=.3;cal.add(pas);   // vnější pás
 [-1,1].forEach(sg=>{const a0=AC+sg*.09,a1=AC+sg*.3,f=new THREE.Shape();   // dva prsty přes vnější destičku
  f.moveTo(...pol(1.62,Math.min(a0,a1)).slice(0,2));f.absarc(0,0,1.62,Math.min(a0,a1),Math.max(a0,a1),false);f.lineTo(...pol(1.25,Math.max(a0,a1)-.02).slice(0,2));f.quadraticCurveTo(...pol(1.08,(a0+a1)/2).slice(0,2),...pol(1.25,Math.min(a0,a1)+.02).slice(0,2));f.closePath();
  const m=M3(exZ(f,.12,.03,24),lk);m.position.z=.31;cal.add(m)});
 const wb=M3(exZ(vysec(1.5,1.7,AC-.2,AC+.2),.3,.02,16),lk);wb.position.z=-.62;cal.add(wb);   // spoj válce s mostem
 [-1,1].forEach(sg=>{const q=pol(1.3,AC+sg*.6);const o=rotZ([[.06,-.66],[.13,-.66],[.15,-.62],[.15,-.36],[.13,-.32],[.06,-.32]],28,lk);o.position.set(q[0],q[1],0);cal.add(o);
  const zb=M3(new THREE.BoxGeometry(.26,.22,.3),lk);const w=pol(1.24,AC+sg*.44,-.5);zb.position.set(...w);zb.rotation.z=AC+sg*.44;cal.add(zb)});
 const hp=pol(1.12,AC+.12,-.7);const hb=rotZ([[0,0],[.07,0],[.07,.1],[0,.1]],20,lk);hb.rotation.y=-PI/2;hb.position.set(hp[0]-.3,hp[1],hp[2]);cal.add(hb);
 const vb=rotZ([[0,0],[.075,0],[.075,.12],[0,.12]],20,lk);vb.rotation.x=-PI/2;const vp=pol(1.2,AC-.18,-.62);vb.position.set(vp[0],vp[1]+.33,vp[2]);cal.add(vb);
 P('1','Brzdový třmen (těleso)',cal,S(-2.3,-.9,.4),[...pol(1.86,AC-.25,-.1)]);
 /* 3 odvzdušňovací ventil: šestihran, kuželová špička, závit; 2 gumová krytka */
 const v3=new THREE.Group();const v6=M3(new THREE.CylinderGeometry(.055,.055,.06,6),MB.zinek());v3.add(v6);
 const vz=M3(new THREE.CylinderGeometry(.038,.038,.14,16),MB.zinek(3));vz.position.y=-.1;v3.add(vz);const vt=rotZ([[.0,.03],[.028,.03],[.02,.12],[.012,.12],[0,.12]],16,MB.zinek());vt.rotation.x=-PI/2;v3.add(vt);
 v3.position.set(vp[0],vp[1]+.47,vp[2]);P('3','Odvzdušňovací ventil',v3,S(-3.4,.6,.6),[0,.14,0],1);
 const c2=new THREE.Group();c2.add(rotZ([[0,.0],[.045,0],[.045,-.06],[.035,-.07],[.0,-.07]],20,MB.guma()));c2.rotation.x=PI/2;c2.position.set(vp[0],vp[1]+.62,vp[2]);
 P('2','Krytka ventilu',c2,S(-3.4,1.4,.6),[0,.05,0],1);
 /* 5 sada těsnění: čtvercový kroužek pístu a prachovka (měch) */
 const g5=new THREE.Group();g5.add(rotZ([[.285,-.02],[.32,-.02],[.32,.02],[.285,.02]],48,MB.guma()));
 const mech=[];for(let i=0;i<=12;i++){const t=i/12;mech.push([.3+.06*t+(i%2?.025:0),.06+t*.14])}const bt=rotZ([[.3,.04],...mech],48,MB.guma());g5.add(bt);g5.position.set(pc[0],pc[1],-.3);
 P('5','Sada těsnění třmenu',g5,S(-4.2,-1.2,1),[0,.4,.1],1);
 /* 7 manžety vodicích čepů (gumové měchy), 8 šrouby M8×22 se zajištěním */
 const g7=new THREE.Group();[-1,1].forEach(sg=>{const q=pol(1.3,AC+sg*.6);const pr7=[[.05,-.3]];for(let i=0;i<=8;i++)pr7.push([.075+(i%2?.028:0),-.3+i*.03]);pr7.push([.05,-.06]);const m=rotZ(pr7,24,MB.guma());m.position.set(q[0],q[1],0);g7.add(m)});
 P('7','Manžety vodicích čepů',g7,S(-1.6,-3.1,.6),[...pol(1.3,AC+.6,-.18)]);
 const g8=new THREE.Group();[-1,1].forEach(sg=>{const q=pol(1.3,AC+sg*.6);const b=sroubPrir(.22,.08,null,true);b.position.set(q[0],q[1],-.72);g8.add(b)});
 P('8','Šrouby třmenu M8×22',g8,S(-3.2,-2.7,.4),[...pol(1.3,AC+.6,-.78)]);
 /* 16 pasta, 17 tuk: hliníkové tuby se zalisovaným koncem a víčkem */
 const tuba=(L,R,col,pruh)=>{const g=new THREE.Group(),al=new THREE.MeshStandardMaterial({color:col,metalness:.75,roughness:.32});
  g.add(rotZ([[0,-L/2],[R*.3,-L/2],[R,-L/2+.06],[R,L/2-.04],[R*.55,L/2+.02],[R*.4,L/2+.05],[0,L/2+.05]],32,al));
  const kr=M3(new THREE.BoxGeometry(R*2.3,.025,.09),al);kr.rotation.x=PI/2;kr.position.z=-L/2-.03;kr.rotation.set(0,0,0);kr.position.set(0,0,-L/2-.03);kr.scale.set(1,1,1);
  const zal=M3(new THREE.BoxGeometry(R*2.2,R*.35,.1),al);zal.position.z=-L/2-.03;g.add(zal);
  const vic=M3(new THREE.CylinderGeometry(R*.42,R*.42,.1,16),MB.plast());vic.rotation.x=PI/2;vic.position.z=L/2+.1;g.add(vic);
  const pb=M3(new THREE.CylinderGeometry(R*1.01,R*1.01,L*.3,32,1,true),new THREE.MeshStandardMaterial({color:pruh,roughness:.5}));pb.rotation.x=PI/2;g.add(pb);
  g.rotation.set(-PI/2+.25,0,PI/2.6);return g};
 const t16=tuba(.75,.12,0xb9bdc2,0x1f4f9a);t16.position.set(-1.3,0,0);P('16','Tuhá mazací pasta 100 g',t16,S(-4.4,-3.0,.4),[0,.15,0],1);
 const t17=tuba(1.0,.14,0xcfd3d8,0xc8102e);t17.position.set(-1.3,0,0);P('17','Lithiový mazací tuk 180 g',t17,S(-4.4,-3.75,.4),[0,.17,0],1);
 return parts.sort((x,y)=>(+x.c||99)-(+y.c||99))}

/* --- zadní brzda podle ETKA 615-062 (PR 1KT, kotouč 272×10 plný, červený třmen TRW s mechanickou ruční brzdou) --- */
function bBrakeR(){const parts=[],P=(c,n,g,ex,pin,rel)=>{if(rel)pin=[g.position.x+pin[0],g.position.y+pin[1],g.position.z+pin[2]];const p=part(n,g,ex,pin);p.c=c;parts.push(p)};
 const S=(r,u,d)=>[r*.825+(d||0)*.55,u,-r*.565+(d||0)*.8],PI=Math.PI,AC=PI;
 const cerv=()=>new THREE.MeshPhysicalMaterial({color:0xb8121c,metalness:.15,roughness:.3,clearcoat:1,clearcoatRoughness:.08});
 /* 7 kotouč 272×10 plný, 5/112 */
 const disc=new THREE.Group(),tr=MB.trecny(),li=MB.litina();
 const pl=M3(exZ(vysec(.84,1.36,0,PI*2),.1,.006,96),tr);pl.position.z=-.05;disc.add(pl);
 const ok=M3(new THREE.CylinderGeometry(1.36,1.36,.1,96,1,true).rotateX(PI/2),li);ok.material.side=THREE.DoubleSide;disc.add(ok);
 disc.add(rotZ([[.84,.05],[.82,.06],[.79,.1],[.78,.36],[.77,.41],[.75,.43]],72,li));
 const dira=[];for(let i=0;i<5;i++)dira.push([...pol(.56,PI/2+i/5*PI*2).slice(0,2),.075]);dira.push([...pol(.56,PI/2+PI/5).slice(0,2),.033]);
 const cel=M3(exZ((()=>{const s=new THREE.Shape();s.absarc(0,0,.77,0,PI*2,false);s.holes.push(circlePath(0,0,.33,true));dira.forEach(([x,y,r])=>s.holes.push(circlePath(x,y,r,true)));return s})(),.05,.008,64),li);cel.position.z=.41;disc.add(cel);
 P('7','Brzdový kotouč 272×10',disc,S(2.2,.6),[.8,1.15,.06]);
 /* 15 šroub kotouče M6×16 */
 const scr=new THREE.Group();scr.add(rotZ([[0,0],[.07,0],[.032,.035],[.03,.035]],32,MB.zinek()));const sd=M3(new THREE.CylinderGeometry(.03,.03,.16,16),MB.zinek(5));sd.rotation.x=PI/2;sd.position.z=-.1;scr.add(sd);scr.rotation.x=PI;
 scr.position.set(...pol(.56,PI/2+PI/5,.46));P('15','Šroub kotouče M6×16',scr,S(3.9,0,1),[0,.07,0],1);
 /* 8 kryt kotouče: plech s velkým výřezem pro třmen a lemem */
 const shg=new THREE.Group(),pm=MB.plech(),gap=.85;
 const shG=exZ(vysec(.62,1.42,AC+gap,AC-gap+PI*2),.02,0,96);bendGeo(shG,(x,y)=>{const r=Math.hypot(x,y);return -.07*Math.max(0,(r-.7)/.7)});shg.add(M3(shG,pm));
 const lem=M3(new THREE.CylinderGeometry(1.42,1.42,.12,96,1,true,PI/2-AC+gap,PI*2-2*gap).rotateX(PI/2),pm);lem.position.z=-.02;shg.add(lem);
 const t=M3(new THREE.TorusGeometry(1.05,.018,8,96,PI*2-2*gap-.3),pm);t.rotation.z=AC+gap+.15;t.position.z=-.03;shg.add(t);
 shg.position.z=-.3;P('8','Kryt kotouče',shg,S(.2,2.0,-.6),[...pol(1.1,1.3,-.34)]);
 /* 14 šrouby krytu M6×12 */
 const b14=new THREE.Group();[1.6,PI*1.5+.2].forEach(a=>{const b=new THREE.Group();b.add(rotZ([[0,0],[.075,0],[.07,.02],[.045,.045],[0,.05]],24,MB.zinek()));const tt=M3(new THREE.CylinderGeometry(.03,.03,.12,12),MB.zinek(4));tt.rotation.x=PI/2;tt.position.z=-.06;b.add(tt);b.position.set(...pol(.7,a,-.27));b14.add(b)});
 P('14','Šrouby krytu M6×12',b14,S(1.4,2.7,-.3),[...pol(.7,1.6,-.22)]);
 /* 2 držák třmenu */
 const car=new THREE.Group(),cm=MB.surovy(),aw=.5;
 [-1,1].forEach(sg=>{const n=M3(exZ(vysec(.88,1.42,sg<0?AC-aw:AC+aw-.15,sg<0?AC-aw+.15:AC+aw),.1,.02,24),cm);n.position.z=-.36;car.add(n);
  const a=AC+sg*(aw-.06);const most=M3(exZ(vysec(1.38,1.5,a-.06,a+.06),.6,.015,16),cm);most.position.z=-.34;car.add(most);
  const ven=M3(exZ(vysec(1.05,1.5,a-.07,a+.07),.07,.012,16),cm);ven.position.z=.2;car.add(ven);
  const oko=rotZ([[.05,-.09],[.12,-.09],[.13,-.07],[.13,.07],[.12,.09],[.05,.09]],28,cm);oko.position.set(...pol(1.0,AC+sg*.6,-.4));car.add(oko)});
 const pr=M3(exZ(vysec(.8,.92,AC-aw,AC+aw),.1,.02,40),cm);pr.position.z=-.36;car.add(pr);
 P('2','Držák třmenu',car,S(.2,-2.2),[...pol(1.5,AC+.42,-.05)]);
 /* 16 šrouby držáku M12×1,5×65 s vnitřním vícehranem */
 const b16=new THREE.Group();[-1,1].forEach(sg=>{const b=new THREE.Group();b.add(rotZ([[0,-.13],[.12,-.13],[.13,-.11],[.13,0],[0,0]],32,MB.zinek()));
  const v=M3(new THREE.CylinderGeometry(.06,.06,.02,12),MB.plast());v.rotation.x=PI/2;v.position.z=-.135;b.add(v);const d=M3(new THREE.CylinderGeometry(.06,.06,.65,20),MB.zinek(8));d.rotation.x=PI/2;d.position.z=.32;b.add(d);
  b.position.set(...pol(1.0,AC+sg*.6,-.95));b16.add(b)});P('16','Šrouby držáku M12×1,5×65',b16,S(-2.4,2.6),[...pol(1.0,AC+.6,-1.1)]);
 /* 10 destičky */
 const pad=()=>{const g=new THREE.Group(),a0=.3;const s=new THREE.Shape();s.absarc(0,0,1.34,AC-a0,AC+a0,false);s.lineTo(...pol(1.26,AC+a0+.06).slice(0,2));s.lineTo(...pol(1.1,AC+a0+.06).slice(0,2));s.absarc(0,0,.92,AC+a0,AC-a0,true);s.lineTo(...pol(1.1,AC-a0-.06).slice(0,2));s.lineTo(...pol(1.26,AC-a0-.06).slice(0,2));s.closePath();
  g.add(M3(exZ(s,.045,.005,40),MB.lak()));const ob=M3(exZ(vysec(.95,1.31,AC-a0+.03,AC+a0-.03),.09,.01,32),MB.oblozeni());ob.position.z=.045;g.add(ob);
  const pz=M3(exZ(vysec(.97,1.29,AC-a0+.05,AC+a0-.05),.008,0,32),MB.zinek());pz.position.z=-.008;g.add(pz);return g};
 const pads=new THREE.Group();const pa=pad();pa.position.z=-.19;pads.add(pa);const pb=pad();pb.scale.z=-1;pb.position.z=.19;pads.add(pb);
 P('10','Sada destiček',pads,S(.9,-.2,.8),[...pol(1.34,AC-.15,.18)]);
 /* 1 těleso třmenu (červené): válec pístu s mechanismem ruční brzdy, most, prst, oka */
 const cal=new THREE.Group(),cr=cerv(),ab=.36,pc=pol(1.12,AC);
 const val=rotZ([[0,-.95],[.16,-.95],[.24,-.9],[.3,-.8],[.32,-.6],[.32,-.25],[.34,-.22],[.34,-.18]],48,cr);val.position.set(pc[0],pc[1],0);cal.add(val);
 [-1,1].forEach(sg=>{const m=M3(exZ(vysec(1.42,1.62,sg<0?AC-ab+.04:AC+.08,sg<0?AC-.08:AC+ab-.04),.66,.035,24),cr);m.position.z=-.36;cal.add(m)});
 const pas=M3(exZ(vysec(1.42,1.62,AC-ab,AC+ab),.12,.03,32),cr);pas.position.z=.2;cal.add(pas);
 const pf=new THREE.Shape();pf.absarc(0,0,1.44,AC-ab+.06,AC+ab-.06,false);pf.lineTo(...pol(1.12,AC+ab-.1).slice(0,2));pf.quadraticCurveTo(...pol(.95,AC).slice(0,2),...pol(1.12,AC-ab+.1).slice(0,2));pf.closePath();
 const prst=M3(exZ(pf,.11,.03,32),cr);prst.position.z=.21;cal.add(prst);
 const wb=M3(exZ(vysec(1.36,1.52,AC-.18,AC+.18),.26,.02,16),cr);wb.position.z=-.48;cal.add(wb);
 [-1,1].forEach(sg=>{const q=pol(1.0,AC+sg*.6);const o=rotZ([[.05,-.55],[.11,-.55],[.13,-.52],[.13,-.3],[.11,-.27],[.05,-.27]],28,cr);o.position.set(q[0],q[1],0);cal.add(o);
  const zb=M3(new THREE.BoxGeometry(.22,.2,.26),cr);zb.position.set(...pol(1.08,AC+sg*.4,-.42));zb.rotation.z=AC+sg*.4;cal.add(zb)});
 // páka ruční brzdy na zadní straně + držák lanka
 const hrid=M3(new THREE.CylinderGeometry(.06,.06,.12,16),MB.zinek());hrid.rotation.x=PI/2;hrid.position.set(pc[0],pc[1],-1.0);cal.add(hrid);
 const paka=M3(exZ(shapeXY([[-.05,-.05],[.05,-.05],[.07,.55],[-.03,.58]]),.05,.01),MB.lak());paka.position.set(pc[0]-.03,pc[1],-1.08);paka.rotation.z=-.5;cal.add(paka);
 const drz=M3(exZ(shapeXY([[0,0],[.3,.05],[.33,.14],[.03,.11]]),.05,.01),cr);drz.position.set(pc[0]+.05,pc[1]-.3,-.88);drz.rotation.z=PI*1.25;cal.add(drz);
 P('1','Brzdový třmen (těleso) – červený',cal,S(-2.2,-.8,.4),[...pol(1.62,AC-.2,-.1)]);
 /* 17 vratná pružina páky */
 const sp=new THREE.Group();const hel=[];for(let i=0;i<=80;i++){const t=i/80,a=t*PI*2*3.2;hel.push(V3(Math.cos(a)*.09,Math.sin(a)*.09,-t*.12))}hel.push(V3(.25,-.05,-.12));hel.push(V3(.4,.05,-.12));
 sp.add(M3(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(hel),160,.012,6),MB.zinek()));sp.position.set(pc[0],pc[1],-.98);
 P('17','Pružina páky ruční brzdy',sp,S(-3.6,.4,.2),[0,.12,-.05],1);
 /* 4 odvzdušňovací ventil, 5 krytka */
 const vp=pol(1.05,AC-.25,-.6);const v4=new THREE.Group();v4.add(M3(new THREE.CylinderGeometry(.05,.05,.055,6),MB.zinek()));const vz=M3(new THREE.CylinderGeometry(.034,.034,.13,16),MB.zinek(3));vz.position.y=-.09;v4.add(vz);
 const vt=rotZ([[0,.03],[.025,.03],[.018,.11],[0,.11]],16,MB.zinek());vt.rotation.x=-PI/2;v4.add(vt);v4.position.set(vp[0],vp[1]+.4,vp[2]);
 P('4','Odvzdušňovací ventil',v4,S(-3.4,-1.6,.4),[0,.13,0],1);
 const c5=new THREE.Group();c5.add(rotZ([[0,0],[.042,0],[.042,-.055],[.032,-.065],[0,-.065]],20,MB.guma()));c5.rotation.x=PI/2;c5.position.set(vp[0],vp[1]+.55,vp[2]);
 P('5','Krytka ventilu',c5,S(-3.4,-2.2,.4),[0,.05,0],1);
 /* 12 sada těsnění */
 const g12=new THREE.Group();g12.add(rotZ([[.19,-.015],[.22,-.015],[.22,.015],[.19,.015]],40,MB.guma()));const mech=[];for(let i=0;i<=10;i++){const k=i/10;mech.push([.2+.05*k+(i%2?.02:0),.04+k*.11])}g12.add(rotZ([[.2,.03],...mech],40,MB.guma()));g12.position.set(pc[0],pc[1],-.25);
 P('12','Sada těsnění třmenu',g12,S(-1.6,-3.0,1),[0,.3,.1],1);
 /* 11 manžety vodicích čepů, 3 šrouby M8×22 */
 const g11=new THREE.Group();[-1,1].forEach(sg=>{const q=pol(1.0,AC+sg*.6);const pr11=[[.045,-.27]];for(let i=0;i<=7;i++)pr11.push([.068+(i%2?.024:0),-.27+i*.028]);pr11.push([.045,-.05]);const m=rotZ(pr11,24,MB.guma());m.position.set(q[0],q[1],0);g11.add(m)});
 P('11','Manžety vodicích čepů',g11,S(.2,-3.0,.6),[...pol(1.0,AC+.6,-.15)]);
 const g3=new THREE.Group();[-1,1].forEach(sg=>{const q=pol(1.0,AC+sg*.6);const b=sroubPrir(.22,.08,null,true);b.position.set(q[0],q[1],-.62);g3.add(b)});
 P('3','Šrouby třmenu M8×22',g3,S(-1.2,2.3),[...pol(1.0,AC+.6,-.68)]);
 return parts.sort((x,y)=>(+x.c||99)-(+y.c||99))}

/* --- rozvody --- */
function bTiming(){const parts=[];
 const pts=[[-2.3,1.2],[-1.5,2.15],[-.6,1.5],[.3,2.15],[1.2,2.1],[2.0,1.3],[1.95,.1],[1.0,-.9],[.4,-1.9],[-.5,-2.0],[-1.05,-1.2],[-1.9,-.3]].map(([x,y])=>V3(x,y,0));
 const curve=new THREE.CatmullRomCurve3(pts,true,'catmullrom',.5);
 const belt=new THREE.Group();
 const bg=new THREE.ExtrudeGeometry(new THREE.Shape([new THREE.Vector2(-.035,-.17),new THREE.Vector2(.035,-.17),new THREE.Vector2(.035,.17),new THREE.Vector2(-.035,.17)]),{steps:260,bevelEnabled:false,extrudePath:curve});
 belt.add(M3(bg,MT.rubber()));
 const tooth=new THREE.BoxGeometry(.05,.06,.32),N=150,inst=new THREE.InstancedMesh(tooth,MT.rubber(),N),d=new THREE.Object3D(),c0=V3(0,.1,0);
 for(let i=0;i<N;i++){const t=i/N,p=curve.getPointAt(t),tg=curve.getTangentAt(t);let nrm=V3(-tg.y,tg.x,0);if(nrm.dot(c0.clone().sub(p))<0)nrm.negate();d.position.copy(p).addScaledVector(nrm,.06);d.rotation.set(0,0,Math.atan2(tg.y,tg.x));d.updateMatrix();inst.setMatrixAt(i,d.matrix)}belt.add(inst);
 parts.push(part('Rozvodový řemen',belt,[0,0,0],[-1.5,2.15,0]));
 const spr=new THREE.Group();[[-1.45,1.35,.8,30],[.75,1.35,.8,30],[-.05,-1.2,.72,26]].forEach(([x,y,r,t])=>{const m=M3(gear(r,t,.3,.18),MT.dark());m.position.set(x,y,-.15);spr.add(m)});parts.push(part(null,spr,[0,0,-1.2]));
 const pulley=(r)=>{const g=new THREE.Group();const o=M3(new THREE.CylinderGeometry(r,r,.34,40),MT.steel());o.rotation.x=Math.PI/2;g.add(o);[.17,-.17].forEach(z=>{const f=M3(new THREE.CylinderGeometry(r*1.06,r*1.06,.03,40),MT.steel());f.rotation.x=Math.PI/2;f.position.z=z;g.add(f)});
  const s=M3(ring(r*.62,r*.35,null,.36,32),MT.rubber());s.position.z=-.18;g.add(s);const h=M3(new THREE.CylinderGeometry(r*.33,r*.33,.38,24),MT.alu());h.rotation.x=Math.PI/2;g.add(h);return g};
 const ten=pulley(.4);ten.position.set(-1.45,-.35,0);const arm=M3(new THREE.ExtrudeGeometry(rrect(.3,.7,.12),{depth:.06,bevelEnabled:false}),MT.steel());arm.position.set(-1.45,-.75,.2);ten.add(arm);arm.position.set(0,-.4,.18);
 parts.push(part('Napínací kladka',ten,[-.6,-.4,1.3],[-1.45,.05,.2]));
 const idl=new THREE.Group();const i1=pulley(.3);i1.position.set(-.15,1.55,0);const i2=pulley(.28);i2.position.set(1.55,-.3,0);idl.add(i1,i2);
 parts.push(part('Vodicí kladky',idl,[0,.3,2.2],[-.15,1.85,.2]));
 const pump=new THREE.Group();
 const prof=[[0,0],[.42,0],[.48,.18],[.4,.5],[.3,.75],[.3,.95],[0,.95]].map(([r,y])=>new THREE.Vector2(r,y));
 const bodyP=M3(new THREE.LatheGeometry(prof,40),MT.alu());bodyP.rotation.x=Math.PI/2;pump.add(bodyP);
 const fs=new THREE.Shape();for(let i=0;i<=96;i++){const a=i/96*Math.PI*2,r=.55+.17*Math.pow(Math.max(0,Math.cos(a*3)),6);const x=Math.cos(a)*r,y=Math.sin(a)*r;i?fs.lineTo(x,y):fs.moveTo(x,y)}
 for(let k=0;k<3;k++){const a=k/3*Math.PI*2;fs.holes.push(circlePath(Math.cos(a)*.64,Math.sin(a)*.64,.06,true))}
 const fl=M3(new THREE.ExtrudeGeometry(fs,{depth:.08,bevelEnabled:false,curveSegments:24}),MT.alu());fl.position.z=-.35;pump.add(fl);
 const sp=M3(gear(.42,22,.24,.1),MT.steel());sp.position.z=-.95;pump.add(sp);
 const imp=new THREE.Group();imp.add(M3(new THREE.CylinderGeometry(.12,.16,.2,20).rotateX(Math.PI/2),MT.steel()));for(let i=0;i<7;i++){const a=i/7*Math.PI*2;const b=M3(new THREE.BoxGeometry(.3,.035,.18),MT.steel());b.position.set(Math.cos(a)*.22,Math.sin(a)*.22,0);b.rotation.z=a+.5;imp.add(b)}imp.position.z=.1;pump.add(imp);
 const con=M3(new THREE.CylinderGeometry(.13,.13,.4,20),MT.alu());con.rotation.z=Math.PI/2;con.position.set(.6,-.25,-.55);pump.add(con);const plug=M3(new THREE.BoxGeometry(.16,.14,.12),MT.plastic());plug.position.set(.85,-.25,-.55);pump.add(plug);
 pump.position.set(1.6,-.3,0);parts.push(part('Vodní pumpa',pump,[1.6,-.2,3.3],[1.6,.25,-.3]));
 const seal=M3(new THREE.TorusGeometry(.5,.03,10,64),MT.rubber());seal.position.set(1.6,-.3,-.25);parts.push(part('Těsnění pumpy',seal,[1.6,-.2,4.3],[1.6,.2,-.25]));
 return parts}

/* --- DPF --- */
function bDPF(){const parts=[];
 const can=new THREE.Group();const prof=[[0,-2],[.24,-2],[.24,-1.6],[.36,-1.5],[.72,-1.1],[.72,1.1],[.36,1.5],[.24,1.6],[.24,2],[0,2]].map(([r,y])=>new THREE.Vector2(r,y));
 const c=M3(new THREE.LatheGeometry(prof,48),MT.ss());c.rotation.z=Math.PI/2;can.add(c);
 [-1,1].forEach(s=>{const f=M3(new THREE.CylinderGeometry(.34,.34,.08,32),MT.steel());f.rotation.z=Math.PI/2;f.position.x=s*1.95;can.add(f);[-1,1].forEach(e=>{const ear=M3(new THREE.CylinderGeometry(.08,.08,.08,16),MT.steel());ear.rotation.z=Math.PI/2;ear.position.set(s*1.95,e*.42,0);can.add(ear)})});
 const sh=M3(new THREE.CylinderGeometry(.84,.84,2.0,48,1,true,0,Math.PI),MT.alu());sh.rotation.z=Math.PI/2;sh.rotation.y=0;can.add(sh);
 for(let i=-4;i<=4;i++){const rr=M3(new THREE.TorusGeometry(.845,.018,6,40,Math.PI),MT.alu());rr.rotation.y=Math.PI/2;rr.position.x=i*.22;can.add(rr)}
 parts.push(part('DPF + oxidační katalyzátor',can,[0,0,0],[0,.9,0]));
 const ps=new THREE.Group();const pb=M3(new THREE.BoxGeometry(.42,.26,.2),MT.plastic());pb.position.set(0,1.45,0);ps.add(pb);
 [[-.9,.72],[.9,.72]].forEach(([x])=>{ps.add(M3(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(x*.15,1.32,0),V3(x*.6,1.2,0),V3(x,.8,0)]),20,.03,6),MT.rubber()))});
 parts.push(part('Snímač tlaku DPF',ps,[0,1.2,0],[0,1.6,0]));
 const ts=new THREE.Group();[-1.5,1.5].forEach(x=>{const h=M3(new THREE.CylinderGeometry(.09,.09,.1,6),MT.steel());h.position.set(x,.55,0);ts.add(h);const r=M3(new THREE.CylinderGeometry(.03,.03,.35,10),MT.steel());r.position.set(x,.75,0);ts.add(r);ts.add(M3(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(x,.92,0),V3(x*1.05,1.2,.1),V3(x*1.2,1.3,.3)]),16,.022,6),MT.rubber()))});
 parts.push(part('Snímače teploty',ts,[0,.9,.6],[1.5,.95,0]));
 const gb=new THREE.Group();[-1,1].forEach(s=>{const g=M3(new THREE.TorusGeometry(.3,.03,8,40),MT.copper());g.rotation.y=Math.PI/2;g.position.x=s*2.25;gb.add(g);[-1,1].forEach(e=>{const b=hexBolt(.35,.05,MT.steel());b.rotation.z=s*Math.PI/2;b.position.set(s*2.5,e*.42,0);gb.add(b)})});
 parts.push(part('Těsnění a šrouby',gb,[0,0,0],[2.25,.35,0]));
 parts[3].ex=[0,-.2,1.2];return parts}

/* --- EGR --- */
function bEGR(){const parts=[];
 const cool=new THREE.Group();cool.add(M3(new THREE.BoxGeometry(2,.55,.65),MT.alu()));const fins=[];for(let i=0;i<22;i++)fins.push(new THREE.BoxGeometry(.025,.72,.82).translate(-.92+i*.088,0,0));cool.add(M3(merge(fins),MT.alu()));
 [-1,1].forEach(s=>{const p=M3(new THREE.CylinderGeometry(.18,.18,.4,24),MT.alu());p.rotation.z=Math.PI/2;p.position.set(s*1.2,.12,0);cool.add(p)});
 parts.push(part('Chladič EGR',cool,[0,0,0],[0,.45,0]));
 const valve=new THREE.Group();valve.add(M3(new THREE.BoxGeometry(.6,.6,.6),MT.alu()));const plate=M3(new THREE.ExtrudeGeometry(rrect(.85,.85,.15),{depth:.06,bevelEnabled:false}),MT.alu());plate.rotation.y=Math.PI/2;plate.position.x=-.33;valve.add(plate);valve.position.set(1.75,.2,0);
 parts.push(part('EGR ventil',valve,[1.2,.1,0],[1.75,.55,0]));
 const mot=new THREE.Group();mot.add(M3(new THREE.CylinderGeometry(.24,.24,.5,32),MT.plastic()));const cn=M3(new THREE.BoxGeometry(.2,.16,.14),MT.plastic());cn.position.set(.22,.12,0);mot.add(cn);mot.position.set(1.75,.75,0);
 parts.push(part('Krokový motorek',mot,[1.2,1.0,0],[1.75,1.0,0]));
 const fl=new THREE.Group();[-1.45,2.15].forEach(x=>{const f=new THREE.Shape(rrect(.7,.5,.12).getPoints());f.holes.push(circlePath(0,0,.14,true));const m=M3(new THREE.ExtrudeGeometry(f,{depth:.06,bevelEnabled:false}),MT.steel());m.rotation.y=Math.PI/2;m.position.set(x,.12,0);fl.add(m)});
 parts.push(part('Příruby',fl,[0,0,1.1],[-1.45,.4,0]));
 const gs=new THREE.Group();[-1.65,2.4].forEach(x=>{const g=M3(new THREE.TorusGeometry(.17,.025,8,32),MT.copper());g.rotation.y=Math.PI/2;g.position.set(x,.12,0);gs.add(g)});
 parts.push(part('Těsnění',gs,[0,0,1.8],[2.4,.3,0]));
 return parts}

/* --- filtry a náplně --- */
function cartridge(h,r,mat){const g=new THREE.Group();const pl=[];for(let i=0;i<44;i++){const a=i/44*Math.PI*2;pl.push(new THREE.BoxGeometry(.012,h,r*.55).rotateY(-a).translate(Math.cos(a)*r*.72,0,Math.sin(a)*r*.72))}g.add(M3(merge(pl),mat));
 [h/2,-h/2-.04].forEach(y=>{const c=M3(ring(r,r*.38,null,.04,48),MT.dark());c.rotation.x=-Math.PI/2;c.position.y=y;g.add(c)});const t=M3(new THREE.CylinderGeometry(r*.38,r*.38,h,24,1,true),MT.steel());g.add(t);return g}
function canister(txt){const g=new THREE.Group();const b=M3(new THREE.ExtrudeGeometry(rrect(.9,1.3,.12),{depth:.42,bevelEnabled:true,bevelSize:.04,bevelThickness:.04,bevelSegments:3}),MT.blue());b.position.z=-.21;g.add(b);
 const[c,ctx]=cvs(256,256);ctx.fillStyle='#e9eef6';ctx.fillRect(0,0,256,256);ctx.fillStyle='#163d8a';ctx.fillRect(0,0,256,60);ctx.fillStyle='#fff';ctx.font='700 40px "Barlow Condensed",Arial';ctx.textAlign='center';ctx.fillText('LONGLIFE',128,44);ctx.fillStyle='#163d8a';ctx.font='700 64px "Barlow Condensed",Arial';ctx.fillText(txt[0],128,140);ctx.font='600 30px "Barlow Condensed",Arial';ctx.fillText(txt[1],128,190);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const l=new THREE.Mesh(new THREE.PlaneGeometry(.72,.72),new THREE.MeshStandardMaterial({map:t,roughness:.6}));l.position.set(0,-.1,.27);g.add(l);
 const cap=M3(new THREE.CylinderGeometry(.13,.13,.16,24),MT.plastic());cap.position.set(-.22,.76,0);g.add(cap);const hd=M3(new THREE.TorusGeometry(.16,.04,8,24,Math.PI),MT.blue());hd.position.set(.18,.66,0);g.add(hd);return g}
function bOil(){const parts=[];const f=cartridge(.95,.42,MT.paper());parts.push(part('Olejový filtr (vložka)',f,[0,0,0],[.42,.3,0]));
 const lid=new THREE.Group();lid.add(M3(new THREE.CylinderGeometry(.5,.5,.35,6),MT.plastic()));const lc=M3(new THREE.CylinderGeometry(.46,.46,.5,40),MT.plastic());lc.position.y=-.3;lid.add(lc);lid.position.y=1.0;parts.push(part('Víko filtru',lid,[0,.8,0],[0,1.2,0]));
 const o=M3(new THREE.TorusGeometry(.47,.03,10,48),MT.rubber());o.rotation.x=Math.PI/2;o.position.y=.55;parts.push(part('O-kroužek',o,[0,1.1,.6],[.47,.55,0]));
 const dp=new THREE.Group();const b=hexBolt(.25,.07,MT.steel());dp.add(b);const w=M3(new THREE.TorusGeometry(.09,.025,8,24),MT.copper());w.rotation.x=Math.PI/2;w.position.y=-.1;dp.add(w);dp.position.set(1.3,-.2,0);parts.push(part('Výpustný šroub',dp,[.5,0,.4],[1.3,0,0]));
 const can=canister(['5W-30','VW 507.00']);can.position.set(-1.5,0,0);parts.push(part('Motorový olej',can,[-.8,0,0],[-1.5,.85,0]));
 return parts}
function bPanel(cabin){const parts=[];const pl=new THREE.Group();const geos=[];const N=26;for(let i=0;i<N;i++){const x=-1.1+i*(2.2/N);geos.push(new THREE.BoxGeometry(.012,.32,1.3).rotateZ(i%2?.17:-.17).translate(x,0,0))}pl.add(M3(merge(geos),cabin?MT.carbon():MT.paper()));
 parts.push(part('Filtrační vložka',pl,[0,0,0],[0,.2,0]));
 const fr=new THREE.Shape(rrect(2.4,1.5,.08).getPoints());fr.holes.push(new THREE.Path(rrect(2.2,1.32,.04).getPoints().reverse()));const frm=M3(new THREE.ExtrudeGeometry(fr,{depth:.36,bevelEnabled:false}),MT.rubber());frm.rotation.x=-Math.PI/2;frm.position.y=-.18;frm.rotation.z=0;
 const fg=new THREE.Group();fg.add(frm);parts.push(part('Těsnicí rám',fg,[0,-.7,0],[1.2,-.1,0]));
 const lid=M3(new THREE.ExtrudeGeometry(rrect(2.6,1.7,.15),{depth:.12,bevelEnabled:true,bevelSize:.05,bevelThickness:.05,bevelSegments:2}),MT.plastic());lid.rotation.x=-Math.PI/2;lid.position.y=.35;
 const lg=new THREE.Group();lg.add(lid);parts.push(part('Kryt / pouzdro',lg,[0,.9,0],[0,.55,0]));return parts}
function bFuel(){const parts=[];const f=cartridge(1.3,.42,MT.paper());parts.push(part('Palivový filtr',f,[0,0,0],[.42,.4,0]));
 const lid=new THREE.Group();const l=M3(new THREE.CylinderGeometry(.55,.55,.3,40),MT.plastic());lid.add(l);[[-.3,.25],[.3,.25]].forEach(([x])=>{const p=M3(new THREE.CylinderGeometry(.07,.07,.4,16),MT.plastic());p.position.set(x,.3,0);lid.add(p)});lid.position.y=.95;parts.push(part('Víko a přípojky',lid,[0,.9,0],[.3,1.45,0]));
 const o=M3(new THREE.TorusGeometry(.5,.03,10,48),MT.rubber());o.rotation.x=Math.PI/2;o.position.y=.75;parts.push(part('O-kroužek',o,[0,1.4,.5],[.5,.75,0]));return parts}
function bFluid(){const parts=[];const prof=[[0,0],[.42,0],[.45,.05],[.45,1.0],[.3,1.25],[.16,1.32],[.16,1.45],[0,1.45]].map(([r,y])=>new THREE.Vector2(r,y));
 const b=M3(new THREE.LatheGeometry(prof,40),new THREE.MeshPhysicalMaterial({color:0xf2efe6,roughness:.4,transparent:true,opacity:.92}));const g=new THREE.Group();g.add(b);
 const liq=M3(new THREE.CylinderGeometry(.41,.41,.75,40),new THREE.MeshStandardMaterial({color:0xd9a441,roughness:.2,transparent:true,opacity:.6}));liq.position.y=.4;g.add(liq);
 parts.push(part('Brzdová kapalina DOT 4',g,[0,0,0],[.45,.7,0]));const cap=M3(new THREE.CylinderGeometry(.2,.2,.22,24),MT.plastic());cap.position.y=1.55;const cg=new THREE.Group();cg.add(cap);parts.push(part('Uzávěr',cg,[0,.5,0],[0,1.7,0]));return parts}

/* --- ostatní --- */
function bSensor(){const parts=[];const g=new THREE.Group();g.add(M3(new THREE.CylinderGeometry(.22,.22,.18,6),MT.steel()));const th=M3(new THREE.CylinderGeometry(.14,.14,.3,20),MT.steel());th.position.y=-.24;g.add(th);
 const cap=M3(new THREE.CylinderGeometry(.1,.1,.3,16),MT.ss());cap.position.y=-.52;g.add(cap);parts.push(part('Lambda sonda',g,[0,0,0],[.22,0,0]));
 const cab=new THREE.Group();cab.add(M3(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(0,.1,0),V3(0,.8,0),V3(.6,1.3,0),V3(1.3,1.2,0)]),40,.035,8),MT.rubber()));const con=M3(new THREE.BoxGeometry(.3,.2,.2),MT.plastic());con.position.set(1.45,1.2,0);cab.add(con);
 parts.push(part('Kabel a konektor',cab,[.4,.3,0],[1.45,1.35,0]));const w=M3(new THREE.TorusGeometry(.17,.03,8,24),MT.copper());w.rotation.x=Math.PI/2;w.position.y=-.12;parts.push(part('Těsnicí kroužek',w,[0,-.9,.3],[.17,-.12,0]));return parts}
class Helix extends THREE.Curve{constructor(r,h,t){super();this.r=r;this.h=h;this.t=t}getPoint(u,o=new THREE.Vector3()){const a=u*Math.PI*2*this.t;return o.set(Math.cos(a)*this.r,u*this.h-this.h/2,Math.sin(a)*this.r)}}
function bStrut(){const parts=[];const d=new THREE.Group();d.add(M3(new THREE.CylinderGeometry(.22,.22,1.8,32),MT.dark()));const rod=M3(new THREE.CylinderGeometry(.06,.06,1.0,16),MT.ss());rod.position.y=1.3;d.add(rod);d.position.y=-.4;parts.push(part('Tlumič',d,[0,0,0],[.22,-.6,0]));
 const sp=M3(new THREE.TubeGeometry(new Helix(.45,1.8,6),300,.055,10),MT.red());sp.position.y=.4;parts.push(part('Pružina',sp,[1.3,0,0],[.45,.6,0]));
 const tm=new THREE.Group();tm.add(M3(new THREE.CylinderGeometry(.55,.55,.12,40),MT.steel()));const rb=M3(new THREE.CylinderGeometry(.35,.4,.25,32),MT.rubber());rb.position.y=.17;tm.add(rb);tm.position.y=1.45;parts.push(part('Horní uložení + ložisko',tm,[0,.8,0],[.55,1.5,0]));
 const bs=M3(new THREE.CylinderGeometry(.12,.16,.35,20),MT.rubber());bs.position.y=.9;parts.push(part('Doraz a prachovka',bs,[-.9,.3,0],[.16,.9,0]));return parts}
function bArm(){const parts=[];const s=new THREE.Shape();s.moveTo(-1.4,-.15);s.quadraticCurveTo(0,-.35,1.2,-.1);s.lineTo(1.3,.12);s.quadraticCurveTo(.2,.2,-.2,1.1);s.lineTo(-.45,1.05);s.quadraticCurveTo(-.6,.3,-1.4,.15);s.closePath();
 const a=M3(new THREE.ExtrudeGeometry(s,{depth:.14,bevelEnabled:true,bevelSize:.03,bevelThickness:.03}),MT.dark());const ag=new THREE.Group();ag.add(a);parts.push(part('Rameno',ag,[0,0,0],[0,.3,.1]));
 const bj=new THREE.Group();bj.add(M3(new THREE.SphereGeometry(.16,24,16),MT.steel()));const st=M3(new THREE.CylinderGeometry(.05,.07,.4,12),MT.steel());st.position.y=.25;bj.add(st);bj.position.set(1.35,.0,.07);parts.push(part('Kulový čep',bj,[.6,.3,0],[1.35,.35,.07]));
 const bu=new THREE.Group();[[-1.45,0],[-.35,1.1]].forEach(([x,y])=>{const b=M3(new THREE.CylinderGeometry(.18,.18,.3,24),MT.rubber());b.rotation.x=Math.PI/2;b.position.set(x,y,.07);bu.add(b)});parts.push(part('Silentbloky',bu,[-.5,0,.6],[-1.45,.2,.07]));return parts}
function bClutch(){const parts=[];const fw=new THREE.Group();fw.add(M3(new THREE.CylinderGeometry(1.4,1.4,.3,64).rotateX(Math.PI/2),MT.iron()));const rg=M3(gear(1.5,90,.12,1.2),MT.steel());rg.position.z=-.15;fw.add(rg);parts.push(part('Dvouhmotný setrvačník',fw,[0,0,0],[0,1.45,0]));
 const cd=new THREE.Group();const fr=M3(ring(1.15,.7,null,.06,64),MT.pad());cd.add(fr);const hub=M3(new THREE.CylinderGeometry(.35,.35,.2,32).rotateX(Math.PI/2),MT.steel());cd.add(hub);for(let i=0;i<6;i++){const a=i/6*Math.PI*2;const s=M3(new THREE.CylinderGeometry(.06,.06,.25,12),MT.steel());s.position.set(Math.cos(a)*.5,Math.sin(a)*.5,0);cd.add(s)}cd.position.z=.4;
 parts.push(part('Spojková lamela',cd,[0,0,1.0],[0,1.15,.4]));
 const pp=new THREE.Group();pp.add(M3(ring(1.3,.9,null,.12,64),MT.steel()));const fg=[];for(let i=0;i<18;i++){const a=i/18*Math.PI*2;fg.push(new THREE.BoxGeometry(.5,.12,.03).translate(.62,0,0).rotateZ(a))}const fm=M3(merge(fg),MT.steel());fm.position.z=.1;pp.add(fm);pp.position.z=.8;
 parts.push(part('Přítlačný talíř',pp,[0,0,2.0],[0,1.3,.8]));const rb=M3(new THREE.CylinderGeometry(.3,.3,.3,32).rotateX(Math.PI/2),MT.dark());rb.position.z=1.2;parts.push(part('Vypínací ložisko',rb,[0,0,3.0],[0,.3,1.2]));return parts}
function bExhaust(){const parts=[];const pipe=M3(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([V3(-2,0,0),V3(-.5,0,.2),V3(.6,0,-.2),V3(1.6,0,0)]),60,.16,20),MT.ss());parts.push(part('Výfukové potrubí',pipe,[0,0,0],[-.5,.16,.2]));
 const tips=new THREE.Group();[-.2,.2].forEach(z=>{const t=M3(new THREE.CylinderGeometry(.22,.2,.6,32,1,true),MT.dark());t.rotation.z=Math.PI/2;t.position.set(2.0,0,z*2);tips.add(t)});parts.push(part('Koncovky',tips,[.8,0,0],[2.1,.22,0]));
 const h=new THREE.Group();[-1.2,.9].forEach(x=>{const r=M3(new THREE.TorusGeometry(.12,.05,8,20),MT.rubber());r.position.set(x,.35,0);h.add(r)});parts.push(part('Gumové závěsy',h,[0,.6,0],[.9,.5,0]));return parts}
function bBattery(){const parts=[];const b=new THREE.Group();b.add(M3(new THREE.BoxGeometry(2,1.3,1.1),MT.plastic()));const top=M3(new THREE.BoxGeometry(2.02,.12,1.12),MT.dark());top.position.y=.68;b.add(top);const band=M3(new THREE.BoxGeometry(2.03,.3,1.13),MT.blue());band.position.y=.35;b.add(band);
 parts.push(part('Akumulátor',b,[0,0,0],[1,.35,0]));const t=new THREE.Group();[-.7,.7].forEach(x=>{const p=M3(new THREE.CylinderGeometry(.09,.1,.18,16),new THREE.MeshStandardMaterial({color:0x8a8d91,metalness:.6,roughness:.5}));p.position.set(x,.83,.3);t.add(p)});parts.push(part('Póly',t,[0,.5,0],[.7,.95,.3]));return parts}
function bLight(){const parts=[];const s=new THREE.Shape();s.moveTo(-1.4,-.3);s.lineTo(1.3,-.45);s.lineTo(1.4,.25);s.lineTo(-.8,.45);s.closePath();const h=M3(new THREE.ExtrudeGeometry(s,{depth:.5,bevelEnabled:false}),MT.plastic());h.position.z=-.5;const hg=new THREE.Group();hg.add(h);
 parts.push(part('Pouzdro světlometu',hg,[0,0,-.6],[0,.4,-.2]));const led=M3(new THREE.BoxGeometry(2.2,.05,.05),MT.led());led.position.set(0,-.25,.02);led.rotation.z=-.05;const lg=new THREE.Group();lg.add(led);parts.push(part('LED pásek',lg,[0,0,.3],[1,-.3,0]));
 const lens=M3(new THREE.ExtrudeGeometry(s,{depth:.04,bevelEnabled:false}),MT.lens());lens.position.z=.05;const le=new THREE.Group();le.add(lens);parts.push(part('Kryt (sklo)',le,[0,0,.9],[-.5,.3,.05]));return parts}
function bWiper(){const parts=[];const bl=M3(new THREE.BoxGeometry(2.6,.08,.12),MT.rubber());const g=new THREE.Group();g.add(bl);parts.push(part('Stírací lišta',g,[0,0,0],[1,.06,0]));const arm=M3(new THREE.BoxGeometry(2.2,.06,.08),MT.dark());arm.position.set(-.3,.35,0);arm.rotation.z=.12;const ag=new THREE.Group();ag.add(arm);parts.push(part('Rameno',ag,[0,.4,0],[-1.2,.25,0]));return parts}
function bPlate(txt,sub){const parts=[];const[c,x]=cvs(512,160);x.fillStyle='#f4f4f0';x.fillRect(0,0,512,160);x.fillStyle='#1d4fb8';x.fillRect(0,0,40,160);x.fillStyle='#111';x.font='700 54px ui-monospace,Menlo,monospace';x.textAlign='center';x.fillText(txt,276,92,450);x.font='600 26px "Barlow Condensed",Arial';x.fillStyle='#555';x.fillText(sub,276,136);
 const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;const p=M3(new THREE.BoxGeometry(3.2,1,.06),[MT.steel(),MT.steel(),MT.steel(),MT.steel(),new THREE.MeshStandardMaterial({map:t,roughness:.5}),MT.steel()]);const g=new THREE.Group();g.add(p);parts.push(part(sub,g,[0,0,0],[1.5,.5,0]));return parts}
function bEngine(){const parts=[];const b=new THREE.Group();b.add(M3(new THREE.BoxGeometry(2.4,1.4,1.2),MT.alu()));parts.push(part('Blok motoru',b,[0,0,0],[1.2,0,0]));
 const cv=M3(new THREE.ExtrudeGeometry(rrect(2.3,1.0,.2),{depth:.3,bevelEnabled:true,bevelSize:.06,bevelThickness:.06}),MT.plastic());cv.rotation.x=-Math.PI/2;cv.position.y=.75;const cg=new THREE.Group();cg.add(cv);parts.push(part('Kryt motoru '+(car.motor||''),cg,[0,.7,0],[0,1.15,0]));return parts}
/* --- nové díly: karoserie, sklo, světla, chlazení, elektro --- */
const G=(...m)=>{const g=new THREE.Group();m.forEach(x=>g.add(x));return g};
const at=(m,x,y,z,rx,ry,rz)=>{m.position.set(x||0,y||0,z||0);m.rotation.set(rx||0,ry||0,rz||0);return m};
const MX={
 paint:()=>new THREE.MeshPhysicalMaterial({color:0x0c0d10,metalness:.6,roughness:.28,clearcoat:1,clearcoatRoughness:.05}),
 glass:()=>new THREE.MeshPhysicalMaterial({color:0x8fa6b8,metalness:0,roughness:.04,transparent:true,opacity:.42,side:THREE.DoubleSide}),
 tint:()=>new THREE.MeshPhysicalMaterial({color:0x1d2228,metalness:.1,roughness:.08,transparent:true,opacity:.75,side:THREE.DoubleSide}),
 redlens:()=>new THREE.MeshPhysicalMaterial({color:0xb0101a,metalness:0,roughness:.1,transparent:true,opacity:.82,emissive:0x400004}),
 redled:()=>new THREE.MeshStandardMaterial({color:0xff2a2a,emissive:0xff1a1a,emissiveIntensity:1.6}),
 orange:()=>new THREE.MeshStandardMaterial({color:0xff8a00,emissive:0xff6a00,emissiveIntensity:1.2}),
 fin:()=>new THREE.MeshStandardMaterial({color:0xb8bcc2,metalness:.85,roughness:.4,side:THREE.DoubleSide}),
 matte:()=>new THREE.MeshStandardMaterial({color:0x202226,metalness:0,roughness:.85}),
 tex:()=>new THREE.MeshStandardMaterial({color:0x2a2c30,metalness:0,roughness:.95}),
 brass:()=>new THREE.MeshStandardMaterial({color:0xc9a14a,metalness:.9,roughness:.3})
};
function shapeXY(pts){const s=new THREE.Shape();pts.forEach(([x,y],i)=>i?s.lineTo(x,y):s.moveTo(x,y));s.closePath();return s}
function ex(pts,d,bev=.04){return new THREE.ExtrudeGeometry(shapeXY(pts),{depth:d,bevelEnabled:true,bevelThickness:bev,bevelSize:bev,bevelSegments:3,curveSegments:16})}
function bentPanel(w,h,curve,mat,seg=24){const g=new THREE.PlaneGeometry(w,h,seg,6);const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,-curve*(x/(w/2))**2)}g.computeVertexNormals();return M3(g,mat)}
function finCore(w,h,d,frame){const g=new THREE.Group();g.add(M3(new THREE.BoxGeometry(w,h,d),MX.fin()));for(let i=0;i<Math.floor(h/.07);i++){const l=M3(new THREE.BoxGeometry(w*1.001,.012,d*1.02),MT.iron());l.position.y=-h/2+.035+i*.07;g.add(l)}
 const fm=frame||MT.plastic();const t=M3(new THREE.BoxGeometry(w+.1,.1,d+.06),fm);t.position.y=h/2+.05;const b=t.clone();b.position.y=-h/2-.05;g.add(t,b);return g}

function bRadiator(){const parts=[];const core=finCore(2.6,1.5,.16);parts.push(part('Jádro chladiče',core,[0,0,0],[0,.2,.1]));
 const tl=M3(new THREE.BoxGeometry(.18,1.7,.3),MT.plastic());const tr=tl.clone();const L=G(tl);L.position.x=-1.39;const R=G(tr);R.position.x=1.39;
 const n1=M3(new THREE.CylinderGeometry(.08,.08,.35,24),MT.plastic());at(n1,0,.5,.2,Math.PI/2);L.add(n1);const n2=n1.clone();n2.position.y=-.5;R.add(n2);
 parts.push(part('Boční nádrž L',L,[-.6,0,0],[-1.39,.6,.15]));parts.push(part('Boční nádrž P',R,[.6,0,0],[1.39,-.6,.15]));
 const hose=M3(new THREE.TorusGeometry(.35,.07,12,32,Math.PI),MT.rubber());at(hose,-1.9,.5,.3,0,Math.PI/2);parts.push(part('Hadice chladiče',G(hose),[-.5,.3,.3],[-1.9,.85,.3]));
 const cl=M3(new THREE.TorusGeometry(.09,.02,8,24),MT.steel());at(cl,-1.6,.5,.2,0,Math.PI/2);parts.push(part('Spona',G(cl),[-.4,.6,.4],[-1.6,.6,.2]));return parts}
function bFan(){const parts=[];const sh=new THREE.Group();const fr=M3(new THREE.BoxGeometry(2.4,1.6,.12),MT.plastic());sh.add(fr);const hole=M3(new THREE.TorusGeometry(.7,.06,10,48),MT.dark());hole.position.z=.08;sh.add(hole);parts.push(part('Kryt ventilátoru',sh,[0,0,-.4],[1,.7,0]));
 const rot=new THREE.Group();for(let i=0;i<7;i++){const b=M3(new THREE.BoxGeometry(.6,.2,.03),MT.plastic());b.position.set(Math.cos(i/7*6.283)*.38,Math.sin(i/7*6.283)*.38,0);b.rotation.set(.4,0,i/7*6.283);rot.add(b)}
 rot.add(M3(zAxis(new THREE.CylinderGeometry(.16,.16,.14,24)),MT.dark()));parts.push(part('Oběžné kolo',rot,[0,0,.5],[0,.55,.1]));
 const mot=M3(zAxis(new THREE.CylinderGeometry(.24,.24,.35,32)),MT.iron());mot.position.z=-.25;parts.push(part('Elektromotor',G(mot),[0,0,-1],[0,0,-.4]));return parts}
function bThermostat(){const parts=[];const hs=M3(new THREE.CylinderGeometry(.5,.55,.5,32),MT.plastic());const n=M3(new THREE.CylinderGeometry(.18,.18,.8,24),MT.plastic());at(n,.55,0,0,0,0,Math.PI/2);parts.push(part('Těleso termostatu',G(hs,n),[0,.6,0],[0,.3,0]));
 const v=new THREE.Group();v.add(M3(new THREE.CylinderGeometry(.35,.35,.05,32),MX.brass()));const sp=M3(new THREE.TorusGeometry(.18,.02,6,20),MT.steel());for(let i=0;i<5;i++){const s=sp.clone();s.rotation.x=Math.PI/2;s.position.y=-.1-i*.07;v.add(s)}v.position.y=-.2;parts.push(part('Termostatová vložka',v,[0,-.5,0],[0,-.3,0]));
 const o=M3(new THREE.TorusGeometry(.42,.035,8,40),MT.rubber());o.rotation.x=Math.PI/2;o.position.y=-.27;parts.push(part('Těsnění',G(o),[0,-1,0],[.42,-.27,0]));return parts}
function bCompressor(){const parts=[];const body=M3(zAxis(new THREE.CylinderGeometry(.55,.55,1.5,40)),MT.alu());parts.push(part('Těleso kompresoru',G(body),[0,0,0],[0,.55,0]));
 const pul=M3(zAxis(new THREE.CylinderGeometry(.6,.6,.25,40)),MT.dark());pul.position.z=.9;parts.push(part('Řemenice s el.mag. spojkou',G(pul),[0,0,.8],[0,.6,.9]));
 const port=M3(new THREE.CylinderGeometry(.1,.1,.3,16),MT.steel());port.position.set(-.3,.65,-.3);const port2=port.clone();port2.position.x=.3;parts.push(part('Přípojky chladiva',G(port,port2),[0,.5,0],[0,.8,-.3]));return parts}
function bAlternator(){const parts=[];const body=M3(zAxis(new THREE.CylinderGeometry(.6,.6,1.1,40)),MT.alu());const g=G(body);for(let i=0;i<12;i++){const s=M3(new THREE.BoxGeometry(.04,.5,.06),MT.dark());s.position.set(Math.cos(i/12*6.283)*.62,Math.sin(i/12*6.283)*.62,0);s.rotation.z=i/12*6.283;g.add(s)}parts.push(part('Stator / tělo',g,[0,0,0],[0,.62,0]));
 const pul=M3(zAxis(new THREE.CylinderGeometry(.22,.22,.3,32)),MT.steel());pul.position.z=.75;parts.push(part('Volnoběžka',G(pul),[0,0,.8],[0,.22,.75]));
 const reg=M3(new THREE.BoxGeometry(.5,.35,.2),MT.plastic());reg.position.z=-.65;parts.push(part('Regulátor napětí',G(reg),[0,0,-.8],[0,.2,-.65]));
 const b=M3(new THREE.CylinderGeometry(.06,.06,.3,12),MT.copper());b.position.set(.3,.4,-.6);parts.push(part('Svorka B+',G(b),[.4,.4,-.6],[.3,.6,-.6]));return parts}
function bStarter(){const parts=[];const m=M3(zAxis(new THREE.CylinderGeometry(.42,.42,1.3,36)),MT.dark());parts.push(part('Motor startéru',G(m),[0,0,-.4],[0,.42,0]));
 const sol=M3(zAxis(new THREE.CylinderGeometry(.22,.22,.9,24)),MT.steel());sol.position.set(0,.6,.2);parts.push(part('Solenoid',G(sol),[0,.6,0],[0,.82,.2]));
 const pin=M3(zAxis(gear(.18,10,.2,0)),MT.steel());pin.position.z=1;const fl=M3(zAxis(new THREE.CylinderGeometry(.55,.55,.12,6)),MT.alu());fl.position.z=.72;parts.push(part('Pastorek',G(pin),[0,0,.6],[0,.18,1]));parts.push(part('Příruba',G(fl),[0,0,.25],[.5,0,.72]));return parts}
function bGlow(){const parts=[];for(let i=0;i<4;i++){const g=new THREE.Group();g.add(M3(new THREE.CylinderGeometry(.07,.07,1,16),MT.steel()));const h=M3(new THREE.CylinderGeometry(.13,.13,.15,6),MT.iron());h.position.y=.4;g.add(h);const t=M3(new THREE.CylinderGeometry(.04,.025,.3,12),MT.dark());t.position.y=-.62;g.add(t);g.position.x=(i-1.5)*.5;parts.push(part('Žhavicí svíčka '+(i+1),g,[0,i%2?.3:-.3,0],[(i-1.5)*.5,.5,0]))}return parts}
function bPDC(){const parts=[];const head=M3(zAxis(new THREE.CylinderGeometry(.3,.3,.12,32)),MX.paint());head.position.z=.3;parts.push(part('Čelo senzoru (lakované)',G(head),[0,0,.6],[0,.3,.3]));
 const body=M3(zAxis(new THREE.CylinderGeometry(.24,.24,.6,24)),MT.plastic());parts.push(part('Tělo senzoru',G(body),[0,0,0],[0,.24,0]));
 const con=M3(new THREE.BoxGeometry(.3,.25,.4),MT.dark());con.position.set(0,-.1,-.45);parts.push(part('Konektor',G(con),[0,0,-.6],[0,0,-.5]));
 const hold=M3(new THREE.TorusGeometry(.36,.05,8,32),MT.plastic());hold.position.z=.2;parts.push(part('Držák v nárazníku',G(hold),[0,0,.3],[.36,0,.2]));return parts}
function headlamp(mirror){const parts=[];const pts=[[-1.5,-.35],[1.3,-.5],[1.5,.0],[1.35,.3],[-.9,.5],[-1.5,.2]];
 const hous=M3(ex(pts,.5),MT.plastic());hous.position.z=-.55;parts.push(part('Těleso světlometu',G(hous),[0,0,-.6],[-1,.3,-.3]));
 const lens=M3(ex(pts,.04,.02),MT.lens());lens.position.z=.05;parts.push(part('Kryt (plexi)',G(lens),[0,0,.8],[.6,.2,.08]));
 const inner=new THREE.Group();const blk=M3(ex(pts.map(([x,y])=>[x*.92,y*.85]),.05,.01),MT.dark());blk.position.z=-.08;inner.add(blk);
 for(let i=0;i<3;i++){const p=M3(new THREE.BoxGeometry(.32,.22,.1),MT.alu());p.position.set(-.7+i*.42,0,0);inner.add(p);const l=M3(new THREE.BoxGeometry(.2,.1,.02),MT.led());l.position.set(-.7+i*.42,0,.06);inner.add(l)}
 const drl=M3(new THREE.BoxGeometry(2.2,.04,.03),MT.led());drl.position.set(-.1,-.28,.02);drl.rotation.z=-.06;inner.add(drl);const blink=M3(new THREE.BoxGeometry(.4,.05,.03),MX.orange());blink.position.set(1.05,.18,.02);inner.add(blink);
 parts.push(part('LED modul + denní svícení',inner,[0,0,.3],[-.3,0,.05]));
 const ecu=M3(new THREE.BoxGeometry(.6,.4,.12),MT.dark());ecu.position.set(0,-.1,-.7);parts.push(part('Řídicí jednotka LED',G(ecu),[0,-.4,-1.1],[0,-.1,-.75]));
 const hs=new THREE.Group();for(let i=0;i<8;i++){const f=M3(new THREE.BoxGeometry(.03,.4,.3),MT.alu());f.position.x=-.6+i*.08;hs.add(f)}hs.position.set(-.5,.1,-.75);parts.push(part('Chladič LED',hs,[-.4,.4,-1],[-.5,.3,-.8]));
 if(mirror)parts.forEach(p=>p.g.scale.x=-1);return parts}
function bLightNew(){return headlamp(false)}
function bFog(){const parts=[];const h=M3(new THREE.BoxGeometry(1.4,.4,.4),MT.plastic());h.position.z=-.25;parts.push(part('Těleso',G(h),[0,0,-.5],[-.5,.2,-.2]));
 const l=M3(new THREE.BoxGeometry(1.2,.22,.04),MT.led());parts.push(part('LED pás',G(l),[0,0,.1],[0,.1,0]));const c=M3(new THREE.BoxGeometry(1.35,.35,.03),MT.lens());c.position.z=.05;parts.push(part('Krytka',G(c),[0,0,.5],[.5,.18,.05]));return parts}
function bTail(){const parts=[];const pts=[[-1.2,-.35],[1.1,-.3],[1.2,.35],[-.9,.4]];const h=M3(ex(pts,.35),MT.plastic());h.position.z=-.4;parts.push(part('Těleso světla',G(h),[0,0,-.5],[-.8,.3,-.2]));
 const lens=M3(ex(pts,.03,.02),MX.redlens());lens.position.z=.02;parts.push(part('Červené sklo',G(lens),[0,0,.7],[.7,.3,.05]));
 const led=new THREE.Group();const c1=M3(new THREE.TorusGeometry(.18,.025,8,4,Math.PI*1.4),MX.redled());c1.position.set(-.5,0,0);c1.rotation.z=.7;led.add(c1);const c2=c1.clone();c2.position.x=.1;led.add(c2);const bar=M3(new THREE.BoxGeometry(1.6,.03,.02),MX.redled());bar.position.y=-.2;led.add(bar);
 parts.push(part('LED obrys „C“',led,[0,0,.3],[-.5,.18,0]));const con=M3(new THREE.BoxGeometry(.3,.2,.2),MT.dark());con.position.set(.6,0,-.65);parts.push(part('Konektor + matice',G(con),[.3,0,-.8],[.6,0,-.7]));return parts}
function bBumper(rear){const parts=[];const cov=bentPanel(4,1,.6,MX.paint(),32);parts.push(part(rear?'Kryt nárazníku':'Kryt nárazníku RS',G(cov),[0,0,.3],[1.2,.35,-.3]));
 const low=new THREE.Group();const lip=bentPanel(3.6,.22,.55,MX.matte(),32);lip.position.set(0,-.55,.05);low.add(lip);
 if(rear){for(let i=0;i<5;i++){const f=M3(new THREE.BoxGeometry(.04,.22,.3),MX.matte());f.position.set(-.6+i*.3,-.55,.1);low.add(f)}const t1=M3(new THREE.BoxGeometry(.55,.16,.1),MT.ss());t1.position.set(-1.25,-.5,-.08);const t2=t1.clone();t2.position.x=1.25;low.add(t1,t2)}
 parts.push(part(rear?'Difuzor + koncovky':'Spoiler nárazníku',low,[0,-.4,.4],[0,-.6,.05]));
 const gr=new THREE.Group();if(!rear){const m=M3(new THREE.BoxGeometry(2.2,.28,.05),MX.tex());m.position.set(0,-.2,.0);gr.add(m);for(let i=0;i<2;i++){const s=M3(new THREE.BoxGeometry(.5,.18,.05),MX.tex());s.position.set(i?1.55:-1.55,-.25,-.25);s.rotation.y=i?-.5:.5;gr.add(s)}}
 else{const r=M3(new THREE.BoxGeometry(.18,.05,.04),MX.redlens());r.position.set(-1.7,-.25,-.4);const r2=r.clone();r2.position.x=1.7;gr.add(r,r2)}
 parts.push(part(rear?'Odrazky':'Mřížky nárazníku',gr,[0,0,.6],[0,-.2,.05]));
 const beam=M3(new THREE.BoxGeometry(3.4,.25,.25),MT.alu());beam.position.z=-.6;parts.push(part('Výztuha nárazníku',G(beam),[0,0,-.7],[1.4,.15,-.6]));
 const pd=new THREE.Group();for(let i=0;i<4;i++){const c=M3(zAxis(new THREE.CylinderGeometry(.06,.06,.08,16)),MX.paint());c.position.set(-1.1+i*.73,-.25,-.35+Math.abs(i-1.5)*-.05);pd.add(c)}parts.push(part('Parkovací senzory',pd,[0,.1,.6],[-.37,-.25,-.3]));return parts}
function bGrille(){const parts=[];const fr=new THREE.Group();const o=M3(ex([[-1.3,-.45],[1.3,-.45],[1.45,.4],[-1.45,.4]],.08),MX.paint());fr.add(o);parts.push(part('Rám masky',fr,[0,0,-.3],[1.2,.35,.1]));
 const hon=new THREE.Group();for(let r=0;r<5;r++)for(let c=0;c<14;c++){const h=M3(new THREE.CylinderGeometry(.08,.08,.06,6),MX.matte());h.rotation.x=Math.PI/2;h.position.set(-1.2+c*.185+(r%2)*.09,-.33+r*.16,.12);hon.add(h)}parts.push(part('Voštinová mřížka',hon,[0,0,.4],[0,0,.15]));
 const logo=M3(new THREE.BoxGeometry(.5,.12,.04),MT.steel());logo.position.set(0,.5,.12);parts.push(part('Znak Škoda / vRS',G(logo),[0,.5,.4],[0,.5,.15]));return parts}
function bFender(){const parts=[];const s=new THREE.Shape();s.moveTo(-1.6,-.6);s.lineTo(-1.1,-.6);s.absarc(0,-.6,1.05,Math.PI,0,true);s.lineTo(1.4,-.6);s.lineTo(1.6,.5);s.lineTo(-1.5,.6);s.closePath();
 parts.push(part('Blatník',G(M3(new THREE.ExtrudeGeometry(s,{depth:.06,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:3,curveSegments:32}),MX.paint())),[0,0,0],[1,.2,.05]));
 const arch=M3(new THREE.TorusGeometry(1.0,.07,8,40,Math.PI),MX.matte());arch.position.set(0,-.6,-.1);parts.push(part('Podběh (plast)',G(arch),[0,0,-.6],[0,.4,-.1]));
 const ind=M3(new THREE.BoxGeometry(.25,.07,.04),MX.orange());ind.position.set(-1.1,.1,.1);parts.push(part('Boční blinkr',G(ind),[0,0,.4],[-1.1,.1,.1]));return parts}
function bHood(){const parts=[];const h=bentPanel(3,2.4,.25,MX.paint(),24);h.rotation.x=-Math.PI/2+.12;parts.push(part('Kapota',G(h),[0,.4,0],[.8,.2,.3]));
 const ins=M3(new THREE.BoxGeometry(2.6,.04,2),MX.tex());ins.position.y=-.2;parts.push(part('Izolace kapoty',G(ins),[0,-.4,0],[.8,-.2,.3]));
 const lt=M3(new THREE.CylinderGeometry(.04,.04,.4,12),MT.steel());lt.position.set(0,-.25,-1);parts.push(part('Zámek kapoty',G(lt),[0,-.6,-.6],[0,-.3,-1]));return parts}
function bDoor(){const parts=[];const s=shapeXY([[-1.5,-.9],[1.4,-.9],[1.5,.25],[1.2,1.25],[-.9,1.3],[-1.5,.3]]);
 const sk=M3(new THREE.ExtrudeGeometry(s,{depth:.08,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:3}),MX.paint());parts.push(part('Plech dveří',G(sk),[0,0,0],[.8,-.3,.1]));
 const gl=M3(new THREE.ExtrudeGeometry(shapeXY([[-1.3,.35],[1.35,.3],[1.1,1.15],[-.8,1.2]]),{depth:.01,bevelEnabled:false}),MX.tint());gl.position.z=.12;parts.push(part('Okno dveří',G(gl),[0,.4,.3],[.2,.8,.12]));
 const tr=M3(new THREE.BoxGeometry(2.7,1,.1),MX.tex());tr.position.set(0,-.35,-.25);parts.push(part('Čalounění',G(tr),[0,0,-.8],[-.6,-.3,-.3]));
 const hd=M3(new THREE.BoxGeometry(.45,.08,.08),MT.steel());hd.position.set(.9,.15,.15);parts.push(part('Klika',G(hd),[.3,0,.4],[.9,.15,.15]));return parts}
function bTailgate(){const parts=[];const sk=M3(new THREE.ExtrudeGeometry(shapeXY([[-1.6,-1],[1.6,-1],[1.5,.4],[1.2,1.2],[-1.2,1.2],[-1.5,.4]]),{depth:.08,bevelEnabled:true,bevelThickness:.03,bevelSize:.03,bevelSegments:3}),MX.paint());parts.push(part('Plech 5. dveří',G(sk),[0,0,0],[1.2,-.5,.1]));
 const gl=M3(new THREE.ExtrudeGeometry(shapeXY([[-1.35,.35],[1.35,.35],[1.1,1.05],[-1.1,1.05]]),{depth:.01,bevelEnabled:false}),MX.tint());gl.position.z=.12;parts.push(part('Zadní sklo',G(gl),[0,.3,.4],[0,.7,.12]));
 const sp=M3(new THREE.BoxGeometry(2.4,.1,.35),MX.paint());sp.position.set(0,1.25,.1);sp.rotation.x=-.25;parts.push(part('Spoiler',G(sp),[0,.5,.2],[0,1.3,.1]));
 const st=M3(new THREE.CylinderGeometry(.04,.04,1.4,12),MT.steel());st.position.set(1.5,0,-.3);st.rotation.z=.15;const st2=st.clone();st2.position.x=-1.5;st2.rotation.z=-.15;parts.push(part('Plynové vzpěry',G(st,st2),[0,0,-.6],[1.5,.2,-.3]));
 const l=M3(new THREE.BoxGeometry(.9,.25,.06),MX.redlens());l.position.set(-1,-.1,.12);const l2=l.clone();l2.position.x=1;parts.push(part('Vnitřní světla',G(l,l2),[0,0,.5],[-1,-.1,.12]));return parts}
function bMirror(){const parts=[];const cap=M3(new THREE.SphereGeometry(.6,32,16,0,Math.PI*2,0,Math.PI/2),MX.paint());cap.scale.set(1.4,.9,.7);cap.rotation.x=-Math.PI/2;parts.push(part('Kryt zrcátka',G(cap),[0,0,-.5],[0,.4,-.2]));
 const gl=M3(new THREE.CircleGeometry(.58,32),MT.ss());gl.scale.set(1.35,.85,1);gl.position.z=.02;parts.push(part('Sklo zrcátka (vyhřívané)',G(gl),[0,0,.6],[.3,.2,.03]));
 const bl=M3(new THREE.BoxGeometry(.8,.04,.04),MX.orange());bl.position.set(0,-.48,-.25);parts.push(part('Blinkr v zrcátku',G(bl),[0,-.4,0],[0,-.5,-.25]));
 const ar=M3(new THREE.BoxGeometry(.3,.25,.6),MT.plastic());ar.position.set(-.9,-.1,-.4);parts.push(part('Patka + motorek sklápění',G(ar),[-.6,0,0],[-.9,0,-.4]));return parts}
function bSpoiler(){const parts=[];const s=M3(ex([[-1.6,0],[1.6,0],[1.4,.25],[-1.4,.25]],.5),MX.paint());s.rotation.x=-.2;parts.push(part('Spoiler RS',G(s),[0,.3,0],[1,.2,.25]));
 const l=M3(new THREE.BoxGeometry(.6,.05,.04),MX.redled());l.position.set(0,.05,.55);parts.push(part('3. brzdové světlo',G(l),[0,-.2,.4],[0,.05,.55]));return parts}
function bArch(){const parts=[];const a=M3(new THREE.CylinderGeometry(1,1,.8,40,1,true,-Math.PI/2,Math.PI),MX.tex());a.rotation.x=Math.PI/2;a.rotation.y=Math.PI/2;parts.push(part('Podběh',G(a),[0,0,0],[0,1,0]));
 const c=new THREE.Group();for(let i=0;i<4;i++){const x=M3(new THREE.CylinderGeometry(.05,.05,.12,10),MT.dark());x.position.set(Math.cos(i*.8)*1.05,Math.sin(i*.8)*1.05,0);c.add(x)}parts.push(part('Příchytky',c,[0,0,.6],[1,0,0]));return parts}
function bFlap(){const parts=[];const f=M3(ex([[-.45,-.6],[.45,-.6],[.5,.5],[-.5,.6]],.04),MX.matte());parts.push(part('Lapač nečistot',G(f),[0,0,0],[0,0,.05]));const s=new THREE.Group();for(let i=0;i<2;i++){const b=hexBolt(.2,.05,MT.steel());b.position.set(i?.3:-.3,.5,.1);b.rotation.x=-Math.PI/2;s.add(b)}parts.push(part('Šrouby',s,[0,0,.5],[.3,.5,.1]));return parts}
function bUndertray(){const parts=[];const p=bentPanel(3.4,2.4,.15,MX.tex(),12);p.rotation.x=-Math.PI/2;parts.push(part('Kryt pod motorem',G(p),[0,-.3,0],[.8,0,.3]));
 const v=new THREE.Group();for(let i=0;i<6;i++){const s=M3(new THREE.BoxGeometry(.4,.02,.05),MT.dark());s.position.set(-.6+(i%3)*.6,.03,.3+Math.floor(i/3)*.2);v.add(s)}parts.push(part('Větrací štěrbiny',v,[0,.3,0],[0,.05,.4]));
 const cl=new THREE.Group();[[-1.5,-1],[1.5,-1],[-1.5,1],[1.5,1]].forEach(([x,z])=>{const c=M3(new THREE.CylinderGeometry(.06,.06,.1,10),MT.steel());c.position.set(x,.05,z);cl.add(c)});parts.push(part('Šrouby a příchytky',cl,[0,.6,0],[1.5,.05,1]));return parts}
function glassPart(pts,curve,name,extra){const parts=[];const g=new THREE.ExtrudeGeometry(shapeXY(pts),{depth:.02,bevelEnabled:false,curveSegments:8});const p=g.attributes.position;for(let i=0;i<p.count;i++){const x=p.getX(i);p.setZ(i,p.getZ(i)-curve*x*x)}g.computeVertexNormals();
 parts.push(part(name,G(M3(g,MX.glass())),[0,0,0],[.6,.3,0]));const fr=new THREE.Group();const cv=new THREE.CatmullRomCurve3(pts.map(([x,y])=>new THREE.Vector3(x,y,-curve*x*x-.01)),true,'catmullrom',.05);fr.add(M3(new THREE.TubeGeometry(cv,80,.04,6,true),MT.rubber()));
 parts.push(part('Lepení / těsnění',fr,[0,0,-.5],[pts[0][0],pts[0][1],0]));(extra||[]).forEach(x=>parts.push(x));return parts}
function bWindshield(){const sens=M3(new THREE.BoxGeometry(.35,.25,.08),MT.dark());sens.position.set(0,.85,-.08);const mir=M3(new THREE.BoxGeometry(.5,.15,.05),MT.plastic());mir.position.set(0,.7,-.25);
 return glassPart([[-1.8,-1],[1.8,-1],[1.4,1],[-1.4,1]],.06,'Čelní sklo',[part('Senzor deště + kamera',G(sens),[0,.2,-.6],[0,.85,-.1]),part('Vnitřní zrcátko',G(mir),[0,0,-1],[0,.7,-.25])])}
function bRearGlass(){const h=new THREE.Group();for(let i=0;i<8;i++){const l=M3(new THREE.BoxGeometry(2.2,.01,.01),MT.copper());l.position.set(0,-.55+i*.15,-.03);h.add(l)}return glassPart([[-1.35,-.7],[1.35,-.7],[1.1,.6],[-1.1,.6]],.04,'Zadní sklo',[part('Vyhřívání (topné dráty)',h,[0,0,-.4],[1,.0,-.03])])}
function bSideGlass(){return glassPart([[-1.3,-.6],[1.35,-.6],[1.1,.55],[-.8,.6]],.02,'Boční sklo',[part('Vodicí lišta',G(at(M3(new THREE.BoxGeometry(2.6,.06,.06),MT.rubber()),0,-.7,0)),[0,-.4,0],[0,-.7,0])])}
function bSeal(){const parts=[];const c=new THREE.CatmullRomCurve3([[-1.5,-.9],[1.4,-.9],[1.5,.25],[1.2,1.25],[-.9,1.3],[-1.5,.3]].map(([x,y])=>new THREE.Vector3(x,y,0)),true);
 parts.push(part('Těsnění dveří',G(M3(new THREE.TubeGeometry(c,160,.07,10,true),MT.rubber())),[0,0,0],[1.5,.25,0]));const k=new THREE.Group();for(let i=0;i<6;i++){const x=M3(new THREE.SphereGeometry(.05,8,6),MT.plastic());const p=c.getPoint(i/6);x.position.copy(p);k.add(x)}parts.push(part('Příchytky těsnění',k,[0,0,.4],[-1.5,-.9,0]));return parts}
function bTire(){const parts=[];const t=M3(new THREE.TorusGeometry(1,.32,24,64),MT.rubber());t.scale.z=1.25;const tg=G(t);for(let i=0;i<48;i++){const b=M3(new THREE.BoxGeometry(.06,.06,.75),MT.rubber());const a=i/48*6.283;b.position.set(Math.cos(a)*1.32,Math.sin(a)*1.32,0);b.rotation.z=a;tg.add(b)}parts.push(part('Pneumatika 225/35 R19',tg,[0,0,0],[0,1.33,0]));
 const rim=new THREE.Group();rim.add(M3(zAxis(new THREE.CylinderGeometry(.78,.78,.5,48,1,true)),MT.dark()));for(let i=0;i<12;i++){const s=M3(new THREE.BoxGeometry(.06,.7,.06),MT.alu());const a=i/12*6.283;s.position.set(Math.cos(a)*.38,Math.sin(a)*.38,.22);s.rotation.z=a-Math.PI/2;rim.add(s)}rim.add(at(M3(zAxis(new THREE.CylinderGeometry(.15,.15,.1,24)),MT.dark()),0,0,.24));parts.push(part('Disk 19"',rim,[0,0,.9],[.5,.3,.25]));
 const v=M3(new THREE.CylinderGeometry(.03,.03,.15,8),MT.steel());v.position.set(.75,0,.15);v.rotation.z=Math.PI/2;parts.push(part('Ventilek / TPMS',G(v),[.3,0,1.4],[.78,0,.15]));return parts}
function bHub(){const parts=[];const h=M3(zAxis(new THREE.CylinderGeometry(.6,.6,.2,40)),MT.iron());const g=G(h);for(let i=0;i<5;i++){const s=M3(zAxis(new THREE.CylinderGeometry(.06,.06,.3,12)),MT.steel());s.position.set(Math.cos(i/5*6.283)*.4,Math.sin(i/5*6.283)*.4,.1);g.add(s)}parts.push(part('Náboj kola',g,[0,0,.5],[.4,.4,.1]));
 const b=M3(zAxis(new THREE.CylinderGeometry(.4,.4,.45,36)),MT.steel());b.position.z=-.3;parts.push(part('Ložisko (jednotka)',G(b),[0,0,-.3],[0,.4,-.3]));const r=M3(zAxis(gear(.3,30,.05,.2)),MT.dark());r.position.z=-.55;parts.push(part('ABS kroužek',G(r),[0,0,-.8],[0,.3,-.55]));return parts}
function bMat(){const parts=[];const m=M3(ex([[-1,-1.2],[1,-1.2],[1.1,1],[-.6,1.2],[-1,.8]],.04),MX.matte());m.rotation.x=-Math.PI/2;const g=G(m);for(let i=0;i<7;i++){const r=M3(new THREE.BoxGeometry(1.6,.03,.06),MT.rubber());r.position.set(0,.06,-.9+i*.3);g.add(r)}parts.push(part('Rohož',g,[0,0,0],[.5,.06,.5]));
 const c=M3(new THREE.CylinderGeometry(.08,.08,.05,16),MT.dark());c.position.set(-.7,.06,-.8);parts.push(part('Uchycení',G(c),[0,.4,0],[-.7,.06,-.8]));return parts}
/* --- přesnější: světlomet FL, zadní světlo C, nárazník RS, maska --- */
function pathXY(pts){const p=new THREE.Path();pts.forEach(([x,y],i)=>i?p.lineTo(x,y):p.moveTo(x,y));p.closePath();return p}
function smoothPts(pts,n){const c=new THREE.SplineCurve(pts.map(([x,y])=>new THREE.Vector2(x,y)).concat([new THREE.Vector2(pts[0][0],pts[0][1])]));return c.getPoints(n||64).slice(0,-1).map(v=>[v.x,v.y])}
function bendGeo(g,f){const p=g.attributes.position;for(let i=0;i<p.count;i++)p.setZ(i,p.getZ(i)+f(p.getX(i),p.getY(i)));g.computeVertexNormals();return g}
function exS(pts,d,holes,bev){const s=shapeXY(pts);(holes||[]).forEach(h=>s.holes.push(pathXY(h)));return new THREE.ExtrudeGeometry(s,{depth:d,bevelEnabled:bev!==0,bevelThickness:bev||.025,bevelSize:bev||.025,bevelSegments:2,curveSegments:12})}
function tube(pts,r,mat,closed,f){const c=new THREE.CatmullRomCurve3(pts.map(([x,y,z])=>new THREE.Vector3(x,y,z!=null?z:(f?f(x,y):0))),!!closed,'catmullrom',.3);return M3(new THREE.TubeGeometry(c,Math.max(40,pts.length*16),r,8,!!closed),mat)}
function inPoly(x,y,P){let c=false;for(let i=0,j=P.length-1;i<P.length;j=i++){const[xi,yi]=P[i],[xj,yj]=P[j];if(((yi>y)!==(yj>y))&&(x<(xj-xi)*(y-yi)/(yj-yi)+xi))c=!c}return c}
function honey(P,r,mat,f,zo){const g=new THREE.Group();const xs=P.map(p=>p[0]),ys=P.map(p=>p[1]);const geo=new THREE.CylinderGeometry(r,r,.05,6,1,true);
 for(let row=0,y=Math.min(...ys)+r;y<Math.max(...ys);y+=r*1.5,row++)for(let x=Math.min(...xs)+r+(row%2)*r*.87;x<Math.max(...xs);x+=r*1.74){if(!inPoly(x,y,P))continue;const h=M3(geo,mat);h.rotation.x=Math.PI/2;h.rotation.y=Math.PI/6;h.position.set(x,y,(f?f(x,y):0)+(zo||0));g.add(h)}return g}
/* světlomet Octavia 3 FL (levý, pohled zepředu; +x = k blatníku) */
const HL_OUT=[[-1.55,-.12],[-.6,-.3],[.6,-.38],[1.25,-.36],[1.5,-.18],[1.58,.1],[1.35,.3],[.2,.4],[-.9,.3],[-1.45,.06]];
const hlBend=(x,y)=>-.42*Math.max(0,(x-.5)/1.1)**2-.05*(x/1.6)**2;
function headlampFL(){const parts=[];const O=smoothPts(HL_OUT,90);
 const hous=M3(bendGeo(exS(O.map(([x,y])=>[x*.98,y*.96]),.55,null,.04),hlBend),MT.plastic());hous.position.z=-.62;parts.push(part('Těleso světlometu',G(hous),[0,0,-.7],[-1.1,.25,-.4]));
 const lensG=bendGeo(exS(O,.035,null,.015),hlBend);const lens=M3(lensG,MT.lens());lens.position.z=.03;parts.push(part('Kryt (plexi)',G(lens),[0,0,.9],[.9,.3,.05]));
 const inn=new THREE.Group();const back=M3(bendGeo(exS(O.map(([x,y])=>[x*.93,y*.86]),.03,null,0),hlBend),MX.matte());back.position.z=-.12;inn.add(back);
 /* dělicí hrana „split“ */
 inn.add(tube([[-.25,.36],[-.12,0],[-.02,-.32]],.025,MT.dark(),false,(x,y)=>hlBend(x,y)-.02));
 /* projektory */
 [[-.85,.05,.19],[.45,.03,.23]].forEach(([x,y,r])=>{const z=hlBend(x,y)-.06;const cup=M3(zAxis(new THREE.CylinderGeometry(r*1.35,r*1.2,.16,40,1,true)),MT.alu());cup.position.set(x,y,z-.06);inn.add(cup);
  const rim=M3(new THREE.TorusGeometry(r*1.05,.018,8,40),MT.dark());rim.position.set(x,y,z+.02);inn.add(rim);
  const gl=M3(new THREE.SphereGeometry(r,32,16,0,Math.PI*2,0,Math.PI/2),MT.lens());gl.rotation.x=Math.PI/2;gl.position.set(x,y,z-.02);inn.add(gl);
  const led=M3(new THREE.CircleGeometry(r*.45,24),MT.led());led.position.set(x,y,z-.05);inn.add(led)});
 const hb=M3(new THREE.BoxGeometry(.32,.16,.08),MT.alu());hb.position.set(1.02,.06,hlBend(1.02,.06)-.08);inn.add(hb);const hbl=M3(new THREE.BoxGeometry(.24,.08,.02),MT.led());hbl.position.set(1.02,.06,hlBend(1.02,.06)-.03);inn.add(hbl);
 parts.push(part('LED moduly (potkávací / dálková)',inn,[0,0,.35],[.45,.03,0]));
 /* denní svícení – linka podél spodní hrany */
 const drl=tube([[-1.42,-.06],[-.6,-.22],[.6,-.3],[1.22,-.28],[1.44,-.13],[1.5,.06]],.028,MT.led(),false,(x,y)=>hlBend(x,y)-.03);
 parts.push(part('Denní svícení LED (DRL)',G(drl),[0,-.25,.5],[0,-.26,0]));
 const ecu=M3(new THREE.BoxGeometry(.6,.36,.12),MT.dark());ecu.position.set(0,-.12,-.78);parts.push(part('Řídicí jednotka LED',G(ecu),[0,-.45,-1.1],[0,-.12,-.82]));
 const hs=new THREE.Group();for(let i=0;i<9;i++){const f=M3(new THREE.BoxGeometry(.03,.38,.3),MT.alu());f.position.x=-.32+i*.08;hs.add(f)}hs.position.set(.45,.08,-.82);parts.push(part('Chladič LED',hs,[.3,.45,-1.1],[.45,.27,-.85]));
 const adj=M3(new THREE.CylinderGeometry(.05,.05,.18,12),MT.dark());adj.position.set(-1.0,.32,-.5);parts.push(part('Seřizovací šroub',G(adj),[0,.5,-.4],[-1,.4,-.5]));return parts}
/* zadní světlo Combi FL (vnější, pohled zezadu; +x = k boku) */
const TL_OUT=[[-1.3,.06],[-.9,-.2],[.6,-.3],[1.25,-.2],[1.42,.05],[1.3,.3],[.2,.36],[-.8,.24]];
const tlBend=(x,y)=>-.4*Math.max(0,(x-.7)/.8)**2;
function bTailFL(){const parts=[];const O=smoothPts(TL_OUT,80);
 const h=M3(bendGeo(exS(O.map(([x,y])=>[x*.97,y*.94]),.4,null,.03),tlBend),MT.plastic());h.position.z=-.45;parts.push(part('Těleso světla',G(h),[0,0,-.6],[-.9,.25,-.3]));
 const lens=M3(bendGeo(exS(O,.03,null,.012),tlBend),MX.redlens());lens.position.z=.02;parts.push(part('Kryt světla (červený)',G(lens),[0,0,.8],[.95,.3,.05]));
 const led=new THREE.Group();const cx=.62,cy=.02,R=.24,cp=[];for(let i=0;i<=16;i++){const a=-2.3+i/16*4.6;cp.push([cx+Math.cos(a)*R,cy+Math.sin(a)*R*1.05])}
 led.add(tube(cp,.03,MX.redled(),false,(x,y)=>tlBend(x,y)-.04));
 const top=cp[cp.length-1],bot=cp[0];led.add(tube([top,[-.1,.2],[-1.05,.1]],.024,MX.redled(),false,(x,y)=>tlBend(x,y)-.04));led.add(tube([bot,[-.1,-.17],[-.75,-.13]],.024,MX.redled(),false,(x,y)=>tlBend(x,y)-.04));
 const bk=M3(bendGeo(exS(O.map(([x,y])=>[x*.9,y*.8]),.02,null,0),tlBend),MX.matte());bk.position.z=-.12;led.add(bk);
 parts.push(part('LED podpis „C“',led,[0,0,.35],[cx+R,cy,0]));
 const rev=M3(new THREE.BoxGeometry(.34,.08,.02),MT.lens());rev.position.set(-.35,-.02,-.06);const blk=M3(new THREE.BoxGeometry(.4,.05,.02),MX.orange());blk.position.set(.1,.27,-.06);parts.push(part('Couvací + blinkr',G(rev,blk),[0,.2,.5],[-.35,-.02,0]));
 const con=M3(new THREE.BoxGeometry(.3,.2,.2),MT.dark());con.position.set(.6,0,-.72);parts.push(part('Konektor + matice',G(con),[.3,0,-.9],[.6,0,-.78]));return parts}
/* přední nárazník Octavia 3 RS FL */
const BU_OUT=[[-2,-.5],[2,-.5],[2.05,.1],[1.9,.5],[-1.9,.5],[-2.05,.1]];
const BU_MID=[[-1.15,-.38],[1.15,-.38],[1.0,.08],[-1.0,.08]],BU_R=[[1.32,-.38],[1.85,-.3],[1.82,.12],[1.42,.02]],BU_L=BU_R.map(([x,y])=>[-x,y]).reverse();
const buBend=(x,y)=>-.6*(x/2)**2-.12*Math.max(0,-y-.2);
function bBumperRS(){const parts=[];
 const cov=M3(bendGeo(exS(BU_OUT,.05,[BU_MID,BU_R,BU_L],.03),buBend),MX.paint());parts.push(part('Kryt nárazníku RS',G(cov),[0,0,.35],[1.5,.35,-.3]));
 const mesh=new THREE.Group();[BU_MID,BU_R,BU_L].forEach(P=>mesh.add(honey(P,.065,MX.matte(),buBend,-.08)));parts.push(part('Mřížky nárazníku',mesh,[0,0,.75],[0,-.15,-.05]));
 const lip=tube([[-1.9,-.52],[-1,-.56],[0,-.57],[1,-.56],[1.9,-.52]],.035,MX.matte(),false,(x,y)=>buBend(x,y)+.06);const lip2=M3(bendGeo(exS([[-1.95,-.62],[1.95,-.62],[1.9,-.52],[-1.9,-.52]],.05,null,.01),buBend),MX.matte());
 parts.push(part('Spoiler nárazníku',G(lip,lip2),[0,-.45,.45],[1.6,-.58,-.2]));
 const plate=M3(new THREE.BoxGeometry(1.1,.24,.02),MT.ss());plate.position.set(0,.25,.06);parts.push(part('Držák SPZ',G(plate),[0,.4,.5],[0,.25,.07]));
 const beam=M3(new THREE.BoxGeometry(3.4,.25,.25),MT.alu());beam.position.z=-.75;parts.push(part('Výztuha nárazníku',G(beam),[0,0,-.7],[1.4,.15,-.75]));
 const pd=new THREE.Group();[-1.6,-.55,.55,1.6].forEach(x=>{const c=M3(zAxis(new THREE.CylinderGeometry(.055,.055,.08,16)),MX.paint());c.position.set(x,.3,buBend(x,.3)+.02);pd.add(c)});parts.push(part('Parkovací senzory',pd,[0,.3,.6],[-.55,.3,0]));return parts}
/* maska Škoda – svislá dvojitá žebra */
const GR_OUT=[[-1.45,.42],[1.45,.42],[1.38,.2],[1.18,-.38],[-1.18,-.38],[-1.38,.2]];
function bGrilleRS(){const parts=[];const O=smoothPts(GR_OUT,60);const inner=O.map(([x,y])=>[x*.93,y*.88]);
 parts.push(part('Rám masky',G(M3(bendGeo(exS(O,.08,[inner],.02),(x)=>-.15*(x/1.5)**2),MX.paint())),[0,0,-.3],[1.3,.35,.05]));
 const rib=new THREE.Group();for(let i=-11;i<=11;i++){const x=i*.115;if(!inPoly(x,0,inner))continue;let lo=-.38,hi=.42;for(let y=-.38;y<.42;y+=.01){if(inPoly(x,y,inner)){lo=y;break}}for(let y=.42;y>-.38;y-=.01){if(inPoly(x,y,inner)){hi=y;break}}
  [-0.018,0.018].forEach(o=>{const r=M3(new THREE.BoxGeometry(.024,hi-lo,.09),MX.paint());r.position.set(x+o,(hi+lo)/2,-.15*(x/1.5)**2+.02);rib.add(r)})}
 const back=M3(exS(inner,.02,null,0),MX.matte());back.position.z=-.12;rib.add(back);parts.push(part('Žebra masky (černá lesklá)',rib,[0,0,.35],[.3,0,.05]));
 const logo=new THREE.Group();logo.add(M3(new THREE.TorusGeometry(.17,.02,10,40),MT.ss()));const disc=M3(new THREE.CircleGeometry(.16,40),MX.paint());logo.add(disc);const ar=M3(ex([[-.1,-.02],[.08,.06],[.11,-.01],[-.05,-.07]],.01,.004),MT.ss());logo.add(ar);logo.position.set(0,.62,.05);
 parts.push(part('Znak Škoda',logo,[0,.4,.4],[0,.62,.05]));
 const vrs=M3(new THREE.BoxGeometry(.3,.08,.02),MX.redlens());vrs.position.set(-.85,-.25,.08);parts.push(part('Znak vRS',G(vrs),[-.2,-.2,.4],[-.85,-.25,.09]));return parts}
const B3={tail:bTailFL,bumper:bBumperRS,grille:bGrilleRS,radiator:bRadiator,fan:bFan,thermostat:bThermostat,compressor:bCompressor,alternator:bAlternator,starter:bStarter,glow:bGlow,pdc:bPDC,fog:bFog,bumperR:()=>bBumper(true),fender:bFender,hood:bHood,door:bDoor,tailgate:bTailgate,mirror:bMirror,spoiler:bSpoiler,arch:bArch,flap:bFlap,undertray:bUndertray,windshield:bWindshield,rearglass:bRearGlass,sideglass:bSideGlass,seal:bSeal,tire:bTire,hub:bHub,mat:bMat,brake:bBrake,brakeF:bBrakeF,brakeR:bBrakeR,timing:bTiming,dpf:bDPF,egr:bEGR,oil:bOil,panel:()=>bPanel(false),cabin:()=>bPanel(true),fuel:bFuel,fluid:bFluid,sensor:bSensor,strut:bStrut,arm:bArm,clutch:bClutch,exhaust:bExhaust,battery:bBattery,light:headlampFL,wiper:bWiper,
 vin:()=>bPlate(car.vin||'VIN','VIN vozu'),pr:()=>bPlate((car.pr||'PR').replace(/\s/g,''),'PR kódy (štítek v kufru)'),engine:bEngine,
 belt:()=>{const p=bTiming();return[p[0],p[2]].map((x,i)=>({...x,n:i?'Napínák':'Drážkový řemen'}))}};
/* ===== samostatné modely (dřív si je díly půjčovaly od jiných) ===== */
const cyl=(r1,r2,h,seg,mat)=>M3(new THREE.CylinderGeometry(r1,r2,h,seg||32),mat);
const box=(w,h,d,mat)=>M3(new THREE.BoxGeometry(w,h,d),mat);
/* brzdové destičky: nosný plech s úchyty, obložení se sražením a drážkou, plechy proti pískání, čidlo */
function bPads(){const parts=[];
 const plech=()=>{const pts=[[-1.05,-.42],[1.05,-.42],[1.18,-.2],[1.18,.2],[1.3,.2],[1.3,.42],[.95,.42],[.8,.5],[-.8,.5],[-.95,.42],[-1.3,.42],[-1.3,.2],[-1.18,.2],[-1.18,-.2]];return M3(ex(pts,.07,.012),MT.dark())};
 const oblozeni=()=>{const g=new THREE.Group();[-1,1].forEach(k=>{const pts=[[.04,-.36],[.9,-.36],[1.0,-.2],[1.0,.3],[.86,.42],[.04,.42]].map(([x,y])=>[x*k,y]);if(k<0)pts.reverse();const m=M3(ex(pts,.16,.03),MT.pad());g.add(m)});return g};
 const jedna=(z,oto)=>{const g=new THREE.Group();const p=plech();g.add(p);const o=oblozeni();o.position.z=.07;g.add(o);g.position.z=z;if(oto)g.rotation.y=Math.PI;return g};
 parts.push(part('Vnější destička',jedna(.35,false),[0,0,.55],[.9,.5,.45]));
 parts.push(part('Vnitřní destička',jedna(-.35,true),[0,0,-.55],[-.9,.5,-.45]));
 const shim=()=>M3(ex([[-.95,-.34],[.95,-.34],[1.02,.3],[-1.02,.3]],.015,.004),MT.ss());
 const sh=G(at(shim(),0,0,.3),at(shim(),0,0,-.33));parts.push(part('Plechy proti pískání',sh,[0,-1.1,0],[.9,-.3,.33]));
 const kl=new THREE.Group();[-1,1].forEach(k=>{const c=M3(new THREE.TorusGeometry(.13,.02,8,20,Math.PI*1.3),MT.ss());c.position.set(k*1.24,.31,0);c.rotation.set(Math.PI/2,0,k>0?0:Math.PI);kl.add(c)});parts.push(part('Pružné spony',kl,[0,1,0],[1.24,.45,0]));
 const sen=new THREE.Group();sen.add(at(box(.14,.16,.12,MT.plastic()),.55,.5,-.3));sen.add(tube([[.55,.58,-.3],[.6,.95,-.25],[.3,1.2,-.1],[-.3,1.3,0],[-.8,1.25,.1]],.022,MT.rubber()));sen.add(at(box(.26,.14,.16,MT.plastic()),-.92,1.25,.1));
 parts.push(part('Čidlo opotřebení',sen,[0,.7,-.6],[-.92,1.35,.1]));return parts}
/* vodicí čepy: čep s šestihranem a broušeným dříkem, prachovka (měch), šroub třmenu */
function bPins(){const parts=[];
 const cep=()=>{const g=new THREE.Group();g.add(at(cyl(.2,.2,.14,6,MT.steel()),0,.95,0));g.add(at(cyl(.16,.16,.1,24,MT.steel()),0,.83,0));g.add(at(cyl(.115,.115,1.25,24,MT.ss()),0,.16,0));g.add(at(cyl(.09,.09,.1,24,MT.dark()),0,-.3,0));g.add(at(cyl(.1,.06,.12,24,MT.ss()),0,-.52,0));return g};
 const c=G(at(cep(),-.55,0,0),at(cep(),.55,0,0));parts.push(part('Vodicí čepy',c,[0,.9,0],[.55,.95,0]));
 const mech=()=>{const g=new THREE.Group();for(let i=0;i<5;i++){const t=M3(new THREE.TorusGeometry(.17-(i%2)*.03,.045,10,28),MT.rubber());t.rotation.x=Math.PI/2;t.position.y=.1+i*.085;g.add(t)}g.add(at(cyl(.2,.2,.07,28,MT.rubber()),0,.02,0));return g};
 parts.push(part('Prachové manžety',G(at(mech(),-.55,-.1,0),at(mech(),.55,-.1,0)),[0,-.35,0],[.75,.1,0]));
 const sr=()=>{const b=hexBolt(.5,.07,MT.dark());return b};
 parts.push(part('Šrouby třmenu',G(at(sr(),-.55,-1.05,0,0,0,Math.PI),at(sr(),.55,-1.05,0,0,0,Math.PI)),[0,-1.1,0],[.55,-1.1,0]));
 const tuba=new THREE.Group();tuba.add(at(cyl(.13,.13,.7,20,MX.matte()),1.5,-.1,0,0,0,.3));tuba.add(at(cyl(.06,.1,.14,16,MT.red()),1.38,.29,0,0,0,.3));parts.push(part('Mazivo na čepy',tuba,[.6,0,0],[1.5,.1,.13]));return parts}
/* plovoucí jednopístkový třmen: těleso, píst s manžetou, držák, odvzdušnění */
function bCaliper(){const parts=[];
 const prof=[[-.95,-.75],[.95,-.75],[1.05,-.55],[1.05,.2],[.7,.75],[-.7,.75],[-1.05,.2],[-1.05,-.55]];
 const okno=[[-.6,.05],[.6,.05],[.45,.5],[-.45,.5]];
 const tel=new THREE.Group();tel.add(at(M3(exS(prof,.5,[okno],.05),MT.red()),0,0,-.25));
 tel.add(at(M3(zAxis(new THREE.CylinderGeometry(.5,.55,.55,36)),MT.red()),0,-.25,-.55));
 [-1,1].forEach(k=>tel.add(at(M3(zAxis(new THREE.CylinderGeometry(.16,.16,.3,20)),MT.red()),k*1.02,-.2,-.35)));
 [-1,1].forEach(k=>tel.add(at(box(.34,.5,.18,MT.red()),k*.6,.45,.42)));
 parts.push(part('Těleso třmenu',tel,[0,0,-.5],[.9,.5,-.2]));
 const pist=new THREE.Group();pist.add(M3(zAxis(new THREE.CylinderGeometry(.38,.38,.5,40,1,true)),MT.ss()));pist.add(at(M3(zAxis(new THREE.CylinderGeometry(.38,.38,.04,40)),MT.ss()),0,0,-.23));pist.position.set(0,-.25,.25);
 parts.push(part('Píst Ø 60 mm',pist,[0,0,.75],[.3,.05,.45]));
 const man=M3(new THREE.TorusGeometry(.42,.06,10,36),MT.rubber());man.position.set(0,-.25,.1);parts.push(part('Manžeta a těsnění pístu',G(man),[0,0,.35],[.42,-.25,.1]));
 const drz=new THREE.Group();const dp=[[-1.5,-.9],[-1.15,-.9],[-1.15,.3],[1.15,.3],[1.15,-.9],[1.5,-.9],[1.5,.6],[-1.5,.6]];drz.add(at(M3(ex(dp,.3,.04),MT.iron()),0,.2,.75));
 [-1,1].forEach(k=>drz.add(at(M3(zAxis(new THREE.CylinderGeometry(.17,.17,.55,20)),MT.iron()),k*1.32,-.55,.7)));
 parts.push(part('Držák třmenu',drz,[0,0,1.5],[1.4,.8,.9]));
 const odv=new THREE.Group();odv.add(at(cyl(.07,.07,.12,6,MT.steel()),.35,.2,-.85,Math.PI/2));odv.add(at(cyl(.04,.05,.22,12,MT.steel()),.35,.2,-1,Math.PI/2));odv.add(at(cyl(.06,.06,.1,12,MT.rubber()),.35,.2,-1.13,Math.PI/2));
 parts.push(part('Odvzdušňovací šroub',odv,[.5,.5,-.9],[.35,.28,-1.1]));return parts}
/* snímač rozdílu tlaku DPF: krabička se dvěma vývody, konektor, hadičky */
function bDpfSensor(){const parts=[];
 const t=new THREE.Group();t.add(M3(new THREE.ExtrudeGeometry(rrect(1.1,.8,.12),{depth:.42,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:3}),MT.plastic()));
 t.add(at(M3(new THREE.ExtrudeGeometry(rrect(.9,.6,.08),{depth:.04,bevelEnabled:false}),MT.dark()),0,0,.44));
 const ucho=M3(exS([[-.22,-.2],[.22,-.2],[.22,.2],[-.22,.2]],.1,[[[-.08,-.08],[.08,-.08],[.08,.08],[-.08,.08]]],.02),MT.plastic());t.add(at(ucho,-.75,0,.1));
 [-.28,.28].forEach((x,i)=>{t.add(at(cyl(.085,.085,.4,20,MT.plastic()),x,-.6,.21));t.add(at(cyl(.11,.085,.08,20,MT.plastic()),x,-.76,.21))});
 parts.push(part('Tělo snímače',t,[0,0,0],[0,.45,.4]));
 const k=new THREE.Group();k.add(at(M3(new THREE.ExtrudeGeometry(rrect(.5,.36,.06),{depth:.45,bevelEnabled:false}),MT.dark()),.8,.1,-.02,0,Math.PI/2));k.add(at(box(.2,.1,.22,MT.plastic()),1.02,.33,.2));
 parts.push(part('Konektor (3 piny)',k,[.6,0,0],[1.05,.38,.2]));
 const h=new THREE.Group();h.add(tube([[-.28,-.78,.21],[-.3,-1.2,.25],[-.6,-1.6,.3],[-1.2,-1.75,.2]],.075,MT.rubber()));h.add(tube([[.28,-.78,.21],[.3,-1.25,.2],[.7,-1.6,.1],[1.3,-1.7,0]],.075,MT.rubber()));
 parts.push(part('Tlakové hadičky (před / za DPF)',h,[0,-.7,0],[-.6,-1.6,.38]));
 const sp=new THREE.Group();[-.28,.28].forEach(x=>{const r=M3(new THREE.TorusGeometry(.1,.02,8,20),MT.ss());r.rotation.x=Math.PI/2;r.position.set(x,-.95,.21);sp.add(r)});parts.push(part('Spony hadiček',sp,[.9,-.2,.5],[.38,-.95,.21]));return parts}
/* vodní pumpa: těleso s přírubou, oběžné kolo se zahnutými lopatkami, ozubená řemenice, těsnění */
function bWaterPump(){const parts=[];
 const dry=[];for(let i=0;i<5;i++){const a=i/5*Math.PI*2+.3;dry.push([Math.cos(a)*.88,Math.sin(a)*.88,.07])}
 const tel=new THREE.Group();tel.add(M3(ring(1.02,.3,dry,.16,60),MT.alu()));tel.add(at(M3(zAxis(new THREE.CylinderGeometry(.5,.62,.5,40)),MT.alu()),0,0,.4));tel.add(at(M3(zAxis(new THREE.CylinderGeometry(.34,.4,.3,32)),MT.alu()),0,0,.78));
 parts.push(part('Těleso pumpy',tel,[0,0,0],[.75,.75,.16]));
 const kolo=new THREE.Group();kolo.add(M3(zAxis(new THREE.CylinderGeometry(.72,.72,.05,48)),MT.plastic()));kolo.add(at(M3(zAxis(new THREE.CylinderGeometry(.2,.26,.3,24)),MT.plastic()),0,0,-.15));
 for(let i=0;i<7;i++){const a=i/7*Math.PI*2;const sh=new THREE.Shape();sh.moveTo(.22,0);sh.quadraticCurveTo(.5,.18,.72,.02);sh.lineTo(.72,-.04);sh.quadraticCurveTo(.5,.1,.22,-.06);sh.closePath();const l=M3(new THREE.ExtrudeGeometry(sh,{depth:.24,bevelEnabled:false,curveSegments:10}),MT.plastic());l.rotation.z=a;l.position.z=-.27;kolo.add(l)}
 kolo.position.z=-.2;parts.push(part('Oběžné kolo',kolo,[0,0,-.9],[.6,.4,-.35]));
 const rem=new THREE.Group();rem.add(M3(gear(.62,26,.5,.12),MT.iron()));[0,.5].forEach(z=>rem.add(at(M3(ring(.7,.5,[],.03,48),MT.iron()),0,0,z-.015)));rem.position.z=1.05;
 parts.push(part('Řemenice (pohon rozvodovým řemenem)',rem,[0,0,.9],[.6,.4,1.4]));
 const hr=M3(zAxis(new THREE.CylinderGeometry(.1,.1,1.5,20)),MT.ss());hr.position.z=.45;parts.push(part('Hřídel s ložiskem',G(hr),[0,-1.2,0],[.1,0,.9]));
 const tes=M3(new THREE.TorusGeometry(.8,.035,8,60),MT.rubber());tes.position.z=-.03;parts.push(part('Těsnění',G(tes),[0,0,-.4],[0,.8,-.03]));return parts}
/* kondenzátor klimatizace: tenké jádro, sběrné trubky, vysoušeč po straně, přípojky potrubí */
function bCondenser(){const parts=[];
 const j=finCore(2.9,1.6,.07);parts.push(part('Jádro kondenzátoru',j,[0,0,0],[0,.3,.06]));
 const tr=G(at(cyl(.07,.07,1.7,16,MT.alu()),-1.5,0,0),at(cyl(.07,.07,1.7,16,MT.alu()),1.5,0,0));parts.push(part('Sběrné trubky',tr,[0,0,.5],[1.5,.7,.07]));
 const v=new THREE.Group();v.add(cyl(.13,.13,1.45,24,MT.alu()));v.add(at(cyl(.14,.14,.08,24,MT.dark()),0,-.76,0));v.position.set(1.78,-.05,0);parts.push(part('Vysoušeč (filtr-dehydrátor)',v,[.7,0,0],[1.78,.5,.13]));
 const pr=new THREE.Group();pr.add(at(box(.36,.26,.2,MT.alu()),-1.5,.55,.2));pr.add(tube([[-1.5,.6,.3],[-1.5,.7,.6],[-1.2,.9,.8]],.06,MT.alu()));pr.add(tube([[-1.5,.5,.3],[-1.6,.3,.65],[-1.9,.2,.8]],.045,MT.alu()));
 parts.push(part('Přípojky potrubí',pr,[-.5,.3,.5],[-1.5,.7,.32]));
 const o=new THREE.Group();[.6,.5].forEach((y,i)=>{const r=M3(new THREE.TorusGeometry(.06-i*.012,.016,8,20),new THREE.MeshStandardMaterial({color:0x2c8a4b,roughness:.6}));r.position.set(-1.5,y,.31);o.add(r)});parts.push(part('O-kroužky',o,[-1,.9,.9],[-1.44,.6,.31]));
 const dr=new THREE.Group();[[-1.2,.86],[1.2,.86],[-1.2,-.86],[1.2,-.86]].forEach(([x,y])=>dr.add(at(box(.22,.12,.1,MT.plastic()),x,y,0)));parts.push(part('Úchyty',dr,[0,0,-.5],[1.2,.92,0]));return parts}
/* dělicí mříž kufru: trubkový rám, drátěná síť, uchycení do stropu a podlahy */
function bCargoGuard(){const parts=[];
 const ram=tube([[-1.5,-.8,0],[1.5,-.8,0],[1.6,-.6,0],[1.45,.75,0],[1.2,.9,0],[-1.2,.9,0],[-1.45,.75,0],[-1.6,-.6,0]],.045,MT.dark(),true);parts.push(part('Trubkový rám',G(ram),[0,0,0],[1.45,.8,0]));
 const dr=[];for(let i=0;i<19;i++){const x=-1.35+i*.15;dr.push(new THREE.CylinderGeometry(.012,.012,1.62,6).translate(x,.03,0))}for(let i=0;i<10;i++){const y=-.72+i*.165;dr.push(new THREE.CylinderGeometry(.012,.012,2.85,6).rotateZ(Math.PI/2).translate(0,y,0))}
 parts.push(part('Drátěná síť',G(M3(merge(dr),MT.dark())),[0,0,.6],[.6,.3,.02]));
 const h=new THREE.Group();[-1.1,1.1].forEach(x=>{h.add(at(cyl(.035,.035,.3,12,MT.steel()),x,1.05,0));h.add(at(cyl(.09,.09,.06,20,MT.rubber()),x,1.22,0))});parts.push(part('Horní opěry (strop)',h,[0,.5,0],[1.1,1.25,0]));
 const d=new THREE.Group();[-1.2,1.2].forEach(x=>{d.add(at(box(.3,.08,.22,MT.dark()),x,-.86,0));d.add(at(hexBolt(.2,.04,MT.steel()),x,-.76,0))});parts.push(part('Spodní úchyty (oka v kufru)',d,[0,-.5,0],[1.2,-.9,.12]));return parts}
/* osvětlení SPZ: pouzdro s pružnými sponami, LED čip, čočka, konektor */
function bPlateLight(){const parts=[];
 const p=new THREE.Group();p.add(M3(new THREE.ExtrudeGeometry(rrect(1.7,.62,.2),{depth:.4,bevelEnabled:true,bevelSize:.03,bevelThickness:.03,bevelSegments:3}),MT.plastic()));
 [-1,1].forEach(k=>{const s=M3(ex([[0,0],[.28,.1],[.3,.16],[.05,.12]],.3,.008),MT.ss());s.position.set(k*.86,-.1,.05);if(k<0)s.scale.x=-1;p.add(s)});
 parts.push(part('Pouzdro se sponami',p,[0,0,0],[.6,.33,.2]));
 const led=new THREE.Group();led.add(at(box(1.2,.3,.03,new THREE.MeshStandardMaterial({color:0x1f5c36,roughness:.7})),0,0,.47));[-.4,0,.4].forEach(x=>led.add(at(box(.1,.1,.04,MT.led()),x,0,.5)));
 parts.push(part('LED modul',led,[0,0,.5],[0,.17,.5]));
 const c=M3(new THREE.ExtrudeGeometry(rrect(1.5,.46,.16),{depth:.08,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2}),MT.lens());c.position.z=.56;parts.push(part('Čočka',G(c),[0,0,1.1],[.55,.25,.62]));
 const tes=M3(new THREE.ExtrudeGeometry((()=>{const s=rrect(1.62,.56,.18);s.holes.push(rrect(1.46,.4,.12));return s})(),{depth:.03,bevelEnabled:false}),MT.rubber());tes.position.z=.5;parts.push(part('Těsnění',G(tes),[0,-.7,.8],[.7,-.28,.52]));
 const k=new THREE.Group();k.add(at(box(.36,.26,.3,MT.dark()),0,0,-.2));k.add(tube([[0,0,-.35],[.1,.1,-.8],[.5,.2,-1.1]],.03,MT.rubber()));parts.push(part('Konektor',k,[0,0,-.6],[.18,.14,-.25]));return parts}
/* tyčka stabilizátoru: tyč, dva kulové čepy s manžetou, matice */
function bStabLink(){const parts=[];
 const tyc=new THREE.Group();tyc.add(cyl(.07,.07,2.2,20,MT.dark()));[-1,1].forEach(k=>{const o=M3(new THREE.SphereGeometry(.2,24,16),MT.dark());o.position.y=k*1.1;o.scale.set(1,.8,1);tyc.add(o)});
 parts.push(part('Tyčka',tyc,[0,0,0],[.07,0,0]));
 const cep=k=>{const g=new THREE.Group();g.add(M3(new THREE.SphereGeometry(.12,20,14),MT.ss()));g.add(at(M3(zAxis(new THREE.CylinderGeometry(.065,.065,.55,16)),MT.steel()),0,0,.35));g.add(at(M3(zAxis(new THREE.CylinderGeometry(.1,.14,.16,20)),MT.rubber()),0,0,.15));g.position.y=k*1.1;return g};
 parts.push(part('Kulové čepy s manžetou',G(cep(1),cep(-1)),[0,0,.55],[0,1.1,.4]));
 const mat=k=>{const g=new THREE.Group();g.add(M3(zAxis(new THREE.CylinderGeometry(.13,.13,.1,6)),MT.steel()));g.add(at(M3(zAxis(new THREE.CylinderGeometry(.11,.11,.04,20)),new THREE.MeshStandardMaterial({color:0x2a5cc0,roughness:.5})),0,0,.07));g.position.set(0,k*1.1,.5);return g};
 parts.push(part('Samojistné matice',G(mat(1),mat(-1)),[0,0,1.3],[.13,1.1,.5]));return parts}
/* zadní stěrač Combi: raménko s krytkou, stírací lišta, matice */
function bRearWiper(){const parts=[];
 const r=new THREE.Group();r.add(at(M3(ex([[-.16,-.12],[.3,-.1],[1.9,-.035],[1.9,.035],[.3,.1],[-.16,.12]],.07,.02),MT.plastic()),0,0,0));r.add(at(cyl(.2,.22,.16,28,MT.plastic()),0,0,.06,Math.PI/2));
 parts.push(part('Raménko',r,[0,0,0],[.9,.1,.07]));
 const l=new THREE.Group();l.add(at(box(2.1,.05,.06,MT.dark()),0,0,0));l.add(at(M3(ex([[-1.05,0],[1.05,0],[1.05,-.11],[-1.05,-.11]],.012,0),MT.rubber()),0,-.02,-.006));l.add(at(box(.24,.1,.1,MT.plastic()),0,.04,.02));l.position.set(1.8,-.02,.09);l.rotation.z=-.1;
 parts.push(part('Stírací lišta (cca 360 mm)',l,[0,-.7,.2],[1.8,-.02,.15]));
 const k=at(cyl(.15,.17,.1,24,MT.plastic()),0,0,.2,Math.PI/2);parts.push(part('Krytka matice',G(k),[0,0,.7],[0,.15,.25]));
 const m=at(cyl(.09,.09,.08,6,MT.steel()),0,0,.12,Math.PI/2);parts.push(part('Matice',G(m),[0,0,.35],[.09,0,.14]));
 const t=new THREE.Group();t.add(at(cyl(.035,.035,.14,10,MT.rubber()),.5,.14,.05));t.add(tube([[.5,.14,.05],[.3,.2,-.1],[0,.2,-.4]],.02,MT.rubber()));parts.push(part('Tryska ostřikovače',t,[0,.5,0],[.5,.22,.05]));return parts}
/* žhavicí svíčka se snímačem tlaku: delší tělo s elektronikou a konektorem */
function bGlowSensor(){const parts=[];
 const s=new THREE.Group();s.add(at(cyl(.2,.2,.5,24,MT.dark()),0,1.15,0));s.add(at(cyl(.15,.15,.2,6,MT.steel()),0,.8,0));s.add(at(cyl(.11,.11,.9,20,MT.steel()),0,.25,0));
 for(let i=0;i<6;i++){const z=M3(new THREE.TorusGeometry(.11,.012,6,20),MT.steel());z.rotation.x=Math.PI/2;z.position.y=.5-i*.07;s.add(z)}
 s.add(at(cyl(.07,.07,.8,16,MT.ss()),0,-.6,0));s.add(at(cyl(.055,.03,.35,16,MX.orange()),0,-1.17,0));
 parts.push(part('Žhavicí svíčka se snímačem',s,[0,0,0],[.2,1.1,0]));
 const k=new THREE.Group();k.add(at(M3(new THREE.ExtrudeGeometry(rrect(.44,.34,.06),{depth:.4,bevelEnabled:false}),MT.plastic()),0,1.75,-.2,Math.PI/2));k.add(tube([[0,1.85,0],[.1,2.2,0],[.6,2.4,.1],[1.2,2.3,.2]],.035,MT.rubber()));
 parts.push(part('Konektor (napájení + signál tlaku)',k,[0,.6,0],[.22,1.8,0]));
 const m=M3(new THREE.TorusGeometry(.13,.03,8,24),MT.copper());m.rotation.x=Math.PI/2;m.position.y=.68;parts.push(part('Těsnicí sedlo',G(m),[.8,0,0],[.13,.68,0]));return parts}
Object.assign(B3,{pads:bPads,pins:bPins,caliper:bCaliper,dpfsensor:bDpfSensor,waterpump:bWaterPump,condenser:bCondenser,cargoguard:bCargoGuard,platelight:bPlateLight,stablink:bStabLink,rearwiper:bRearWiper,glowsensor:bGlowSensor});
Object.assign(DRUH,{dpfsen:'dpfsensor',pumpa:'waterpump',kondenzator:'condenser',mrizkufr:'cargoguard',spz:'platelight',stab:'stablink',sterz:'rearwiper',zhaveniS:'glowsensor'});

/* ===== druhá várka: zpřesněné modely podle Octavie III RS (MQB, 2.0 TDI) ===== */
const lathe=(pts,mat,seg)=>M3(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg||40),mat);
const latheZ=(pts,mat,seg)=>M3(zAxis(new THREE.LatheGeometry(pts.map(([r,y])=>new THREE.Vector2(r,y)),seg||40)),mat);
const cz=(r1,r2,h,seg,mat)=>M3(zAxis(new THREE.CylinderGeometry(r1,r2,h,seg||32)),mat);
const dvoj=m=>{m.side=THREE.DoubleSide;return m};
class Spirala extends THREE.Curve{constructor(r0,r1,h,t){super();this.r0=r0;this.r1=r1;this.h=h;this.t=t}
 getPoint(u,o=new THREE.Vector3()){const a=u*Math.PI*2*this.t,r=this.r0+(this.r1-this.r0)*u,y=this.h*(u-.55*Math.sin(2*Math.PI*u)/(2*Math.PI))-this.h/2;return o.set(Math.cos(a)*r,y,Math.sin(a)*r)}}
/* přední vzpěra McPherson: plášť se dole zasouvá do těhlice (svěrný spoj), miska pružiny, držák tyčky stabilizátoru */
function bStrutMQB(){const parts=[];
 const t=new THREE.Group();t.add(at(cyl(.2,.2,1.75,32,MT.dark()),0,-.75,0));t.add(at(cyl(.212,.212,.45,32,MT.iron()),0,-1.4,0));t.add(at(cyl(.15,.2,.08,32,MT.dark()),0,.16,0));
 const miska=new THREE.Group();miska.add(lathe([[.2,-.1],[.3,-.08],[.5,.0],[.62,.02],[.66,.1],[.63,.1],[.6,.05],[.5,.03],[.2,.03]],dvoj(MT.dark()),48));at(miska,.05,-.3,0,0,0,-.09);t.add(miska);
 t.add(at(box(.16,.36,.07,MT.dark()),.27,-.78,0));t.add(at(M3(new THREE.TorusGeometry(.065,.028,8,20),MT.steel()),.3,-.78,.04));
 t.add(at(box(.05,.14,.24,MT.dark()),-.23,-1.0,0));
 t.add(at(cyl(.055,.055,1.3,16,MT.ss()),0,.82,0));t.add(at(cyl(.04,.04,.2,12,MT.steel()),0,1.56,0));
 parts.push(part('Tlumič (plášť a pístnice)',t,[0,0,0],[.2,-1.2,0]));
 const pr=M3(new THREE.TubeGeometry(new Spirala(.5,.42,1.5,5.2),420,.06,10),new THREE.MeshStandardMaterial({color:0x2c2e33,metalness:.6,roughness:.45}));pr.position.set(.03,.5,0);
 parts.push(part('Pružina',G(pr),[1.35,0,0],[.5,.3,0]));
 const mech=[];for(let i=0;i<=14;i++)mech.push([i%2?.2:.26,.2+i*.05]);
 const dor=new THREE.Group();dor.add(lathe(mech,dvoj(MT.rubber()),32));const pu=new THREE.MeshStandardMaterial({color:0xd8b86a,metalness:0,roughness:.9});[0,1,2].forEach(i=>dor.add(at(cyl(.11+i*.012,.15+i*.012,.11,24,pu),0,1.2-i*.11,0)));
 parts.push(part('Prachovka a doraz',dor,[-1.1,.15,0],[-.2,.6,0]));
 const loz=new THREE.Group();loz.add(M3(zAxis(ring(.46,.3,[],.08,48)).rotateX(Math.PI),MT.plastic()));loz.add(at(M3(new THREE.TorusGeometry(.38,.03,8,40),MT.steel()),0,.0,0,Math.PI/2));loz.position.y=1.32;
 parts.push(part('Axiální ložisko',loz,[0,.5,0],[.46,1.3,0]));
 const ul=new THREE.Group();ul.add(lathe([[.1,0],[.5,0],[.52,.05],[.44,.1],[.3,.28],[.12,.3],[.1,.3]],MT.rubber(),48));ul.add(at(cyl(.56,.56,.035,48,MT.steel()),0,.1,0));ul.add(at(cyl(.11,.11,.34,24,MT.steel()),0,.16,0));
 for(let i=0;i<3;i++){const a=i/3*Math.PI*2+.5;ul.add(at(cyl(.05,.05,.07,6,MT.steel()),Math.cos(a)*.46,.15,Math.sin(a)*.46))}ul.position.y=1.45;
 parts.push(part('Horní uložení',ul,[0,1.05,0],[.56,1.55,0]));
 const mat=G(at(cyl(.09,.09,.09,6,MT.steel()),0,1.83,0),at(cyl(.11,.11,.025,20,MT.steel()),0,1.78,0));
 parts.push(part('Matice pístnice',mat,[0,1.6,0],[.09,1.83,0]));return parts}
/* přední spodní rameno MQB: lisovaný plech, vpředu vodorovné pouzdro, vzadu velké svislé, kulový čep na třech šroubech */
function bArmMQB(){const parts=[];const s=new THREE.Shape();
 s.moveTo(1.58,.3);s.quadraticCurveTo(.3,.56,-.95,.56);s.quadraticCurveTo(-1.22,.5,-1.2,.15);s.quadraticCurveTo(-1.12,-.5,-1.3,-.95);s.quadraticCurveTo(-1.38,-1.55,-.85,-1.55);s.quadraticCurveTo(-.42,-1.52,-.4,-1.1);s.quadraticCurveTo(-.3,-.4,.5,-.22);s.quadraticCurveTo(1.2,-.18,1.58,-.3);s.closePath();
 const obrys=s.getPoints(14);
 s.holes.push(circlePath(-.85,-1.1,.3,true));const el=new THREE.Path();el.absellipse(-.62,-.05,.3,.2,0,Math.PI*2,true,.5);s.holes.push(el);
 const sr=[[1.16,.13],[1.16,-.13],[1.42,0]];sr.forEach(([x,y])=>s.holes.push(circlePath(x,y,.045,true)));
 const lak=()=>new THREE.MeshStandardMaterial({color:0x26282c,metalness:.55,roughness:.5});
 const ram=new THREE.Group();ram.add(M3(new THREE.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.02,bevelThickness:.02,bevelSegments:2,curveSegments:14}),lak()));
 ram.add(at(tube(obrys.map(p=>[p.x*.985,p.y*.985,0]),.045,lak(),true),0,0,-.03));
 ram.add(at(M3(ring(.36,.3,[],.3,48),lak()),-.85,-1.1,-.12));
 ram.add(at(cyl(.21,.21,.44,32,lak()),-1.13,.36,.03));
 parts.push(part('Rameno (lisovaný plech)',ram,[0,0,0],[.3,.3,.09]));
 const pp=new THREE.Group();pp.add(cyl(.165,.165,.5,28,MT.rubber()));pp.add(cyl(.085,.085,.6,20,MT.steel()));pp.position.set(-1.13,.36,.03);
 parts.push(part('Přední silentblok',pp,[-.75,.45,0],[-1.13,.66,.03]));
 const zp=new THREE.Group();zp.add(cz(.3,.3,.34,40,MT.alu()));zp.add(cz(.25,.25,.38,40,MT.rubber()));zp.add(cz(.1,.1,.46,24,MT.steel()));[0,1,2,3].forEach(i=>{const a=i*Math.PI/2+.8;zp.add(at(cz(.045,.045,.4,12,new THREE.MeshStandardMaterial({color:0x050506,roughness:1})),Math.cos(a)*.17,Math.sin(a)*.17,0))});zp.position.set(-.85,-1.1,.03);
 parts.push(part('Zadní silentblok',zp,[-.35,-.35,.95],[-.6,-1.1,.2]));
 const kc=new THREE.Group();kc.add(at(M3(exS([[1.02,.24],[1.3,.2],[1.56,.0],[1.3,-.2],[1.02,-.24]],.06,sr.map(([x,y])=>{const o=[];for(let i=0;i<10;i++){const a=-i/10*Math.PI*2;o.push([x+Math.cos(a)*.045,y+Math.sin(a)*.045])}return o}),.012),MT.steel()),0,0,-.11));
 kc.add(at(cz(.17,.14,.2,28,MT.steel()),1.74,0,-.04));kc.add(at(box(.3,.26,.06,MT.steel()),1.6,0,-.08));
 kc.add(at(latheZ([[.15,0],[.17,.05],[.12,.12],[.07,.16]],MT.rubber(),28),1.74,0,.06));
 kc.add(at(cz(.045,.06,.2,16,MT.ss()),1.74,0,.3));kc.add(at(cz(.04,.04,.14,12,MT.steel()),1.74,0,.46));
 parts.push(part('Kulový čep',kc,[.55,0,.6],[1.74,.1,.4]));
 const sg=new THREE.Group();sr.forEach(([x,y])=>{sg.add(at(cz(.075,.075,.06,6,MT.steel()),x,y,.13));sg.add(at(cz(.04,.04,.3,12,MT.steel()),x,y,0))});
 parts.push(part('Šrouby čepu (3×)',sg,[.2,.2,1.35],[1.16,.2,.16]));return parts}
/* alternátor: dvě hliníková víka s oky, svazek statoru, volnoběžná řemenice, zadní kryt s regulátorem */
function okna(g,n,r,z,sklon,mat){for(let i=0;i<n;i++){const a=i/n*Math.PI*2,b=box(.2,.085,.05,mat);b.position.set(Math.cos(a)*r,Math.sin(a)*r,z);b.rotation.set(0,0,a);b.rotateY(sklon);g.add(b)}}
function oko(x,y,z,len,mat){const g=new THREE.Group(),d=Math.hypot(x,y),L=d-.6,rc=.5+L/2;g.add(at(M3(ring(.15,.065,[],len,24),mat),x,y,0));g.add(at(box(L,.26,len,mat),x/d*rc,y/d*rc,len/2,0,0,Math.atan2(y,x)));g.position.z=z-len;return g}
function bAlternatorMQB(){const parts=[];const tma=new THREE.MeshStandardMaterial({color:0x08080a,roughness:1});
 const pv=new THREE.Group();pv.add(latheZ([[.2,.3],[.3,.3],[.56,.14],[.64,.04],[.64,-.18],[.6,-.18]],dvoj(MT.alu()),56));okna(pv,10,.47,.215,-.55,tma);pv.add(oko(0,.82,.06,.24,MT.alu()));pv.add(oko(.25,-.8,.06,.24,MT.alu()));pv.position.z=.33;
 parts.push(part('Přední víko s oky',pv,[0,0,.55],[.45,.45,.55]));
 const st=new THREE.Group();st.add(cz(.615,.615,.3,56,MT.iron()));for(let i=0;i<7;i++)st.add(at(M3(new THREE.TorusGeometry(.617,.006,4,56),MT.dark()),0,0,-.13+i*.043));st.add(cz(.5,.5,.34,40,MT.copper()));
 for(let i=0;i<4;i++){const a=i/4*Math.PI*2+.8;st.add(at(cz(.028,.028,.95,10,MT.steel()),Math.cos(a)*.665,Math.sin(a)*.665,-.02));st.add(at(cz(.05,.05,.04,6,MT.steel()),Math.cos(a)*.665,Math.sin(a)*.665,.46))}
 parts.push(part('Stator (svazek plechů)',st,[0,0,0],[0,.62,0]));
 const zv=new THREE.Group();zv.add(latheZ([[.6,.18],[.64,.18],[.64,-.1],[.58,-.22],[.3,-.26],[.2,-.26]],dvoj(MT.alu()),56));okna(zv,10,.6,-.17,.5,tma);zv.add(oko(.25,-.8,.2,.26,MT.alu()));zv.position.z=-.33;
 parts.push(part('Zadní víko',zv,[0,0,-.5],[.5,.4,-.4]));
 const rm=new THREE.Group();rm.add(cz(.25,.25,.36,36,MT.dark()));for(let i=0;i<7;i++)rm.add(at(M3(new THREE.TorusGeometry(.262,.018,6,36),MT.dark()),0,0,-.15+i*.05));rm.add(at(cz(.17,.19,.05,28,MT.plastic()),0,0,.2));rm.add(at(cz(.07,.07,.3,16,MT.steel()),0,0,-.3));rm.position.z=.86;
 parts.push(part('Volnoběžná řemenice (6 drážek)',rm,[0,0,1.25],[0,.27,.86]));
 const kr=new THREE.Group();kr.add(latheZ([[0,-.2],[.42,-.2],[.56,-.14],[.58,.0],[.56,.0]],dvoj(MT.plastic()),48));kr.add(at(box(.34,.22,.14,MT.plastic()),-.3,-.42,-.08,0,0,.6));kr.position.z=-.62;
 parts.push(part('Kryt s regulátorem a usměrňovačem',kr,[0,0,-1.15],[0,.5,-.7]));
 const sv=new THREE.Group();sv.add(at(cz(.035,.035,.24,12,MT.copper()),.34,.3,-.9));sv.add(at(cz(.07,.07,.05,6,MT.steel()),.34,.3,-.86));sv.add(at(box(.24,.16,.2,new THREE.MeshStandardMaterial({color:0x33363b,roughness:.6})),-.36,.26,-.9));
 parts.push(part('Svorka B+ a konektor',sv,[.3,.5,-1.5],[.34,.36,-.98]));return parts}
/* startér s planetovou převodovkou: motor, převod, čelo s přírubou, pastorek, solenoid nahoře */
function bStarterMQB(){const parts=[];
 const mo=new THREE.Group();mo.add(cz(.4,.4,.95,40,MT.dark()));mo.add(at(cz(.36,.41,.12,40,MT.alu()),0,0,-.53));mo.add(at(cz(.12,.12,.06,20,MT.alu()),0,0,-.61));
 [-1,1].forEach(k=>{mo.add(at(cz(.022,.022,1.2,8,MT.steel()),k*.3,-.3,-.02));mo.add(at(cz(.04,.04,.04,6,MT.steel()),k*.3,-.3,-.61))});mo.position.z=-.55;
 parts.push(part('Elektromotor',mo,[0,0,-.7],[.4,0,-.6]));
 const pr=new THREE.Group();pr.add(cz(.42,.42,.2,40,MT.iron()));pr.add(at(M3(gear(.2,12,.1,0),MT.steel()),0,0,.1));pr.position.z=.05;
 parts.push(part('Planetová převodovka',pr,[0,0,-.1],[0,-.42,.05]));
 const ce=new THREE.Group();const R=.47;const pf=[];for(let i=0;i<=24;i++){const a=-.9+i/24*(Math.PI+1.8);pf.push([Math.cos(a)*R,Math.sin(a)*R])}
 const pl=[[-.95,-.25],[-.7,-.52],[.0,-.6],[.7,-.52],[.95,-.25],[.9,.1],[.45,.5],[.3,1.0],[-.3,1.0],[-.45,.5],[-.9,.1]];const kr=(x,y,r)=>{const o=[];for(let i=0;i<14;i++){const a=-i/14*Math.PI*2;o.push([x+Math.cos(a)*r,y+Math.sin(a)*r])}return o};
 ce.add(at(M3(exS(pl,.1,[kr(-.76,-.18,.075),kr(.76,-.18,.075),kr(0,0,.3),kr(0,.62,.2)],.02),MT.alu()),0,0,.2));
 ce.add(at(M3(zAxis(new THREE.CylinderGeometry(.4,.44,.55,40,1,true,.9,Math.PI*2-1.8)),dvoj(MT.alu())),0,0,.6));ce.add(at(cz(.2,.3,.16,28,MT.alu()),0,0,.95));ce.add(at(cz(.14,.14,.1,24,MT.alu()),0,0,1.07));
 parts.push(part('Čelo s přírubou',ce,[0,0,.45],[.76,-.1,.32]));
 const pa=new THREE.Group();pa.add(at(M3(gear(.17,10,.22,0),MT.steel()),0,0,.62));pa.add(at(cz(.22,.22,.2,28,MT.iron()),0,0,.48));pa.add(at(cz(.06,.06,.75,14,MT.ss()),0,0,.7));
 parts.push(part('Pastorek s volnoběžkou',pa,[0,-.95,.45],[.17,-.1,.75]));
 const so=new THREE.Group();so.add(cz(.23,.23,.72,32,new THREE.MeshStandardMaterial({color:0xb9b28f,metalness:.8,roughness:.4})));so.add(at(cz(.21,.23,.12,32,MT.plastic()),0,0,-.42));so.add(at(cz(.25,.25,.05,32,MT.alu()),0,0,.38));so.position.set(0,.64,-.15);
 parts.push(part('Solenoid (spínač)',so,[0,.75,-.3],[.23,.7,-.15]));
 const sv=new THREE.Group();[-.1,.1].forEach(x=>{sv.add(at(cz(.035,.035,.18,12,MT.copper()),x,.66,-.7));sv.add(at(cz(.06,.06,.04,6,MT.copper()),x,.66,-.68))});sv.add(at(box(.05,.1,.14,MT.brass?MX.brass():MT.copper()),0,.84,-.66));
 sv.add(tube([[.1,.66,-.76],[.14,.5,-.86],[.2,.3,-.9],[.3,.12,-.86]],.03,MT.copper()));
 parts.push(part('Svorky 30 a 50',sv,[.2,1.1,-.9],[0,.86,-.72]));return parts}
/* kompresor klimatizace: hlavy a blok stažené šrouby, tři oka, řemenice s unášečem, regulační ventil, příruba potrubí */
function bCompressorMQB(){const parts=[];
 const te=new THREE.Group();te.add(cz(.52,.52,.8,48,MT.alu()));te.add(at(cz(.57,.57,.22,48,MT.alu()),0,0,.5));te.add(at(latheZ([[0,-.3],[.44,-.3],[.57,-.2],[.57,.0],[.52,.0]],dvoj(MT.alu()),48),0,0,-.4));
 for(let i=0;i<6;i++){const a=i/6*Math.PI*2+.26;te.add(at(cz(.03,.03,1.3,8,MT.steel()),Math.cos(a)*.49,Math.sin(a)*.49,-.02));te.add(at(cz(.055,.055,.05,6,MT.steel()),Math.cos(a)*.49,Math.sin(a)*.49,.63))}
 [[-.62,.42],[.62,.42],[-.25,-.72]].forEach(([x,y])=>{te.add(oko(x,y,.61,.22,MT.alu()));te.add(oko(x,y,-.38,.22,MT.alu()))});
 te.add(at(box(.5,.14,.42,MT.alu()),0,.56,-.4));
 parts.push(part('Těleso kompresoru',te,[0,0,0],[.5,-.2,0]));
 const re=new THREE.Group();re.add(M3(ring(.6,.4,[],.3,56).translate(0,0,-.15),MT.dark()));for(let i=0;i<7;i++)re.add(at(M3(new THREE.TorusGeometry(.607,.018,6,56),MT.dark()),0,0,-.13+i*.043));re.add(at(cz(.4,.4,.06,40,MT.iron()),0,0,.05));re.position.z=.83;
 parts.push(part('Řemenice (6 drážek)',re,[0,0,.75],[0,.62,.83]));
 const un=new THREE.Group();un.add(cz(.36,.36,.04,40,MT.steel()));for(let i=0;i<3;i++){const a=i/3*Math.PI*2;un.add(at(cz(.07,.07,.08,16,MT.rubber()),Math.cos(a)*.24,Math.sin(a)*.24,0))}un.add(at(cz(.09,.09,.1,6,MT.steel()),0,0,.05));un.position.z=1.02;
 parts.push(part('Unášeč s ochranou proti přetížení',un,[0,0,1.45],[.3,.2,1.04]));
 const ve=new THREE.Group();ve.add(at(cz(.11,.11,.3,20,MT.steel()),.3,-.3,-.82));ve.add(at(box(.2,.16,.2,MT.plastic()),.3,-.3,-1.04));
 parts.push(part('Regulační ventil',ve,[.4,-.4,-.75],[.3,-.2,-1.0]));
 const pp=new THREE.Group();pp.add(at(box(.56,.1,.3,MT.alu()),0,.68,-.4));pp.add(at(cyl(.11,.11,.16,20,MT.alu()),-.14,.8,-.4));pp.add(at(cyl(.075,.075,.16,20,MT.alu()),.16,.8,-.4));pp.add(at(cyl(.035,.035,.1,6,MT.steel()),.02,.76,-.28));
 [[-.14,.12,0xe0b23a],[.16,.085,0xc23a3a]].forEach(([x,r,c])=>pp.add(at(cyl(r,r,.05,20,new THREE.MeshStandardMaterial({color:c,roughness:.6})),x,.9,-.4)));
 parts.push(part('Příruba sání a výtlaku',pp,[0,.75,0],[0,.9,-.4]));return parts}
/* autobaterie AGM v rozměru 278 × 175 × 190 mm: víko se zapuštěnými póly na jedné straně, patky pro upnutí, madla */
function bBatteryAGM(){const parts=[];const W=2.78,H=1.9,D=1.75;
 const[c,x]=cvs(1024,512);x.fillStyle='#17191c';x.fillRect(0,0,1024,512);x.fillStyle='#d9dde2';x.fillRect(60,90,904,300);x.fillStyle='#111';x.textAlign='left';x.font='800 150px Arial,Helvetica,sans-serif';x.fillText('AGM',100,250);x.font='700 64px Arial,Helvetica,sans-serif';x.fillText('68 Ah · 380 A',480,180);x.font='600 46px Arial,Helvetica,sans-serif';x.fillText('12 V · Start-Stop',480,250);x.fillStyle='#ff5500';x.fillRect(100,300,824,22);
 const tx=new THREE.CanvasTexture(c);tx.colorSpace=THREE.SRGBColorSpace;const pl=()=>new THREE.MeshStandardMaterial({color:0x17191c,metalness:0,roughness:.55});
 const b=new THREE.Group();b.add(M3(new THREE.BoxGeometry(W,H-.3,D),[pl(),pl(),pl(),pl(),new THREE.MeshStandardMaterial({map:tx,roughness:.55}),pl()]));
 b.add(at(box(W+.04,.1,D+.14,pl()),0,-(H-.3)/2+.05,0));
 const vi=new THREE.Group();vi.add(box(W+.03,.2,D+.03,pl()));vi.add(at(box(W-.9,.12,D-.5,pl()),0,.14,-.2));[-1,1].forEach(k=>vi.add(at(box(.5,.04,.3,new THREE.MeshStandardMaterial({color:0x08080a,roughness:1})),k*(W/2-.36),.101,D/2-.3)));
 [-1,1].forEach(k=>vi.add(at(tube([[-.45,0,0],[-.45,.04,.1],[.45,.04,.1],[.45,0,0]],.03,MT.plastic()),k*.0,.22,k*(D/2-.42)-.2+(k>0?.0:.0))));vi.position.y=(H-.3)/2+.1;b.add(vi);
 b.add(at(cz(.035,.035,.06,12,MT.plastic()),-W/2-.02,(H-.3)/2+.08,-.2,0,Math.PI/2));
 parts.push(part('Akumulátor AGM 68 Ah',b,[0,0,0],[.9,.2,D/2]));
 const olovo=()=>new THREE.MeshStandardMaterial({color:0x8d9095,metalness:.65,roughness:.45});const po=new THREE.Group();[[-1,.085,.095],[1,.095,.105]].forEach(([k,r1,r2])=>po.add(at(cyl(r1,r2,.2,20,olovo()),k*(W/2-.36),H/2+.13,D/2-.3)));
 parts.push(part('Póly (plus vpravo, silnější)',po,[0,.55,0],[W/2-.36,H/2+.25,D/2-.3]));
 const kp=at(box(.44,.22,.3,new THREE.MeshStandardMaterial({color:0xc4121b,roughness:.5})),W/2-.36,H/2+.16,D/2-.3);
 parts.push(part('Krytka plus pólu',G(kp),[.35,1.1,.3],[W/2-.3,H/2+.28,D/2-.2]));return parts}
/* přední plastový podběh: skořepina podle oblouku blatníku, lem k hraně blatníku, šrouby a příchytky */
function bArchMQB(){const parts=[];const NU=64,NV=[[-.5,-.24],[-.46,-.05],[-.3,0],[0,.015],[.34,0],[.42,.0],[.45,.05],[.45,.16]];
 const pos=[],idx=[];const bod=u=>{const a=(-28+u*236)*Math.PI/180;let R=1;const k=Math.max(0,(u-.78)/.22);R+=.22*k*k;const f=Math.max(0,(.1-u)/.1);R+=.1*f*f;return[a,R]};
 for(let i=0;i<=NU;i++){const[a,R]=bod(i/NU);NV.forEach(([z,dr])=>{const r=R+dr;pos.push(Math.cos(a)*r,Math.sin(a)*r,z)})}
 const n=NV.length;for(let i=0;i<NU;i++)for(let j=0;j<n-1;j++){const p=i*n+j;idx.push(p,p+n,p+1,p+1,p+n,p+n+1)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();
 const pm=()=>new THREE.MeshStandardMaterial({color:0x2c2e32,metalness:0,roughness:.9,side:THREE.DoubleSide});
 const sk=new THREE.Group();sk.add(M3(g,pm()));
 [-.2,.15].forEach(z=>{const pts=[];for(let i=4;i<=NU-4;i+=2){const[a,R]=bod(i/NU);pts.push([Math.cos(a)*(R-.012),Math.sin(a)*(R-.012),z])}sk.add(tube(pts,.025,pm()))});
 const[a0,R0]=bod(0);sk.add(at(box(.5,.03,.9,pm()),Math.cos(a0)*R0+.2,Math.sin(a0)*R0-.05,-.02,0,0,-.5));
 const[a1,R1]=bod(1);sk.add(at(box(.03,.5,.92,pm()),Math.cos(a1)*R1-.02,Math.sin(a1)*R1-.2,-.02,0,0,.12));
 parts.push(part('Podběh (plast)',sk,[0,0,0],[0,1.02,0]));
 const sr=new THREE.Group();[.08,.26,.44,.62,.8,.95].forEach(u=>{const[a,R]=bod(u);const x=Math.cos(a)*(R+.11),y=Math.sin(a)*(R+.11);sr.add(at(cz(.07,.07,.015,20,MT.steel()),x,y,.46));sr.add(at(cz(.04,.04,.04,6,MT.dark()),x,y,.485))});
 parts.push(part('Šrouby Torx na hraně blatníku',sr,[0,0,.8],[Math.cos(bod(.44)[0])*1.11,Math.sin(bod(.44)[0])*1.11,.5]));
 const pc=new THREE.Group();[.2,.5,.72].forEach(u=>{const[a,R]=bod(u);const r=R-.24;pc.add(at(cz(.07,.07,.02,20,MT.plastic()),Math.cos(a)*r,Math.sin(a)*r,-.52));pc.add(at(cz(.03,.02,.12,10,MT.plastic()),Math.cos(a)*r,Math.sin(a)*r,-.58))});
 parts.push(part('Rozpěrné příchytky',pc,[0,0,-.75],[Math.cos(bod(.5)[0])*.76,Math.sin(bod(.5)[0])*.76,-.55]));return parts}
Object.assign(B3,{strut:bStrutMQB,arm:bArmMQB,alternator:bAlternatorMQB,starter:bStarterMQB,compressor:bCompressorMQB,battery:bBatteryAGM,arch:bArchMQB});

/* ===== skupina 2 podle ETKA: olej (115-060), rozvody (109-070), drážkový řemen (903-055), vodní pumpa a termostat (121-005),
   žhavicí svíčky (905-010), vzduchový (129-040), palivový (127-000/010) a kabinový filtr (820-010).
   1 jednotka = 100 mm, c = číslo pozice v ETKA. Díly bez n jsou jen okolí (bez čísla). ===== */
function sada(){const parts=[];const P=(c,n,g,ex,pin)=>{pin=pin||[0,0,0];const q=part(n,g,ex,[g.position.x+pin[0],g.position.y+pin[1],g.position.z+pin[2]]);if(c)q.c=c;parts.push(q);return q};return{parts,P}}
const poradi=ps=>ps.sort((a,b)=>(parseInt(a.c)||999)-(parseInt(b.c)||999)||String(a.c||'').localeCompare(String(b.c||'')));
const MG={
 hlinik:()=>new THREE.MeshStandardMaterial({color:0xbcc0c5,metalness:.55,roughness:.5,bumpMap:texLitina(),bumpScale:.5,side:THREE.DoubleSide}),
 chladic:()=>new THREE.MeshStandardMaterial({color:0xd3d6da,metalness:.8,roughness:.28}),
 sint:()=>new THREE.MeshStandardMaterial({color:0x7b8088,metalness:.72,roughness:.42,side:THREE.DoubleSide}),
 lesk:()=>new THREE.MeshStandardMaterial({color:0xdadde1,metalness:.95,roughness:.14,side:THREE.DoubleSide}),
 plast:(c)=>new THREE.MeshStandardMaterial({color:c||0x232528,metalness:0,roughness:.7,bumpMap:texLitina(),bumpScale:.25,side:THREE.DoubleSide}),
 papir:()=>new THREE.MeshStandardMaterial({color:0xe6d9b8,metalness:0,roughness:.92,side:THREE.DoubleSide,flatShading:true}),
 uhlik:()=>new THREE.MeshStandardMaterial({color:0x3b3d41,metalness:0,roughness:.95,side:THREE.DoubleSide,flatShading:true}),
 bila:()=>new THREE.MeshStandardMaterial({color:0xf0eee8,metalness:0,roughness:1,side:THREE.DoubleSide}),
 pas:()=>new THREE.MeshStandardMaterial({color:0x1f2023,metalness:0,roughness:.8}),
 hadice:()=>new THREE.MeshStandardMaterial({color:0x1a1b1d,metalness:0,roughness:.85,bumpMap:texLitina(),bumpScale:1.4}),
 mosaz:()=>new THREE.MeshStandardMaterial({color:0xc9a55a,metalness:.85,roughness:.32}),
 zhav:()=>new THREE.MeshStandardMaterial({color:0x8d8a86,metalness:.8,roughness:.38})
};
const latheD=(pts,mat,seg)=>{const m=lathe(pts,mat,seg);m.material.side=THREE.DoubleSide;return m};
const okr=(R,r,mat)=>M3(new THREE.TorusGeometry(R,r,10,Math.max(24,R*160|0)),mat||MB.guma());
/* plochý skládaný filtr: šířka W (x), délka L (z, směr sklad), výška H (y), N sklad */
function skladany(W,L,H,N,mat){const pos=[],idx=[];for(let i=0;i<=N*2;i++){const x=-W/2+i*W/(N*2),y=i%2?H/2:-H/2;pos.push(x,y,-L/2,x,y,L/2)}
 for(let i=0;i<N*2;i++){const a=i*2;idx.push(a,a+1,a+2,a+1,a+3,a+2)}
 const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setIndex(idx);g.computeVertexNormals();return M3(g,mat)}
/* válcová skládaná vložka (osa Y) s čely a středovou trubkou */
function hvezda(r0,r1,N,h,mat){const s=new THREE.Shape();for(let i=0;i<=N*2;i++){const a=i/(N*2)*Math.PI*2,r=i%2?r0:r1,x=Math.cos(a)*r,y=Math.sin(a)*r;i?s.lineTo(x,y):s.moveTo(x,y)}
 s.holes.push(circlePath(0,0,r0*.86,true));const g=new THREE.ExtrudeGeometry(s,{depth:h,bevelEnabled:false,curveSegments:6});g.translate(0,0,-h/2);g.rotateX(Math.PI/2);return M3(g,mat)}
function vlozka(r0,r1,h,N,cela){const g=new THREE.Group();g.add(hvezda(r0,r1,N,h,MG.papir()));
 [[h/2,.026],[-h/2-.026,.026]].forEach(([y,d])=>{const k=M3(exZ(vysec(r0*.78,r1+.012,0,Math.PI*2),d,0,56).rotateX(-Math.PI/2),cela||MG.plast(0x2b2d31));k.position.y=y;g.add(k)});
 const tr=M3(new THREE.CylinderGeometry(r0*.84,r0*.84,h,32,1,true),MG.plast(0x34363a));g.add(tr);return g}
/* dráha řemene: K = kola v pořadí proti směru hodin, s = +1 kolo uvnitř smyčky, s = -1 kladka na rubu; t = tloušťka řemene */
function pasDraha(K,t){const k=K.map(q=>({...q,r:q.r+(q.s<0?t:0)})),n=k.length,T=[],pts=[];
 for(let i=0;i<n;i++){const A=k[i],B=k[(i+1)%n],r1=A.s*A.r,r2=B.s*B.r,dx=B.x-A.x,dy=B.y-A.y,L=Math.hypot(dx,dy),ux=dx/L,uy=dy/L,c=(r1-r2)/L,s=-Math.sqrt(Math.max(0,1-c*c)),nx=c*ux-s*uy,ny=c*uy+s*ux;
  T.push([[A.x+r1*nx,A.y+r1*ny],[B.x+r2*nx,B.y+r2*ny]])}
 const add=(x,y)=>{const l=pts[pts.length-1];if(!l||Math.hypot(l.x-x,l.y-y)>1e-3)pts.push(V3(x,y,0))};
 for(let i=0;i<n;i++){const q=k[i],pi=T[(i+n-1)%n][1],po=T[i][0];let a0=Math.atan2(pi[1]-q.y,pi[0]-q.x),a1=Math.atan2(po[1]-q.y,po[0]-q.x);
  if(q.s>0)while(a1<a0)a1+=Math.PI*2;else while(a1>a0)a1-=Math.PI*2;const m=Math.max(2,Math.ceil(Math.abs(a1-a0)*q.r/.02));
  for(let j=0;j<=m;j++){const a=a0+(a1-a0)*j/m;add(q.x+q.r*Math.cos(a),q.y+q.r*Math.sin(a))}
  const[p0,p1]=T[i],L=Math.hypot(p1[0]-p0[0],p1[1]-p0[1]),m2=Math.max(1,Math.ceil(L/.06));for(let j=1;j<m2;j++)add(p0[0]+(p1[0]-p0[0])*j/m2,p0[1]+(p1[1]-p0[1])*j/m2)}
 if(pts.length>2&&pts[0].distanceTo(pts[pts.length-1])<1e-3)pts.pop();
 return new THREE.CatmullRomCurve3(pts,true,'centripetal')}
/* profil řemene: x = šířka (osa Z scény), y > 0 = dovnitř smyčky (ke kolům) */
const pasMesh=(cur,prof,mat)=>M3(new THREE.ExtrudeGeometry(shapeXY(prof),{steps:Math.ceil(cur.getLength()/.015),bevelEnabled:false,extrudePath:cur}),mat);
function zuby(cur,rozteč,W,mat){const s=shapeXY([[-.027,-.002],[.027,-.002],[.017,.03],[-.017,.03]]),geo=new THREE.ExtrudeGeometry(s,{depth:W,bevelEnabled:false}).translate(0,0,-W/2);
 const L=cur.getLength(),N=Math.round(L/rozteč),d=new THREE.Object3D(),a=[];   // sloučeno do jedné geometrie (schéma kreslí hrany správně)
 for(let i=0;i<N;i++){const u=i/N,p=cur.getPointAt(u),t=cur.getTangentAt(u);d.position.copy(p);d.rotation.set(0,0,Math.atan2(t.y,t.x));d.updateMatrix();a.push(geo.clone().applyMatrix4(d.matrix))}
 return M3(mergeGeometries(a),mat)}
function profilPV(W,T,n,h){const p=[[-W/2,-T],[W/2,-T],[W/2,0]],d=W/n;for(let i=n-1;i>=0;i--){const xa=-W/2+i*d;p.push([xa+d*.82,0],[xa+d*.5,h],[xa+d*.18,0])}p.push([-W/2,0]);return p}
/* ozubené kolo rozvodů (osa Z): zuby se zaoblenou mezerou, volitelně boční lemy, odlehčovací otvory a náboj */
function kolo(r,z,w,o={}){const s=new THREE.Shape(),N=z*10,dg=o.hloubka||.03;for(let i=0;i<=N;i++){const a=i/N*Math.PI*2,f=(i%10)/10,k=f>.15&&f<.85?Math.sin(Math.PI*(f-.15)/.7):0,rr=r-dg*Math.pow(k,.6),x=Math.cos(a)*rr,y=Math.sin(a)*rr;i?s.lineTo(x,y):s.moveTo(x,y)}
 (o.diry||[]).forEach(([x,y,rh])=>s.holes.push(circlePath(x,y,rh,true)));s.holes.push(circlePath(0,0,o.otvor||r*.16,true));
 const g=new THREE.Group(),mat=o.mat||MG.sint();g.add(M3(exZ(s,w,0,6).translate(0,0,-w/2),mat));
 const lem=o.lem===undefined?2:o.lem;if(lem)[-1,1].forEach(k=>{if(lem===1&&k>0)return;const l=M3(exZ(vysec(r*.62,r+.045,0,Math.PI*2),.014,0,64),MG.lesk());l.position.z=k>0?w/2:-w/2-.014;g.add(l)});
 if(o.naboj){g.add(at(cz(o.naboj,o.naboj,w+.16,40,mat),0,0,.04))}return g}
/* hladká kladka (osa Z): leštěný vnější kroužek s okraji, krytka ložiska, náboj */
function kladka(r,w){const g=new THREE.Group();
 g.add(rotZ([[r*.74,-w/2],[r-.012,-w/2],[r,-w/2+.012],[r+.004,0],[r,w/2-.012],[r-.012,w/2],[r*.74,w/2]],56,MG.lesk()));
 [-1,1].forEach(k=>{const f=M3(exZ(vysec(r*.3,r*.76,0,Math.PI*2),.01,0,48),MG.plast(0x141517));f.position.z=k*(w/2-.02)-.005;g.add(f)});
 g.add(rotZ([[r*.16,-w/2-.03],[r*.3,-w/2-.03],[r*.3,w/2+.02],[r*.16,w/2+.02]],32,MB.zinek()));return g}
/* svorník, matice s přírubou, šroub s vnitřním šestihranem (vše osa +Z, začátek v 0) */
function svornik(L,d){const g=new THREE.Group();g.add(at(cz(d/2,d/2,L,16,MB.zinek(L/d*1.3)),0,0,L/2));g.add(at(cz(d*.42,d*.42,.006,16,MG.lesk()),0,0,L+.003));return g}
function matice(d){const s=new THREE.Shape();for(let i=0;i<6;i++){const a=i/6*Math.PI*2+Math.PI/6;i?s.lineTo(Math.cos(a)*d*.92,Math.sin(a)*d*.92):s.moveTo(Math.cos(a)*d*.92,Math.sin(a)*d*.92)}s.closePath();s.holes.push(circlePath(0,0,d*.5,true));
 const g=new THREE.Group();g.add(M3(exZ(s,d*.8,.004,6),MB.zinek()));g.add(at(M3(exZ(vysec(d*.5,d*1.08,0,Math.PI*2),d*.14,0,32),MB.zinek()),0,0,-d*.14));return g}
function imbus(L,d){const g=new THREE.Group();g.add(at(cz(d*.8,d*.8,d*.7,24,MB.zinek()),0,0,-d*.35));g.add(at(cz(d*.35,d*.35,.004,6,MB.plast()),0,0,-d*.71));g.add(at(cz(d/2,d/2,L,16,MB.zinek(L/d*1.3)),0,0,L/2));return g}
/* pásová spona (osa Y) s ouškem */
function spona(R,w){const g=new THREE.Group(),m=MB.zinek();g.add(M3(new THREE.CylinderGeometry(R,R,w,32,1,true),m));g.children[0].material.side=THREE.DoubleSide;
 g.add(at(box(.05,w*.9,.012,m),R+.02,0,-.012));g.add(at(box(.05,w*.9,.012,m),R+.02,0,.012));return g}
/* vlnovec (osa podél křivky) */
function vlnovec(pts,r,mat,n){const g=new THREE.Group(),c=new THREE.CatmullRomCurve3(pts.map(p=>V3(...p)));g.add(M3(new THREE.TubeGeometry(c,64,r,20,false),mat));
 for(let i=1;i<n;i++){const u=i/n,p=c.getPointAt(u),t=c.getTangentAt(u),tr=okr(r*1.04,r*.11,mat);tr.position.copy(p);tr.lookAt(p.clone().add(t));g.add(tr)}return g}

/* --- 115-060 Držák olejového filtru (CUNA) + výpustný šroub vany 103-045 --- */
function bOilE(){const{parts,P}=sada(),al=MG.hlinik(),PI=Math.PI;
 const t=new THREE.Group();
 t.add(latheD([[.40,.46],[.40,-.12],[.452,-.12],[.476,-.08],[.476,.5]],al,64));
 const blk=M3(exZ(rrect(1.26,.92,.16),.6,.05,8).rotateX(-PI/2),al);blk.position.y=.45;t.add(blk);
 [-.42,-.14,.14,.42].forEach(x=>t.add(at(box(.05,.5,.06,al),x,.78,.52)));
 for(let i=0;i<4;i++){const a=PI/4+i*PI/2;t.add(at(box(.035,.32,.2,al),Math.cos(a)*.52,.32,Math.sin(a)*.52,0,-a,0))}
 const BO=[[-.5,.56],[.5,.56],[-.52,1.0],[.52,1.0],[0,1.04]];
 BO.forEach(([x,y])=>t.add(at(cz(.078,.078,1.1,24,al),x,y,0)));
 const fs=rrect(1.5,.96,.12);BO.forEach(([x,y])=>fs.holes.push(circlePath(x,y-.8,.045,true)));const fl=M3(exZ(fs,.06,.01,8),al);fl.position.set(0,.8,-.6);t.add(fl);
 [-1,1].forEach(k=>{t.add(at(cyl(.085,.085,.34,28,al),k*.78,.72,.06,0,0,PI/2));t.add(at(okr(.088,.014,al),k*.9,.72,.06,0,PI/2,0))});
 t.add(at(cz(.07,.07,.12,6,MB.zinek()),-.3,.6,.58));
 const pl=[];for(let i=0;i<15;i++)pl.push(exZ(rrect(i%2?.97:.95,i%2?.7:.68,.12),.019,0,8).rotateX(-PI/2).translate(.06,1.18+i*.031,0));
 t.add(M3(merge(pl),MG.chladic()));
 t.add(at(M3(exZ(rrect(1.02,.75,.13),.04,.01,8).rotateX(-PI/2),MG.chladic()),.06,1.1,0));
 t.add(at(M3(exZ(rrect(1.0,.73,.13),.045,.01,8).rotateX(-PI/2),MG.chladic()),.06,1.65,0));
 [[-.2,-.15],[.32,.12]].forEach(([x,z])=>t.add(at(cyl(.07,.07,.06,24,MG.chladic()),x+.06,1.72,z)));
 P('1','Těleso filtru s chladičem oleje',t,[0,0,0],[-.62,.9,.42]);
 const v=vlozka(.155,.315,1.1,46);v.position.y=-.13;P('4','Vložka olejového filtru',v,[0,-.77,0],[.32,.2,0]);
 const vk=new THREE.Group(),pm=MG.plast(0x2a2c30);
 vk.add(latheD([[0,-.8],[.37,-.8],[.37,.14],[.395,.14],[.395,-.12],[.44,-.14],[.46,-.18],[.46,-.78],[.43,-.84],[.25,-.86],[.24,-.95],[.2,-.98],[0,-.98]],pm,64));
 for(let i=0;i<16;i++){const a=i/16*PI*2;vk.add(at(box(.03,.5,.04,pm),Math.cos(a)*.465,-.5,Math.sin(a)*.465,0,-a,0))}
 P('2','Víko filtru',vk,[0,-1.99,0],[.46,-.45,0]);
 const or=okr(.41,.022);or.rotation.x=PI/2;or.position.y=-.13;P('2','O-kroužek víka (součást 2)',or,[0,-1.52,0],[.42,0,0]);
 const zt=new THREE.Group();zt.add(at(cyl(.085,.085,.06,6,MG.plast(0x2a2c30)),0,-1.03,0));zt.add(at(cyl(.058,.058,.13,20,MB.zinek(3)),0,-.94,0));zt.add(at(okr(.06,.012),0,-.995,0,PI/2,0,0));
 P('3','Zátka M12×1,5 s těsněním',zt,[0,-2.25,0],[.09,-1.03,0]);
 const s5=new THREE.Group();[-1,1].forEach(k=>s5.add(at(okr(.068,.015),k*.08,0,0)));s5.position.set(.28,.64,-.65);P('5','Těsnění (osmička)',s5,[0,0,-.7],[.15,.06,0]);
 const s6=okr(.05,.014);s6.position.set(-.3,.92,-.65);P('6','Těsnění',s6,[0,0,-.7],[.05,0,0]);
 const sr=new THREE.Group();BO.forEach(([x,y])=>{const b=sroubPrir(1.2,.08);b.rotation.y=PI;b.position.set(x,y,.6);sr.add(b)});P('7','Šroub M8×45 (5×)',sr,[0,0,1.0],[0,1.04,.64]);
 const dp=new THREE.Group();dp.add(at(cyl(.098,.098,.09,6,MB.zinek()),0,-.05,0));dp.add(at(cyl(.11,.11,.015,32,MB.zinek()),0,0,0));dp.add(at(cyl(.07,.07,.22,24,MB.zinek(4)),0,.12,0));dp.add(at(okr(.085,.016),0,.02,0,PI/2,0,0));
 dp.position.set(1.4,-.75,0);P('21','Výpustný šroub vany M14×1,5 s těsněním',dp,[.3,-.3,0],[.1,-.05,0]);
 return poradi(parts)}

/* --- vodní pumpa EA288 (pohon ozubeným řemenem): litý hliník, tři oka, ozubené kolo vpředu --- */
function vodniPumpa(){const g=new THREE.Group(),al=MG.hlinik();
 g.add(rotZ([[.14,.02],[.2,-.02],[.24,-.1],[.38,-.12],[.44,-.18],[.44,-.3],[.5,-.33],[.5,-.42],[.3,-.44],[.18,-.56],[.12,-.6]],56,al));
 [PI2(90),PI2(215),PI2(325)].forEach(a=>{const x=Math.cos(a)*.6,y=Math.sin(a)*.6;g.add(at(cz(.085,.085,.1,24,al),x,y,-.37));g.add(at(box(.2,.13,.08,al),Math.cos(a)*.5,Math.sin(a)*.5,-.37,0,0,a))});
 const k=kolo(.33,22,.26,{lem:1,otvor:.05});g.add(k);g.add(at(cz(.12,.12,.06,32,MB.zinek()),0,0,.16));return g}
const PI2=d=>d/180*Math.PI;

/* --- 109-070 Rozvody (CRMB, CUNA…) --- */
function bTimingE(){const{parts,P}=sada(),PI=Math.PI,W=.26,T=.045;
 const K=[{c:'kl',x:0,y:0,r:.3,s:1},{c:'17',x:.78,y:.75,r:.25,s:-1},{c:'19',x:1.3,y:2.0,r:.455,s:1},{c:'14',x:1.28,y:3.25,r:.3,s:-1},{c:'10',x:.1,y:4.2,r:.61,s:1},{c:'11',x:-.78,y:2.95,r:.33,s:-1},{c:'20',x:-1.0,y:1.35,r:.33,s:1}];
 const kk=c=>K.find(q=>q.c===c);
 const cur=pasDraha(K,T),pg=new THREE.Group(),pm=MG.pas();pg.add(pasMesh(cur,[[-W/2,-T],[W/2,-T],[W/2,0],[-W/2,0]],pm));pg.add(zuby(cur,.0952,W*.98,pm));
 const pp=cur.getPointAt(.62);P('9','Ozubený řemen (145 zubů)',pg,[0,0,.5],[pp.x,pp.y,.14]);
 const kv=kolo(.61,40,W+.02,{lem:1,diry:[0,1,2,3,4,5].map(i=>[Math.cos(i*PI/3+.3)*.38,Math.sin(i*PI/3+.3)*.38,.1]),naboj:.17});
 [0,1,2].forEach(i=>{const a=i*PI*2/3+.8;kv.add(at(cz(.05,.05,.05,6,MB.zinek()),Math.cos(a)*.25,Math.sin(a)*.25,.2))});kv.position.set(.1,4.2,0);P('10','Řemenice vačkového hřídele',kv,[0,0,0],[.45,.35,.18]);
 const kh=kolo(.455,30,W+.02,{naboj:.12});kh.add(at(matice(.14),0,0,.17));kh.position.set(1.3,2.0,0);P('19','Řemenice vysokotlakého čerpadla',kh,[0,0,0],[.3,-.3,.18]);
 const wp=vodniPumpa();wp.position.set(-1.0,1.35,0);P('20','Vodní pumpa',wp,[0,0,0],[-.25,-.2,.16]);
 const kl=kolo(.3,20,W+.02,{otvor:.1});kl.position.set(0,0,0);P(null,null,kl);
 /* 11 napínák: kladka na excentru s ukazatelem, 12 svorník, 13 matice */
 const n=new THREE.Group();n.add(kladka(.33,W));const ex=M3(exZ((()=>{const s=new THREE.Shape();s.absarc(.05,0,.2,0,PI*2,false);return s})(),.03,.005,32),MB.zinek());ex.position.z=-W/2-.05;n.add(ex);
 n.add(at(box(.05,.26,.03,MB.zinek()),.05,-.27,-W/2-.035,0,0,.3));n.position.set(kk('11').x,kk('11').y,0);P('11','Napínací kladka',n,[0,0,.95],[-.2,.25,.15]);
 const s12=svornik(.73,.1);s12.position.set(kk('11').x,kk('11').y,-.45);P('12','Svorník M10×M8×73',s12,[0,0,1.25],[0,0,.73]);
 const m13=matice(.1);m13.position.set(kk('11').x,kk('11').y,.17);P('13','Matice',m13,[0,0,1.85],[.08,0,.05]);
 const v14=kladka(.3,W);v14.position.set(kk('14').x,kk('14').y,0);P('14','Vratná kladka',v14,[0,0,.95],[.22,.2,.15]);
 const s15=svornik(.55,.08);s15.position.set(kk('14').x,kk('14').y,-.3);P('15','Svorník M8×55',s15,[0,0,1.25],[0,0,.55]);
 const m16=matice(.08);m16.position.set(kk('14').x,kk('14').y,.16);P('16','Matice',m16,[0,0,1.85],[.07,0,.05]);
 const v17=kladka(.25,W);v17.position.set(kk('17').x,kk('17').y,0);P('17','Vratná kladka',v17,[0,0,.95],[.18,-.15,.15]);
 const b18=sroubPrir(.35,.08);b18.rotation.y=PI;b18.position.set(kk('17').x,kk('17').y,.2);P('18','Šroub M8×35',b18,[0,0,1.5],[.05,.05,.03]);
 /* kryty: 1 horní, 5 dolní (plast), 1A clona, 2 příchytka, 3 krycí plech, 4 a 6 šrouby */
 const kryt=(O,z,hole)=>{const g=new THREE.Group(),m=MG.plast(0x4a4d53);m.transparent=true;m.opacity=.36;m.depthWrite=false;/* kouřově průhledné, aby byl vidět řemen */const cx=O.reduce((s,p)=>s+p[0],0)/O.length,cy=O.reduce((s,p)=>s+p[1],0)/O.length,I=O.map(([x,y])=>[cx+(x-cx)*.965,cy+(y-cy)*.965]);
  g.add(at(M3(exS(O,.035,hole?[hole]:null,.012),m),0,0,z));g.add(at(M3(exS(O,.42,[I.slice().reverse()],0),m),0,0,z-.42));return g};
 const UO=smoothPts([[-1.3,2.25],[-1.3,3.5],[-.75,4.75],[.1,5.0],[.95,4.78],[1.72,3.55],[1.95,2.45],[1.62,1.98],[.6,2.27],[-.4,2.38]],90);
 const k1=kryt(UO,.33);[[-.2,3.1,.6],[.5,3.6,.5]].forEach(([x,y,l])=>k1.add(at(box(.04,l,.03,MG.plast()),x,y,.38,0,0,.5)));P('1','Kryt rozvodů horní',k1,[-3.7,.3,.5],[-.9,4.1,.37]);
 const krc=[];for(let i=0;i<40;i++){const a=i/40*PI*2;krc.push([Math.cos(a)*.42,Math.sin(a)*.42])}
 const LO=smoothPts([[-1.3,2.2],[-.4,2.33],[.6,2.22],[1.6,1.93],[1.95,1.45],[1.45,.4],[.75,-.36],[0,-.56],[-.78,-.3],[-1.48,.85]],90);
 const k5=kryt(LO,.33,krc.slice().reverse());P('5','Kryt rozvodů dolní',k5,[-3.7,-.4,.5],[1.3,.6,.37]);
 const k1a=new THREE.Group();k1a.add(at(box(.1,.9,.34,MG.plast()),-1.42,3.1,0));P('1A','Clona',k1a,[-4.3,.2,.6],[-1.36,3.3,.17]);
 const b1b=sroubPrir(.12,.06);b1b.rotation.y=-PI/2;b1b.position.set(-1.52,2.8,0);P('1B','Šroub WHT 005 821',b1b,[-4.7,.0,.6],[0,0,0]);
 const k2=new THREE.Group();k2.add(at(box(.18,.06,.1,MG.plast(0x303237)),0,0,0));k2.add(at(M3(new THREE.TorusGeometry(.07,.016,8,20,PI),MG.plast(0x303237)),0,.05,0));k2.position.set(.15,5.05,.2);P('2','Příchytka',k2,[-3.7,.8,.7],[0,.12,0]);
 const k3=new THREE.Group();k3.add(at(M3(exS([[-.25,-.55],[.22,-.55],[.28,.4],[.05,.6],[-.25,.5]],.025,null,.006),MB.plech()),0,0,0));k3.position.set(2.05,3.0,-.35);P('3','Krycí plech',k3,[.8,0,-.4],[0,.3,.03]);
 const b4=sroubPrir(.14,.06);b4.rotation.y=PI;b4.position.set(2.05,3.45,-.28);P('4','Šroub WHT 005 822',b4,[1.0,.2,.2],[0,0,0]);
 const s6=new THREE.Group();[[-1.3,1.0],[.2,-.5],[1.55,.7],[1.75,1.75]].forEach(([x,y])=>{const b=sroubPrir(.12,.06);b.rotation.y=PI;b.position.set(x,y,.42);s6.add(b)});P('6','Šroub krytu (4×)',s6,[-3.7,-.4,1.0],[.2,-.5,.45]);
 return poradi(parts)}

/* --- 903-055 Alternátor a drážkový řemen (CUNA) --- */
function bBeltE(){const{parts,P}=sada(),PI=Math.PI,W=.214,T=.04;
 const K=[{c:'kl',x:0,y:0,r:.78,s:1},{c:'7',x:.55,y:2.7,r:.28,s:1},{c:'9',x:-.2,y:2.55,r:.32,s:-1},{c:'ac',x:-1.5,y:2.0,r:.56,s:1}];
 const cur=pasDraha(K,T),pg=new THREE.Group();pg.add(pasMesh(cur,profilPV(W,T,6,.022),MG.pas()));const pp=cur.getPointAt(.82);
 P('11','Drážkový řemen 6PK 1026',pg,[0,0,.7],[pp.x,pp.y,.12]);
 const drazky=(r,w)=>{const g=new THREE.Group(),pr=[[r*.5,-w/2-.02],[r+.03,-w/2-.02],[r+.03,-w/2]];for(let i=0;i<6;i++){const z0=-w/2+i*w/6;pr.push([r-.022,z0+w/12],[r,z0+w/6])}pr.push([r+.03,w/2],[r+.03,w/2+.02],[r*.5,w/2+.02]);g.add(rotZ(pr,64,MG.sint()));return g};
 const kl=drazky(.78,W);kl.add(at(cz(.6,.6,.12,48,MG.plast(0x18191b)),0,0,-.16));kl.add(rotZ([[.2,-.3],[.6,-.3],[.6,-.24],[.2,-.24]],48,MG.sint()));for(let i=0;i<4;i++){const a=i*PI/2+.4;kl.add(at(cz(.05,.05,.05,6,MB.zinek()),Math.cos(a)*.3,Math.sin(a)*.3,.14))}P(null,null,kl);
 const ac=drazky(.56,W);ac.position.set(-1.5,2.0,0);ac.add(at(cz(.25,.25,.1,32,MG.sint()),0,0,.1));ac.add(at(cz(.6,.6,.7,48,MG.hlinik()),0,0,-.55));P(null,null,ac);
 const alt=new THREE.Group();bAlternatorMQB().forEach(p=>{p.g.position.z+=0;alt.add(p.g)});alt.scale.setScalar(.95);alt.position.set(.55,2.7,-.86*.95);P('7','Alternátor',alt,[0,0,0],[.5,.4,.3]);
 /* 9 napínák: litý držák s tlumičem, ramenem a kladkou */
 const n=new THREE.Group(),al=MG.hlinik();n.add(kladka(.32,W+.02));const ar=M3(exS([[-.08,-.1],[.1,-.12],[.55,.25],[.6,.45],[.45,.5],[.1,.15]],.07,null,.015),al);ar.position.z=-.17;n.add(ar);
 n.add(at(cz(.26,.26,.22,40,al),.55,.4,-.32));n.add(at(cz(.08,.08,.06,6,MB.zinek()),.55,.4,-.18));n.add(at(cz(.05,.05,.04,6,MB.zinek()),0,0,.14));n.position.set(-.2,2.55,0);
 P('9','Napínák drážkového řemene',n,[-.3,.3,.9],[.2,.2,.14]);
 const b10=sroubPrir(.5,.08);b10.rotation.y=PI;b10.position.set(.35,2.95,-.2);P('10','Šroub napínáku',b10,[-.3,.3,1.4],[0,0,.03]);
 /* 1 držák pomocných agregátů (litý hliník) s oky, 2 kolík, 3–5 šrouby, 6 kulový čep, 8 šrouby alternátoru */
 const dr=new THREE.Group(),DO=smoothPts([[-.4,1.7],[.3,1.85],[1.25,2.3],[1.3,3.2],[.9,3.55],[.2,3.3],[-.35,2.9],[-.55,2.3]],60),DH=[[.55,2.7,.3],[-.2,2.55,.12]].map(([x,y,r])=>{const h=[];for(let i=0;i<24;i++){const a=-i/24*PI*2;h.push([x+Math.cos(a)*r,y+Math.sin(a)*r])}return h});
 dr.add(M3(exS(DO,.12,DH,.02),al));[[-.25,1.95],[1.1,2.45],[1.05,3.25],[-.2,3.0]].forEach(([x,y])=>dr.add(at(cz(.09,.09,.32,24,al),x,y,-.08)));
 [[.3,2.1,.7,.08,.3],[.1,3.2,.6,.08,-.6]].forEach(([x,y,l,w,a])=>dr.add(at(box(l,w,.2,al),x,y,-.05,0,0,a)));dr.position.z=-1.95;P('1','Držák alternátoru',dr,[1.3,.5,-.9],[1.2,2.9,.12]);
 const k2=at(cz(.045,.045,.14,16,MB.zinek()),-.25,1.95,-2.12);P('2','Kolík',G(k2),[1.3,.5,-1.6],[-.25,1.95,-2.05]);
 const s345=(c,nz,pts,L)=>{const g=new THREE.Group();pts.forEach(([x,y])=>{const b=sroubPrir(L,.09);b.rotation.y=PI;b.position.set(x,y,-1.7);g.add(b)});P(c,nz,g,[1.3,.5,-.1],[pts[0][0],pts[0][1],-1.66])};
 s345('3','Šroub N 107 178 01',[[1.1,2.45]],.8);s345('4','Šroub N 106 833 01',[[1.05,3.25]],.6);s345('5','Šroub N 106 296 01 (2×)',[[-.25,1.75],[-.2,3.0]],.5);
 const k6=new THREE.Group();k6.add(at(cz(.035,.035,.25,16,MB.zinek(3)),0,0,0));k6.add(at(M3(new THREE.SphereGeometry(.07,20,14),MB.zinek()),0,0,.16));k6.position.set(.4,3.45,-1.8);P('6','Kulový čep krytu motoru',k6,[1.3,1.1,-.6],[0,0,.18]);
 const s8=new THREE.Group();[[.55+.45,2.7+.3],[.55-.5,2.7-.35]].forEach(([x,y])=>{const b=sroubPrir(.95,.08);b.rotation.y=PI;b.position.set(x,y,.05);s8.add(b)});P('8','Šroub M8×95 (2×)',s8,[0,0,1.1],[1.0,3.0,.08]);
 return poradi(parts)}

/* --- 121-005 Vodní pumpa (1–5) a přípojka chladiva (10–12) --- */
function bPumpaE(){const{parts,P}=sada(),PI=Math.PI,al=MG.hlinik();
 const wp=vodniPumpa();P('1','Vodní pumpa 04L 121 011',wp,[0,0,0],[.3,.1,.16]);
 const o2=okr(.47,.022);o2.position.z=-.47;P('2','O-kroužek',o2,[0,0,-.8],[-.47,0,0]);
 const v3=new THREE.Group(),pv=MG.plast(0x1c1d20);v3.add(at(box(.2,.16,.14,pv),0,.62,-.24));v3.add(at(cz(.035,.035,.1,16,MB.zinek()),0,.62,-.13));
 v3.add(tube([[0,.7,-.24],[.05,.95,-.2],[.2,1.15,-.15],[.32,1.25,-.1]],.022,MG.plast(0x111214)));v3.add(at(box(.12,.2,.09,pv),.36,1.32,-.1,0,0,-.5));v3.add(at(box(.05,.04,.1,MG.plast(0x5b6a8a)),.39,1.42,-.1,0,0,-.5));
 P('3','Elektromagnetický ventil',v3,[0,.6,-.2],[.1,.7,-.17]);
 const b4=sroubPrir(.2,.06);b4.rotation.x=PI/2;b4.position.set(.14,.7,-.24);P('4','Šroub ventilu',b4,[0,1.0,0],[0,0,0]);
 const s5=new THREE.Group();[90,215,325].forEach(d=>{const a=PI2(d),b=sroubPrir(.5,.08);b.rotation.y=PI;b.position.set(Math.cos(a)*.6,Math.sin(a)*.6,-.3);s5.add(b)});P('5','Šroub pumpy (3×)',s5,[0,0,1.0],[0,.6,-.27]);
 const p10=new THREE.Group();p10.add(M3(exS(smoothPts([[-.35,-.15],[.35,-.15],[.42,0],[.35,.15],[-.35,.15],[-.42,0]],40),.06,null,.01),al));
 p10.add(tube([[0,0,.03],[0,0,.25],[0,-.1,.45],[0,-.35,.55],[0,-.6,.57]],.11,al));p10.add(at(okr(.115,.015,al),0,-.55,.57,PI/2,0,0));p10.add(at(cz(.14,.14,.12,32,al),0,0,.1));
 p10.position.set(1.6,0,-.2);P('10','Přípojka chladiva',p10,[.4,0,0],[.15,-.45,.55]);
 const o11=okr(.11,.014);o11.position.set(1.6,0,-.25);P('11','Těsnění přípojky',o11,[.4,0,-.5],[.11,0,0]);
 const b12=sroubPrir(.3,.08);b12.rotation.y=PI;b12.position.set(1.6+.3,0,-.1);P('12','Šroub M6',b12,[.4,0,.6],[0,0,.03]);
 return poradi(parts)}

/* --- 121-005 Termostat (20–28): rozdělovač chladiva s víkem, vložka termostatu, kroužky, spony --- */
function bTermostatE(){const{parts,P}=sada(),PI=Math.PI,al=MG.hlinik();
 const h=new THREE.Group();h.add(at(cyl(.2,.2,1.2,40,al),-.2,0,0,0,0,PI/2));h.add(at(cyl(.27,.27,.06,48,al),.42,0,0,0,0,PI/2));
 h.add(at(cyl(.14,.14,.4,32,al),-.3,.3,0));h.add(at(okr(.145,.016,al),-.3,.42,0,PI/2,0,0));
 h.add(at(cyl(.12,.12,.42,32,al),-.6,-.28,.05,.3,0,-.5));h.add(at(box(.3,.12,.22,al),-.05,-.22,0));h.add(at(cz(.07,.07,.24,20,al),.0,-.28,0));
 h.add(at(cyl(.21,.21,.07,40,al),-.83,0,0,0,0,PI/2));
 P('20','Těleso termostatu (rozdělovač chladiva)',h,[0,0,0],[-.25,.2,.2]);
 const vk=new THREE.Group();vk.add(at(cyl(.27,.27,.06,48,al),0,0,0,0,0,PI/2));vk.add(tube([[.03,0,0],[.2,0,0],[.33,-.1,.05],[.4,-.32,.15],[.42,-.55,.2]],.16,al));
 [1,-1].forEach(k=>vk.add(at(cz(.07,.07,.08,20,al),0,k*.33,0,0,PI/2,0)));vk.position.x=.53;P('20','Víko termostatu (součást 20)',vk,[.9,0,0],[.35,-.45,.2]);
 const tm=new THREE.Group(),ms=MG.mosaz();tm.add(at(cyl(.2,.2,.03,40,ms),0,0,0,0,0,PI/2));tm.add(at(cyl(.075,.075,.22,24,ms),-.13,0,0,0,0,PI/2));tm.add(at(cyl(.14,.14,.025,32,MB.zinek()),-.08,0,0,0,0,PI/2));
 const sp=M3(new THREE.TubeGeometry(new Spirala(.09,.09,.18,5),120,.009,6,false),MB.zinek());sp.rotation.z=PI/2;sp.position.x=-.12;tm.add(sp);tm.add(at(cyl(.02,.02,.12,12,MB.zinek()),.07,0,0,0,0,PI/2));
 tm.position.x=.35;P('25','Termostat (vložka)',tm,[1.45,.35,.5],[.0,.2,0]);
 const o21=okr(.25,.016);o21.rotation.y=PI/2;o21.position.x=.47;P('21','O-kroužek víka',o21,[1.15,0,0],[0,.25,0]);
 const o24=okr(.19,.013);o24.rotation.y=PI/2;o24.position.x=.39;P('24','Těsnění termostatu',o24,[1.25,.05,.3],[0,.19,0]);
 const o22=okr(.13,.014);o22.rotation.x=PI/2;o22.position.set(-.3,.5,0);P('22','O-kroužek',o22,[0,.5,0],[.13,0,0]);
 const tr=new THREE.Group();tr.add(vlnovec([[-.86,0,0],[-1.1,0,0],[-1.35,.05,0],[-1.55,.15,0]],.17,al,7));tr.add(at(cyl(.21,.21,.06,40,al),-.88,0,0,0,0,PI/2));P('20','Přechodka (součást 20)',tr,[-.7,0,0],[-1.3,.18,0]);
 const o26=new THREE.Group();[[-.86,0,0,0,PI/2],[-.68,-.47,.05,.3,-.5]].forEach(([x,y,z,rx,rz])=>{const o=okr(.13,.014);o.position.set(x,y,z);o.rotation.set(rx,rz?0:PI/2,rz?rz+PI/2:0);o26.add(o)});P('26','O-kroužek (4×)',o26,[-.4,-.4,.4],[-.86,.13,0]);
 const sp27=new THREE.Group();[[-.9,.0,.24],[-.72,-.5,.24]].forEach(([x,y,z])=>{const c=M3(new THREE.TorusGeometry(.2,.012,6,24,PI*1.2),MB.zinek());c.position.set(x,y,z);c.rotation.set(0,PI/2,0);sp27.add(c)});P('27','Pojistná spona (2×)',sp27,[-.3,0,.8],[-.9,.2,.24]);
 const s28=new THREE.Group();[[.53,.33],[.53,-.33]].forEach(([x,y])=>{const b=sroubPrir(.25,.06);b.rotation.y=-PI/2;b.position.set(x+.08,y,0);s28.add(b)});{const b=sroubPrir(.3,.06);b.rotation.x=-PI/2;b.position.set(0,-.4,0);s28.add(b)}P('28','Šroub M6 (4×)',s28,[.6,-.4,.6],[.62,.33,0]);
 return poradi(parts)}

/* --- 905-010 Žhavicí svíčky (CUNA): 3 běžné (5) a 1 se snímačem tlaku (6), pasta (7) --- */
function svicka(sn){const g=new THREE.Group(),z=MB.zinek();
 g.add(lathe([[0,-.6],[.016,-.598],[.021,-.585],[.021,-.29],[.032,-.25],[.032,.12],[0,.12]],MG.zhav(),24));
 g.add(at(cyl(.04,.04,.14,24,MB.zinek(6)),0,.19,0));g.add(at(cyl(.053,.053,.07,6,z),0,.295,0));
 if(!sn){g.add(at(cyl(.03,.03,.03,20,MG.bila()),0,.345,0));g.add(at(cyl(.016,.016,.09,12,MB.zinek(3)),0,.4,0));g.add(at(cyl(.03,.03,.02,6,z),0,.38,0))}
 else{g.add(at(cyl(.06,.055,.1,28,MG.lesk()),0,.38,0));const k=MG.plast(0x17181a);g.add(at(box(.1,.16,.13,k),0,.5,.02));g.add(at(box(.08,.04,.03,k),0,.56,.1));g.add(at(box(.1,.05,.03,MG.plast(0x3d6fb5)),0,.6,-.02))}
 return g}
function bGlowE(){const{parts,P}=sada(),PI=Math.PI;
 const s5=new THREE.Group();[-.9,-.0,.9].forEach(x=>{const s=svicka(false);s.position.x=x;s.rotation.z=.18;s5.add(s)});P('5','Žhavicí svíčka (3×)',s5,[0,.25,0],[.9,.42,0]);
 const s6=svicka(true);s6.position.set(1.95,0,0);s6.rotation.z=.18;P('6','Žhavicí svíčka se snímačem tlaku',s6,[.5,.25,0],[0,.62,0]);
 const t=new THREE.Group();t.add(lathe([[0,-.36],[.09,-.34],[.09,.25],[.06,.3],[.035,.34],[.035,.4],[0,.4]],MB.plech(),32));t.add(at(box(.19,.06,.02,MB.plech()),0,-.38,0));t.add(at(cyl(.04,.04,.09,16,MG.plast(0xc8102e)),0,.44,0));
 t.add(at(M3(new THREE.CylinderGeometry(.092,.092,.3,32,1,true),MG.bila()),0,-.02,0));t.rotation.z=PI/2;t.position.set(.4,-.85,.55);P('7','Silikonová pasta',t,[0,-.4,.4],[0,.1,0]);
 return poradi(parts)}

/* --- 129-040 Vzduchový filtr: skříň (1), vložka (2), O-kroužek (3), vložka skříně (4), váha vzduchu (5), šroub (6), hadice (11) --- */
function bAirE(){const{parts,P}=sada(),PI=Math.PI,pm=MG.plast();
 const sk=new THREE.Group();sk.add(at(M3(exZ(rrect(3.0,2.0,.26),.7,.04,8).rotateX(-PI/2),pm),0,-.78,0));
 sk.add(at(M3(exZ(rrect(3.1,2.1,.28),.05,.01,8).rotateX(-PI/2),pm),0,-.08,0));
 for(let i=0;i<5;i++)sk.add(at(box(.04,.55,.08,pm),-1.2+i*.6,-.42,1.04));[-1,1].forEach(k=>sk.add(at(box(.08,.55,.04,pm),k*1.52,-.42,.5)));
 sk.add(at(M3(exZ(rrect(.55,.9,.1),.55,.03,6).rotateY(-PI/2),pm),-1.48,-.42,.3));
 const vk=new THREE.Group();vk.add(at(M3(exZ(rrect(3.1,2.1,.28),.06,.01,8).rotateX(-PI/2),pm),0,0,0));vk.add(at(M3(exZ(rrect(2.7,1.7,.4),.3,.08,8).rotateX(-PI/2),pm),0,.06,0));
 [[-.9,.0,1.0],[.0,.0,1.0]].forEach(([x])=>{vk.add(at(box(.9,.04,.05,pm),x,.46,0,0,.55,0));vk.add(at(box(.9,.04,.05,pm),x,.46,0,0,-.55,0))});
 vk.add(at(cyl(.36,.4,.35,40,pm),.8,.55,-.35));vk.add(at(cyl(.32,.32,.25,40,pm),.8,.8,-.35));
 for(let i=0;i<6;i++){const x=-1.3+i*.52;vk.add(at(box(.1,.14,.06,pm),x,-.02,1.08))}
 const sest=new THREE.Group();sest.add(sk);sest.add(vk);
 P('1','Skříň vzduchového filtru',sest,[0,0,0],[-1.0,-.4,1.08]);
 const vl=new THREE.Group();vl.add(skladany(2.72,1.72,.3,38,MG.papir()));
 const fr=rrect(2.92,1.92,.22);fr.holes.push(new THREE.Path(rrect(2.72,1.72,.1).getPoints().reverse()));vl.add(at(M3(exZ(fr,.05,0,8).rotateX(-PI/2),MG.plast(0x55585e)),0,.12,0));
 [-1,1].forEach(k=>vl.add(at(box(2.72,.3,.02,MG.plast(0x55585e)),0,-.02,k*.86)));vl.position.y=-.16;P('2','Vložka vzduchového filtru',vl,[0,1.0,0],[1.2,.17,.6]);
 const ins=new THREE.Group();ins.add(M3(exZ(rrect(1.2,.85,.1),.04,.01,6).rotateX(-PI/2),pm));for(let i=0;i<6;i++)ins.add(at(box(1.0,.05,.05,pm),0,.06,-.3+i*.12));ins.position.set(-.55,.4,.35);P('4','Vložka skříně',ins,[0,1.9,.3],[-.5,.08,.2]);
 const o3=okr(.31,.02);o3.rotation.x=PI/2;o3.position.set(.8,.95,-.35);P('3','O-kroužek',o3,[0,.5,0],[.31,0,0]);
 const maf=new THREE.Group();maf.add(at(cyl(.3,.3,.5,40,pm),0,0,0));maf.add(at(box(.24,.32,.2,MG.plast(0x141517)),0,.02,.36));maf.add(at(box(.12,.12,.1,MG.plast(0x141517)),0,.2,.48));
 maf.add(at(M3(new THREE.TorusGeometry(.31,.02,8,40),pm),0,.25,0,PI/2,0,0));maf.position.set(.8,1.22,-.35);P('5','Měřič hmotnosti vzduchu',maf,[0,.95,0],[0,.08,.46]);
 const b6=imbus(.12,.06);b6.rotation.x=-PI/2;b6.position.set(.8+.32,1.0,-.35);P('6','Šroub',b6,[.3,.95,0],[0,.03,0]);
 const h11=vlnovec([[.8,1.47,-.35],[.8,1.85,-.35],[.6,2.15,-.38],[.15,2.3,-.4]],.27,MG.hadice(),9);P('11','Hadice nasávaného vzduchu',h11,[0,1.4,0],[.6,2.2,-.2]);
 return poradi(parts)}

/* --- 127-000/010 Palivový filtr (2.0 TDI) --- */
function bFuelE(){const{parts,P}=sada(),PI=Math.PI,pl=MB.plech();
 const f=new THREE.Group();f.add(latheD([[0,-.78],[.3,-.77],[.4,-.72],[.42,-.62],[.42,.58],[.46,.6],[.46,.64],[.4,.64]],pl,56));
 f.add(at(M3(new THREE.CylinderGeometry(.425,.425,.5,48,1,true,-.5,1.0),MG.plast(0x8e9399)),0,-.1,0));
 f.add(at(M3(new THREE.CylinderGeometry(.44,.44,.18,48,1,true),MB.zinek()),0,.15,0));f.add(at(box(.3,.16,.06,MB.zinek()),.56,.15,0));f.add(at(M3(ring(.09,.045,null,.06,24),MB.zinek()),.75,.15,-.03));
 const vs=new THREE.Shape();vs.absarc(0,0,.5,0,PI*2,false);const VB=[0,1,2,3,4].map(i=>[Math.cos(i/5*PI*2+.3)*.44,Math.sin(i/5*PI*2+.3)*.44]);VB.forEach(([x,y])=>vs.holes.push(circlePath(x,y,.03,true)));
 const vko=new THREE.Group();vko.add(M3(exZ(vs,.06,.012,48).rotateX(-PI/2),pl));
 [[-.15,.0],[0,.12],[.15,.0]].forEach(([z,dy],i)=>vko.add(tube([[-.1+i*.1,.06,z],[-.1+i*.1,.2+dy,z],[.15,.26+dy,z],[.62,.26+dy,z]],.04,MB.zinek())));
 vko.position.y=.66;f.add(vko);P('1','Palivový filtr (pouzdro s víkem)',f,[0,0,0],[-.42,.1,0]);
 const vl=vlozka(.16,.33,1.05,44);vl.position.y=-.08;P('2','Vložka palivového filtru',vl,[-1.2,.0,0],[-.33,.2,0]);
 const s3=new THREE.Group();VB.forEach(([x,z])=>{const b=imbus(.09,.05);b.rotation.x=PI/2;b.position.set(x,.79,-z);s3.add(b)});P('3','Šroub M5×9 (5×)',s3,[0,.9,0],[VB[0][0],.82,-VB[0][1]]);
 const b6=new THREE.Group();b6.add(at(cyl(.05,.05,.05,6,MB.zinek()),0,0,0));b6.add(at(cyl(.035,.035,.08,16,MB.zinek()),0,-.06,0));b6.position.set(-.25,.82,.25);P('6','Dutý šroub',b6,[0,1.3,0],[0,.04,0]);
 const b5=sroubPrir(.2,.06);b5.position.set(.75,.15,-.15);P('5','Šroub M6×20 (2×)',b5,[0,0,-.6],[0,0,0]);
 const n4=matice(.06);n4.position.set(.75,.15,.08);P('4','Matice M6',n4,[0,0,.5],[0,0,.04]);
 const ws=new THREE.Group();ws.add(at(cyl(.07,.07,.06,6,MG.plast(0x1b1c1f)),0,-.81,0));ws.add(at(box(.1,.14,.08,MG.plast(0x1b1c1f)),0,-.91,0));P('15','Snímač vody v palivu',ws,[0,-.6,0],[.07,-.85,0]);
 const hp=(pts)=>tube(pts,.05,MG.hadice());
 const h10=new THREE.Group();h10.add(hp([[.62,.92,-.15],[1.0,.98,-.25],[1.5,1.05,-.2],[2.0,1.0,-.1]]));h10.add(hp([[.62,.92,.15],[1.0,1.05,.25],[1.45,1.2,.25],[1.9,1.25,.15]]));P('10','Palivové vedení',h10,[.6,.3,0],[1.5,1.08,-.2]);
 const h11=new THREE.Group();h11.add(hp([[.62,1.04,0],[1.0,.6,.2],[1.35,.32,.35],[1.55,.22,.42]]));h11.add(hp([[1.65,.18,.42],[1.75,-.1,.42],[1.75,-.5,.4]]));P('11','Palivové vedení k čerpadlu',h11,[.6,-.2,.3],[1.0,.6,.25]);
 const t12=new THREE.Group();t12.add(at(cyl(.06,.06,.22,20,MG.plast(0x2b2d31)),1.6,.2,.42,0,0,1.1));t12.add(at(cz(.05,.05,.12,6,MB.zinek()),1.6,.2,.52));t12.add(at(box(.1,.12,.08,MG.plast(0x1b1c1f)),1.6,.2,.62));
 P('12','Snímač teploty paliva',t12,[.9,-.3,.6],[1.6,.28,.62]);
 const o13=okr(.045,.01);o13.position.set(1.6,.2,.48);P('13','O-kroužek snímače',o13,[.9,-.3,.35],[.045,0,0]);
 const sp=(x,y,z,ry)=>{const s=spona(.058,.05);s.position.set(x,y,z);s.rotation.set(0,0,ry===undefined?PI/2:ry);return s};
 const c7=new THREE.Group();c7.add(sp(.7,.94,-.16,1.4));c7.add(sp(1.42,.37,.38,-.75));c7.add(sp(1.75,-.05,.42,0));P('7','Pásová spona 16×12',c7,[.3,0,.3],[.7,1.0,-.16]);
 const c8=G(sp(.7,.95,.17,1.3));P('8','Pásová spona 16×12',c8,[.3,.3,.3],[.7,1.01,.17]);
 const c9=G(sp(.7,1.02,0,1.9));P('9','Pásová spona 14,5×12',c9,[.3,-.3,.3],[.72,1.08,0]);
 const r14=new THREE.Group();r14.add(at(box(.08,.3,.12,MG.plast(0x2b2d31)),1.25,.75,.05));P('14','Držák vedení',r14,[0,.5,.5],[1.25,.9,.05]);
 return poradi(parts)}

/* --- 820-010 Filtr kabiny (6) a kryt (7) --- */
function bCabinE(){const{parts,P}=sada(),PI=Math.PI;
 const fl=new THREE.Group();fl.add(skladany(2.78,2.12,.33,46,MG.uhlik()));[-1,1].forEach(k=>{fl.add(at(box(2.8,.35,.015,MG.bila()),0,0,k*1.065));fl.add(at(box(.015,.35,2.14,MG.bila()),k*1.4,0,0))});
 P('6','Filtr kabiny (pyl / uhlík)',fl,[0,0,0],[-.8,.17,.6]);
 const kr=new THREE.Group(),pm=MG.plast(0x1d1e21);kr.add(M3(exZ(rrect(2.25,.5,.06),.05,.012,6).rotateY(PI/2),pm));for(let i=0;i<7;i++)kr.add(at(box(.04,.34,.04,pm),.03,0,-.9+i*.3));
 [-1,1].forEach(k=>{kr.add(at(box(.08,.12,.18,pm),-.05,k*.24,.0))});kr.position.set(1.47,0,0);P('7','Kryt filtru kabiny',kr,[1.0,0,0],[.06,.2,.6]);
 return poradi(parts)}
Object.assign(B3,{oilE:bOilE,timingE:bTimingE,beltE:bBeltE,pumpaE:bPumpaE,termostatE:bTermostatE,glowE:bGlowE,airE:bAirE,fuelE:bFuelE,cabinE:bCabinE});
Object.assign(DRUH,{olej:'oilE',rozvody:'timingE',drazkovy:'beltE',pumpa:'pumpaE',termostat:'termostatE',zhaveni:'glowE',zhaveniS:'glowE',vzduch:'airE',palivo:'fuelE',kabina:'cabinE'});

/* ===== skupina 3 podle ETKA: spojka (141-075 + setrvačník 105-060), DPF (253-063), EGR (131-040), lambda (906-010), snímače DPF (906-015) ===== */
/* díl postavený s osou Z se otočí na osu X (rozložení pak jde do strany, ne proti kameře) */
function naX(P){return(c,n,g,ex,pin)=>{const p=g.position.clone();g.position.set(p.z,p.y,-p.x);g.rotation.order='YXZ';g.rotation.y+=Math.PI/2;pin=pin||[0,0,0];return P(c,n,g,[ex[2],ex[1],-ex[0]],[pin[2],pin[1],-pin[0]])}}
const MH={
 oblozeni:()=>new THREE.MeshStandardMaterial({color:0x6b625a,metalness:.05,roughness:.95,bumpMap:texLitina(),bumpScale:2}),
 plech:()=>new THREE.MeshStandardMaterial({color:0xaeb3b9,metalness:.8,roughness:.38,side:THREE.DoubleSide}),
 hlinikovany:()=>new THREE.MeshStandardMaterial({color:0xc9ccd0,metalness:.7,roughness:.45,bumpMap:texLitina(),bumpScale:1.5,side:THREE.DoubleSide}),
 nerez:()=>new THREE.MeshStandardMaterial({color:0xb8bcc2,metalness:.9,roughness:.3,side:THREE.DoubleSide}),
 litina:()=>new THREE.MeshStandardMaterial({color:0x6f6a66,metalness:.6,roughness:.62,bumpMap:texLitina(),bumpScale:1})
};
function bClutchE(){const s=sada(),P=naX(s.P),PI=Math.PI;
 /* 8 dvouhmotový setrvačník: primární hmota s věncem, sekundární s třecí plochou, 11 šrouby, 10 jehlové ložisko */
 const dmf=new THREE.Group(),li=MH.litina();
 dmf.add(rotZ([[.3,-.18],[1.42,-.18],[1.45,-.15],[1.45,.02],[1.2,.04],[.3,.04]],96,li));
 const ven=kolo(1.52,132,.13,{lem:0,otvor:1.44,hloubka:.035,mat:MB.zinek()});ven.position.z=-.08;dmf.add(ven);
 dmf.add(rotZ([[.42,.04],[1.18,.04],[1.18,.2],[.42,.2]],96,MB.trecny()));
 const okn=[];for(let i=0;i<6;i++){const a=i/6*PI*2+PI/6;okn.push(new THREE.CylinderGeometry(.07,.07,.04,20).rotateX(PI/2).translate(Math.cos(a)*.34,Math.sin(a)*.34,.21))}dmf.add(M3(merge(okn),MG.plast(0x111214)));
 for(let i=0;i<3;i++){const a=i/3*PI*2+.3;dmf.add(at(cz(.035,.035,.08,12,MB.zinek()),Math.cos(a)*1.27,Math.sin(a)*1.27,.24))}
 P('8','Dvouhmotový setrvačník LuK',dmf,[0,0,0],[0,1.3,.15]);
 const s11=new THREE.Group();for(let i=0;i<6;i++){const a=i/6*PI*2+PI/6,b=imbus(.2,.1);b.position.set(Math.cos(a)*.34,Math.sin(a)*.34,.3);b.rotation.y=PI;s11.add(b)}P('11','Šroub setrvačníku M10×1 (6×)',s11,[0,0,.9],[.34*.87,.17,.3]);
 const j10=new THREE.Group();j10.add(rotZ([[.075,-.08],[.105,-.08],[.105,.08],[.075,.08]],32,MB.zinek()));j10.position.z=.1;P('10','Jehlové ložisko',j10,[0,0,1.6],[.1,0,0]);
 /* 1 lamela a přítlačný talíř 240 mm */
 const lam=new THREE.Group();[-.042,.042].forEach(z=>{const f=M3(exZ(vysec(.8,1.2,0,PI*2),.035,0,96),MH.oblozeni());f.position.z=z-.0175;lam.add(f)});
 const nyt=[];for(let i=0;i<18;i++){const a=i/18*PI*2;[.88,1.1].forEach(r=>nyt.push(new THREE.CylinderGeometry(.018,.018,.13,8).rotateX(PI/2).translate(Math.cos(a+(r>1?PI/18:0))*r,Math.sin(a+(r>1?PI/18:0))*r,0)))}lam.add(M3(merge(nyt),MB.zinek()));
 lam.add(M3(exZ(vysec(.22,.82,0,PI*2),.02,0,64).translate(0,0,-.01),MB.plech()));
 for(let i=0;i<6;i++){const a=i/6*PI*2;const pr=M3(new THREE.TubeGeometry(new Spirala(.05,.05,.26,6),60,.011,6,false),MB.zinek());pr.position.set(Math.cos(a)*.52,Math.sin(a)*.52,.03);pr.rotation.z=a;lam.add(pr)}
 lam.add(rotZ([[.12,-.14],[.22,-.14],[.22,.12],[.12,.12]],32,MB.zinek()));lam.add(rotZ([[.22,-.05],[.36,-.05],[.36,.06],[.22,.06]],36,MB.zinek()));lam.position.z=.32;
 P('1','Lamela spojky Ø 240 (součást sady 1)',lam,[0,0,1.6],[0,1.15,.05]);
 const pt=new THREE.Group(),pl=MH.plech();
 pt.add(rotZ([[1.22,.0],[1.38,.0],[1.38,.04],[1.26,.06],[1.24,.32],[1.18,.4],[1.0,.42],[.98,.42]],96,pl));
 pt.add(rotZ([[.8,.04],[1.2,.04],[1.2,.16],[.8,.16]],96,MB.trecny()));
 const pr=[];for(let i=0;i<18;i++){const a0=i/18*PI*2+.015,a1=(i+1)/18*PI*2-.015;const g=exZ(vysec(.3,.98,a0,a1),.022,0,6);const p=g.attributes.position;for(let k=0;k<p.count;k++){const r=Math.hypot(p.getX(k),p.getY(k));p.setZ(k,p.getZ(k)+.42+(.98-r)*.22)}g.computeVertexNormals();pr.push(g)}
 pt.add(M3(merge(pr),MB.zinek()));for(let i=0;i<6;i++){const a=i/6*PI*2;pt.add(at(box(.2,.13,.05,pl),Math.cos(a)*1.38,Math.sin(a)*1.38,.02,0,0,a))}pt.position.z=.4;
 P('1','Přítlačný talíř (sada 1)',pt,[0,0,2.4],[.6,.85,.5]);
 const s2=new THREE.Group();for(let i=0;i<6;i++){const a=i/6*PI*2,b=sroubPrir(.18,.07);b.rotation.y=PI;b.position.set(Math.cos(a)*1.38,Math.sin(a)*1.38,.5);s2.add(b)}P('2','Šroub M7×14 (6×)',s2,[0,0,3.0],[1.38,0,.52]);
 /* 3 hydraulický vypínač (CSC), 4 těsnicí kroužek, 6 šrouby */
 const csc=new THREE.Group(),pc=MG.plast(0x26282c);
 csc.add(rotZ([[.24,.0],[.52,.0],[.52,.1],[.44,.14],[.42,.55],[.3,.6],[.24,.6]],56,pc));csc.add(rotZ([[.26,-.14],[.4,-.14],[.42,-.1],[.42,0],[.26,0]],56,MB.zinek()));
 csc.add(at(cyl(.06,.06,.55,20,pc),.0,.72,.42));csc.add(at(cz(.045,.045,.12,6,MB.zinek()),0,1.02,.42));csc.add(at(cyl(.035,.035,.18,12,MB.zinek()),.12,.82,.42,0,0,PI/2));
 [0,1,2].forEach(i=>{const a=i/3*PI*2+PI/2+PI/3;csc.add(at(box(.22,.16,.08,pc),Math.cos(a)*.6,Math.sin(a)*.6,.58,0,0,a))});csc.position.z=.75;
 P('3','Hydraulický vypínač spojky (CSC)',csc,[0,0,3.2],[.3,.5,-.3]);
 const o4=okr(.05,.012);o4.rotation.x=PI/2;o4.position.set(0,1.0,1.17);P('4','Těsnicí kroužek',o4,[0,.5,3.2],[.05,0,0]);
 const s6=new THREE.Group();[0,1,2].forEach(i=>{const a=i/3*PI*2+PI/2+PI/3;const b=sroubPrir(.3,.07);b.position.set(Math.cos(a)*.6,Math.sin(a)*.6,1.28);s6.add(b)});P('6','Šroub M7×25 (3×)',s6,[0,0,3.9],[0,.6,1.26]);
 const t7=new THREE.Group();t7.add(lathe([[0,-.36],[.08,-.34],[.08,.25],[.05,.3],[.03,.34],[.03,.4],[0,.4]],MB.plech(),32));t7.add(at(box(.17,.06,.02,MB.plech()),0,-.38,0));t7.add(at(cyl(.035,.035,.08,16,MG.plast(0xd8a21a)),0,.44,0));
 t7.add(at(M3(new THREE.CylinderGeometry(.082,.082,.3,32,1,true),MG.plast(0x2f5fa8)),0,-.02,0));t7.rotation.x=PI/2;t7.position.set(-1.0,-1.6,1.6);P('7','Mazivo na drážkování (G 000 100)',t7,[0,0,0],[0,0,0]);
 return poradi(s.parts)}

/* --- 253-063 DPF s oxidačním katalyzátorem (CUNA, 7MM) --- */
function bDPFE(){const{parts,P}=sada(),PI=Math.PI,ne=MH.nerez();
 const d=new THREE.Group();d.add(lathe([[0,-1.05],[.3,-1.02],[.52,-.92],[.62,-.75],[.62,.68],[.55,.86],[.36,.98],[0,1.0]],ne,64));
 [-.45,.05,.5].forEach(y=>d.add(at(okr(.625,.018,ne),0,y,0,PI/2,0,0)));
 d.add(tube([[0,.95,0],[0,1.15,0],[.25,1.32,0],[.6,1.36,0]],.24,ne));d.add(at(cyl(.29,.29,.06,40,ne),.62,1.36,0,0,0,PI/2));
 d.add(tube([[.35,-.7,.35],[.65,-.85,.5],[1.0,-.95,.62]],.2,ne));d.add(at(cyl(.25,.25,.06,40,ne),1.03,-.96,.63,0,-.5,PI/2));
 d.add(at(cyl(.2,.2,.18,32,ne),0,-1.12,0));d.add(at(cyl(.25,.25,.05,32,ne),0,-1.22,0));
 [[.35,.72,.4],[.45,-.3,.42]].forEach(([x,y,z])=>{d.add(at(cyl(.06,.06,.08,6,MB.zinek()),x,y,z,PI/2.4,0,0))});
 [[-.2,.92,.3],[-.25,-.95,.4]].forEach(([x,y,z])=>d.add(at(cyl(.03,.03,.12,12,ne),x,y,z,.6,0,0)));
 P('6','Filtr pevných částic s katalyzátorem',d,[0,0,0],[.62,.2,0]);
 const k34=new THREE.Group();k34.add(M3(new THREE.CylinderGeometry(.74,.74,1.5,40,1,true,PI*.55,PI*1.05),MH.hlinikovany()));for(let i=0;i<4;i++)k34.add(at(M3(new THREE.CylinderGeometry(.755,.755,.05,40,1,true,PI*.6,PI*.95),MH.hlinikovany()),0,-.55+i*.35,0));k34.position.y=.05;
 P('34','Tepelný štít',k34,[-1.2,0,-.3],[-.72,.4,-.15]);
 const v18=G(at(spona(.31,.09),.68,1.36,0,0,0,PI/2));P('18','Spona turbo ↔ DPF',v18,[.9,.25,0],[.68,1.36,.33]);
 const o19=at(okr(.27,.02),.66,1.36,0,0,PI/2,0);P('19','Těsnění turbo ↔ DPF',o19,[.6,.25,0],[0,.27,0]);
 const t20=new THREE.Group(),ti=MH.litina();t20.add(at(M3(new THREE.TorusGeometry(.42,.24,20,40),ti),0,0,0,0,PI/2,0));t20.add(at(cyl(.3,.3,.3,32,ti),-.15,0,0,0,0,PI/2));t20.add(at(cyl(.38,.38,.4,32,MG.hlinik()),.0,.0,.55,PI/2,0,0));t20.position.set(1.15,1.45,-.1);P(null,null,t20);
 const v2=G(at(spona(.27,.09),1.1,-1.0,.67,0,-.5,PI/2));P('2','Spona',v2,[.7,-.1,.4],[1.1,-.72,.67]);
 const o3=at(okr(.22,.018),1.07,-.98,.65,0,PI/2-.5,0);P('3','Těsnění',o3,[.45,-.05,.25],[0,.22,0]);
 const t1=new THREE.Group();t1.add(tube([[1.15,-1.0,.7],[1.6,-1.12,.92],[2.2,-1.2,1.15],[2.9,-1.2,1.3]],.17,ne));t1.add(vlnovec([[1.45,-1.08,.84],[1.8,-1.15,1.0]],.2,MB.zinek(),8));
 const b4=M3(exS([[-.25,-.06],[.25,-.06],[.25,.06],[-.25,.06]],.03,null,.01),ne);b4.position.set(2.2,-1.42,1.15);t1.add(b4);
 P('1','Výfuková trubka přední (PR 1X0 / 1X1)',t1,[1.3,-.3,.6],[2.3,-1.05,1.2]);
 const v21=G(at(spona(.22,.08),0,-1.28,0));P('21','Spona DPF ↔ chladič EGR',v21,[0,-.8,0],[.22,-1.28,0]);
 const o22=at(okr(.19,.016),0,-1.25,0,PI/2,0,0);P('22','Těsnění DPF ↔ chladič EGR',o22,[0,-.55,0],[.19,0,0]);
 const h10=new THREE.Group();h10.add(at(M3(exS([[-.3,-.08],[.3,-.08],[.35,.3],[-.1,.45],[-.3,.3]],.04,null,.01),MB.plech()),-.55,-.95,.35,0,.6,0));P('10','Držák',h10,[-.6,-.4,.3],[-.55,-.85,.4]);
 const h16=new THREE.Group();h16.add(at(M3(exS([[-.35,-.1],[.35,-.1],[.2,.4],[-.05,.55],[-.25,.3]],.05,null,.01),MB.plech()),.2,-1.35,.45,-.3,0,0));P('16','Držák',h16,[0,-.7,.5],[.2,-1.2,.5]);
 const c25=new THREE.Group(),sp=MB.zinek();c25.add(tube([[-.2,.98,.37],[-.35,1.35,.4],[-.5,1.7,.45]],.022,sp));c25.add(tube([[-.25,-.98,.48],[-.55,-.6,.62],[-.75,.4,.65],[-.7,1.5,.55],[-.62,1.72,.47]],.022,sp));
 c25.add(tube([[-.5,1.7,.45],[-.5,1.88,.42]],.04,MG.hadice()));c25.add(tube([[-.62,1.72,.47],[-.66,1.9,.46]],.04,MG.hadice()));P('25','Vedení k snímači tlaku',c25,[-.4,.3,.6],[-.78,.4,.66]);
 const s26=new THREE.Group(),kp=MG.plast(0x1b1c1f);s26.add(at(M3(exZ(rrect(.4,.3,.05),.14,.02,6),kp),-.58,2.07,.38));s26.add(at(box(.14,.1,.12,kp),-.32,2.1,.45));P('26','Snímač rozdílu tlaků (906-015)',s26,[-.3,.6,.4],[-.58,2.24,.45]);
 const s24=new THREE.Group();s24.add(at(cyl(.06,.06,.08,6,MB.zinek()),.35,.75,.44,PI/2.4,0,0));s24.add(tube([[.35,.78,.5],[.4,1.1,.6],[.3,1.5,.7],[.25,1.75,.7]],.018,MB.zinek()));s24.add(at(box(.1,.16,.08,kp),.25,1.85,.7));
 P('24','Snímač teploty výfukových plynů (906-015)',s24,[.5,.5,.6],[.25,1.95,.7]);
 return poradi(parts)}

/* --- 131-040 Recirkulace výfukových plynů (nízkotlaká EGR, TR1/TS1 + 7MM) --- */
function bEGRE(){const{parts,P}=sada(),PI=Math.PI,al=MG.hlinik(),ne=MH.nerez();
 const m1=new THREE.Group();m1.add(at(box(.55,.5,.5,al),0,0,0));m1.add(at(cyl(.3,.3,.1,40,al),-.32,0,0,0,0,PI/2));m1.add(tube([[.2,.15,0],[.35,.45,0],[.45,.8,0]],.17,al));
 m1.add(at(cz(.17,.17,.22,32,MG.plast(0x2a2c30)),.1,-.05,.36));m1.add(at(cz(.03,.03,.12,12,MG.plast(0x2a2c30)),.1,.12,.5));for(let i=0;i<4;i++){const a=i/4*PI*2+PI/4;m1.add(at(cz(.045,.045,.06,20,al),Math.cos(a)*.22,Math.sin(a)*.22,.27))}
 P('1','Modul EGR s regulační klapkou',m1,[0,0,0],[.05,-.28,.25]);
 const v2=new THREE.Group(),pk=MG.plast(0x18191b);v2.add(at(cyl(.2,.2,.3,40,pk),0,.45,-.05));v2.add(at(box(.18,.14,.22,pk),.25,.5,-.05));v2.add(at(box(.08,.1,.12,MG.plast(0x6a4b8f)),.38,.52,-.05));v2.add(at(cyl(.24,.24,.04,40,al),0,.28,-.05));v2.position.set(.05,0,0);
 P('2','EGR ventil (elektrický)',v2,[0,.9,0],[0,.62,.1]);
 const r3=G(at(box(.3,.38,.06,MG.plast(0x3b3d42)),.42,.35,.25,0,.4,0));P('3','Tepelná ochranná objímka',r3,[.6,.6,.3],[.42,.5,.28]);
 const t4=at(M3(exZ(vysec(.2,.3,0,PI*2),.012,0,40),MB.plech()),-.38,0,0,0,PI/2,0);P('4','Těsnění',t4,[-.3,0,0],[0,.3,0]);
 const s5=new THREE.Group();[[-.4,.24,.2],[-.4,-.24,.2],[-.4,.24,-.2]].forEach(([x,y,z])=>{const b=sroubPrir(.25,.06);b.rotation.y=-PI/2;b.position.set(x+.05,y,z);s5.add(b)});P('5','Šroub M6×18 (3×)',s5,[-.5,0,.5],[-.4,.24,.2]);
 const s6=sroubPrir(.25,.08);s6.rotation.x=PI/2;s6.position.set(.18,-.32,-.15);P('6','Šroub M8×16',s6,[0,-.6,0],[0,0,0]);
 const s7=imbus(.14,.05);s7.position.set(.22,.5,.12);P('7','Šroub M5×12',s7,[.4,.9,.3],[0,0,0]);
 const c8=new THREE.Group();c8.add(at(cyl(.32,.32,.85,40,ne),-.85,0,0,0,0,PI/2));for(let i=0;i<9;i++)c8.add(at(okr(.325,.014,ne),-.5-i*.085,0,0,0,PI/2,0));
 c8.add(at(cyl(.26,.3,.12,40,ne),-1.33,0,0,0,0,PI/2));[[-.6,.33],[-1.1,.33]].forEach(([x,y])=>c8.add(at(cyl(.06,.06,.18,16,ne),x,y+.05,0)));
 P('1','Chladič EGR (součást modulu 1)',c8,[-.6,0,0],[-.85,.33,.2]);
 const t9=at(okr(.24,.016),-1.42,0,0,0,PI/2,0);P('9','Těsnění',t9,[-1.0,0,0],[0,.24,0]);
 const v10=G(at(spona(.28,.08),-1.4,0,0,0,0,PI/2));P('10','Spona',v10,[-1.3,0,0],[-1.4,.3,.1]);
 const p11=new THREE.Group();p11.add(tube([[.45,.83,0],[.55,1.15,0],[.8,1.4,-.1],[1.2,1.5,-.2]],.15,al));p11.add(at(cyl(.17,.17,.05,32,al),.46,.88,0,0,0,-.3));
 P('11','Spojovací trubka k turbu',p11,[0,.95,0],[.8,1.55,-.1]);
 const v12=new THREE.Group();[[.47,.95,0,-.3],[1.15,1.5,-.2,PI/2.2]].forEach(([x,y,z,r])=>{const sp=spona(.16,.06);sp.position.set(x,y,z);sp.rotation.z=r;v12.add(sp)});P('12','Pásová spona (2×)',v12,[0,1.2,0],[.47,1.0,.17]);
 const h13=new THREE.Group();h13.add(tube([[.1,.12,.56],[.2,.3,.7],[.6,.35,.75],[1.0,.2,.7],[1.25,.05,.6]],.025,MG.hadice()));P('13','Podtlaková hadice',h13,[.3,0,.6],[.6,.4,.76]);
 const e21=new THREE.Group(),pk2=MG.plast(0x1b1c1f);e21.add(at(box(.28,.24,.2,pk2),1.4,0,.55));[[1.3,.18],[1.5,.18]].forEach(([x,y])=>e21.add(at(cyl(.025,.025,.12,12,pk2),x,y,.55)));e21.add(at(box(.12,.1,.14,pk2),1.58,-.05,.55));
 P('21','Převodník tlaku',e21,[.6,0,.4],[1.4,.14,.66]);
 return poradi(parts)}

/* --- 906-010 Lambda sondy (CUNA): 1 před katalyzátorem (širokopásmová), 2 za katalyzátorem --- */
function sonda(dl,piny){const PI=Math.PI,g=new THREE.Group(),z=MB.zinek(),ne=MH.nerez();
 g.add(lathe([[0,-.42],[.075,-.42],[.085,-.4],[.085,-.18],[.07,-.17]],ne,24));
 for(let i=0;i<6;i++){const a=i/6*PI3;g.add(at(box(.03,.05,.02,MG.plast(0x111214)),Math.cos(a)*.083,-.3,Math.sin(a)*.083,0,-a,0))}
 g.add(at(cyl(.09,.09,.13,24,MB.zinek(5)),0,-.1,0));g.add(at(okr(.1,.012,MG.mosaz()),0,-.03,0,PI/2,0,0));g.add(at(cyl(.127,.127,.11,6,z),0,.03,0));
 g.add(at(cyl(.07,.07,.32,24,ne),0,.24,0));g.add(at(cyl(.055,.05,.12,16,MG.plast(0x1a1b1d)),0,.45,0));
 const kab=new THREE.CatmullRomCurve3([[0,.5,0],[0,.8,0],[.15,1.1,.05],[.5,1.25,.1],[.5+dl*.5,1.2,.1],[.6+dl,1.1,.05]].map(p=>V3(...p)));g.add(M3(new THREE.TubeGeometry(kab,64,.03,10,false),MG.plast(0x15161a)));
 const kp=MG.plast(0x26282c);g.add(at(box(.14,.1+piny*.015,.24,kp),.66+dl,1.08,.05));g.add(at(box(.06,.04,.1,MG.plast(piny>4?0x3b6db5:0x55585e)),.66+dl,1.16+piny*.007,.05));return g}
const PI3=Math.PI*2;
function bLambdaE(){const{parts,P}=sada();
 const a=sonda(.9,6);a.position.x=-.5;P('1','Lambda sonda před katalyzátorem (širokopásmová)',a,[-.4,0,0],[.09,-.25,0]);
 const b=sonda(.5,4);b.position.set(.8,0,.3);P('2','Lambda sonda za katalyzátorem',b,[.4,0,0],[.09,-.25,0]);
 return poradi(parts)}

/* --- 906-015 Snímač rozdílu tlaků DPF (1, 2) a snímače teploty výfukových plynů (3–6) --- */
function bDpfSenE(){const{parts,P}=sada(),PI=Math.PI,kp=MG.plast(0x1b1c1f);
 const s=new THREE.Group();s.add(M3(exZ(rrect(1.0,.72,.12),.36,.03,8),kp));s.add(at(M3(exZ(rrect(.84,.56,.08),.04,0,6),MG.plast(0x2a2c30)),0,0,.39));
 s.add(at(M3(exS([[-.2,-.18],[.2,-.18],[.2,.18],[-.2,.18]],.09,[[[-.07,-.07],[.07,-.07],[.07,.07],[-.07,.07]]],.02),kp),-.68,0,.1));
 [-.26,.26].forEach(x=>{s.add(at(cyl(.075,.075,.36,20,kp),x,-.54,.18));s.add(at(cyl(.1,.075,.07,20,kp),x,-.7,.18))});
 s.add(at(box(.24,.32,.3,kp),.62,.12,.18));s.add(at(box(.08,.2,.06,MG.plast(0x55585e)),.75,.12,.3));
 P('1','Snímač rozdílu tlaků (03L 906 051 B / D)',s,[0,0,0],[0,.4,.42]);
 const b2=sroubPrir(.22,.06);b2.position.set(-.68,0,.18);b2.rotation.y=PI;P('2','Šroub M6×22',b2,[0,0,.7],[0,0,0]);
 const h=new THREE.Group();h.add(tube([[-.26,-.72,.18],[-.3,-1.1,.22],[-.6,-1.45,.25],[-1.1,-1.6,.2]],.07,MG.hadice()));h.add(tube([[.26,-.72,.18],[.3,-1.15,.2],[.7,-1.5,.12],[1.2,-1.6,.05]],.07,MG.hadice()));P(null,null,h);
 const egt=(dl)=>{const g=new THREE.Group(),ne=MH.nerez();g.add(at(cyl(.025,.025,.22,12,ne),0,-.24,0));g.add(at(cyl(.06,.06,.1,6,MB.zinek()),0,-.08,0));g.add(at(cyl(.045,.045,.08,16,MB.zinek(3)),0,-.17,0));
  g.add(M3(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[0,-.03,0],[0,.4,0],[.1,.8,.05],[.05,.8+dl,.05]].map(p=>V3(...p))),48,.018,8,false),ne));g.add(at(box(.12,.18,.1,kp),.05,.92+dl,.05));return g};
 [['3','Snímač teploty – turbodmychadlo',.3],['4','Snímač teploty – před katalyzátorem',.15],['5','Snímač teploty – před DPF',.25],['6','Snímač teploty – za DPF',.1]].forEach(([c,n,dl],i)=>{const g=egt(dl);g.position.set(-1.0+i*.65,-3.4,.2);P(c,n,g,[0,-.4,0],[.05,1.0+dl,.05])});
 return poradi(parts)}
Object.assign(B3,{clutchE:bClutchE,dpfE:bDPFE,egrE:bEGRE,lambdaE:bLambdaE,dpfsenE:bDpfSenE});
Object.assign(DRUH,{spojka:'clutchE',dpfjed:'dpfE',egr:'egrE',lambda:'lambdaE',dpfsen:'dpfsenE'});

/* ===== skupina 4 podle ETKA: přední náprava – vzpěra (411-005), rameno (407-005), tyčka stabilizátoru (411-005), těhlice a ložisko (407-005) ===== */
const MK={lak:()=>new THREE.MeshStandardMaterial({color:0x1f2125,metalness:.35,roughness:.55}),chrom:()=>new THREE.MeshStandardMaterial({color:0xe2e5e8,metalness:1,roughness:.08}),
 pena:()=>new THREE.MeshStandardMaterial({color:0xd9c27a,metalness:0,roughness:.95,bumpMap:texLitina(),bumpScale:2}),pruzina:()=>new THREE.MeshStandardMaterial({color:0x2b2d31,metalness:.4,roughness:.45})};
function bStrutE(){const{parts,P}=sada(),PI=Math.PI,lk=MK.lak();
 const t=new THREE.Group();t.add(at(cyl(.25,.25,1.55,40,lk),0,-1.12,0));t.add(at(cyl(.21,.25,.1,40,lk),0,-.3,0));t.add(at(cyl(.255,.255,.42,40,MB.zinek()),0,-1.68,0));
 t.add(latheD([[.24,-.6],[.32,-.6],[.52,-.54],[.62,-.5],[.64,-.44],[.6,-.44],[.5,-.48],[.3,-.53],[.24,-.53]],lk,56));
 t.add(at(box(.22,.34,.08,lk),.33,-.95,0));t.add(at(M3(ring(.08,.035,null,.08,20),lk),.42,-.95,-.04));t.add(at(box(.1,.16,.05,lk),-.3,-1.2,0));
 t.add(at(cyl(.055,.055,1.45,20,MK.chrom()),0,.4,0));P('8','Tlumič přední',t,[0,0,0],[.25,-1.3,.1]);
 const sp=M3(new THREE.TubeGeometry(new Spirala(.5,.5,.98,5.4),400,.068,12,false),MK.pruzina());sp.position.y=-.01;P('1','Pružina (411-030)',sp,[1.5,.2,0],[.5,.1,0]);
 const vl=vlnovec([[0,-.3,0],[0,.45,0]],.14,MG.plast(0x141517),10);P('9','Prachová manžeta',vl,[-1.0,.2,0],[.15,.1,0]);
 const dz=new THREE.Group();dz.add(lathe([[.055,.3],[.1,.32],[.115,.4],[.09,.47],[.115,.55],[.1,.6],[.055,.62]],MK.pena(),32));P('3','Doraz tlumiče',dz,[-1.0,.9,0],[.11,.45,0]);
 const o13=lathe([[.2,.47],[.5,.47],[.52,.5],[.5,.53],[.2,.53]],MB.guma(),56);P('13','Opěrný prvek pružiny',G(o13),[0,1.0,0],[.5,.5,0]);
 const l2=new THREE.Group();l2.add(lathe([[.12,.56],[.36,.56],[.38,.6],[.36,.66],[.12,.66]],MG.plast(0x1c1d20),48));l2.add(lathe([[.12,.58],[.2,.58],[.2,.64],[.12,.64]],MB.zinek(),32));P('2','Axiální ložisko uložení',l2,[0,1.4,0],[.37,.62,0]);
 const u4=new THREE.Group();u4.add(lathe([[.06,.68],[.42,.68],[.46,.72],[.4,.86],[.22,.9],[.06,.9]],MB.guma(),56));
 const fl=new THREE.Shape();for(let i=0;i<3;i++){const a=i/3*PI*2+PI/2,b=a+PI/3;fl[i?'lineTo':'moveTo'](Math.cos(a)*.62,Math.sin(a)*.62);fl.lineTo(Math.cos(b)*.4,Math.sin(b)*.4)}fl.closePath();
 for(let i=0;i<3;i++){const a=i/3*PI*2+PI/2;fl.holes.push(circlePath(Math.cos(a)*.5,Math.sin(a)*.5,.045,true))}
 u4.add(at(M3(exZ(fl,.04,.01,24).rotateX(-PI/2),MB.plech()),0,.86,0));P('4','Horní uložení vzpěry',u4,[0,1.85,0],[.55,.85,0]);
 const m5=matice(.14);m5.rotation.x=-PI/2;m5.position.y=.92;P('5','Matice M14×1,5',m5,[0,2.25,0],[.12,.05,0]);
 const k6=lathe([[0,1.03],[.12,1.03],[.15,.98],[.15,.94],[0,.94]],MG.plast(0x18191b),32);P('6','Krytka',G(k6),[0,2.6,0],[.15,.98,0]);
 const s7=new THREE.Group();for(let i=0;i<3;i++){const a=i/3*PI*2+PI/2,b=sroubPrir(.39,.08);b.rotation.x=PI/2;b.position.set(Math.cos(a)*.5,1.25,-Math.sin(a)*.5);s7.add(b)}P('7','Šroub M8×39 (3×)',s7,[0,2.4,0],[.5,1.27,0]);
 const s10=sroubPrir(.8,.12);s10.rotation.y=PI/2;s10.position.set(-.45,-1.75,.33);P('10','Šroub svěrného spoje M12×1,5×80',s10,[-.8,-.3,.4],[0,0,0]);
 const m11=matice(.12);m11.rotation.y=PI/2;m11.position.set(.42,-1.75,.33);P('11','Matice M12×1,5',m11,[.7,-.3,.4],[.06,0,0]);
 return poradi(parts)}

/* rameno MQB: lisované z plechu, přední silentblok (osa podélně), zadní hydro-silentblok s konzolou, kulový čep na třech šroubech */
function bArmE(){const{parts,P}=sada(),PI=Math.PI,lk=MK.lak();
 const O=smoothPts([[-1.15,.28],[-.85,.36],[.2,.32],[1.05,.28],[1.3,.1],[1.25,-.22],[.9,-.32],[.1,-.35],[-.45,-.6],[-.62,-1.25],[-.92,-1.42],[-1.22,-1.15],[-1.2,-.4]],80);
 const cx=-.1,cz=-.35,I=O.map(([x,z])=>[cx+(x-cx)*.93,cz+(z-cz)*.93]);
 const r=new THREE.Group();r.add(M3(exS(O,.05,null,.01).rotateX(PI/2),lk));r.add(M3(exS(O,.16,[I.slice().reverse()],0).rotateX(PI/2).translate(0,-.05,0),lk));
 r.add(at(cyl(.24,.24,.36,32,lk),-1.02,-.08,.05,PI/2,0,0));r.add(at(cyl(.36,.36,.3,40,lk),-.92,-.1,-1.18));
 P('1','Rameno kompletní',r,[0,0,0],[.2,.03,-.05]);
 const b2=new THREE.Group();b2.add(at(cyl(.2,.2,.34,32,MB.guma()),0,0,0,PI/2,0,0));b2.add(at(cyl(.075,.075,.42,20,MB.zinek()),0,0,0,PI/2,0,0));b2.add(at(M3(new THREE.CylinderGeometry(.215,.215,.32,32,1,true),MB.zinek()),0,0,0,PI/2,0,0));b2.position.set(-1.02,-.08,.05);
 P('2','Silentblok přední',b2,[-.9,0,.6],[0,.2,0]);
 const b3=new THREE.Group();b3.add(at(cyl(.32,.32,.28,40,MB.guma()),0,0,0));b3.add(at(cyl(.1,.1,.36,20,MB.zinek()),0,0,0));b3.add(at(M3(new THREE.CylinderGeometry(.34,.34,.27,40,1,true),MB.zinek()),0,0,0));
 b3.add(at(M3(exS([[-.55,-.16],[.55,-.16],[.55,.16],[-.55,.16]],.04,[[[-.47,-.05],[-.37,-.05],[-.37,.05],[-.47,.05]].reverse(),[[.37,-.05],[.47,-.05],[.47,.05],[.37,.05]].reverse()],.01).rotateX(PI/2),MB.plech()),0,.2,0));b3.position.set(-.92,-.1,-1.18);
 P('3','Silentblok zadní s konzolou',b3,[-.8,0,-.7],[.35,.1,0]);
 const k12=new THREE.Group();k12.add(at(cyl(.24,.24,.05,32,MB.zinek()),0,0,0));k12.add(at(M3(new THREE.SphereGeometry(.2,24,16,0,PI*2,0,PI/2),MB.zinek()),0,.02,0));
 k12.add(lathe([[.0,.2],[.15,.2],[.12,.3],[.07,.38],[.06,.38],[0,.38]],MB.guma(),24));k12.add(at(cyl(.05,.07,.25,16,MB.zinek(4)),0,.48,0));
 for(let i=0;i<3;i++){const a=i/3*PI*2+.4;k12.add(at(cyl(.035,.035,.2,12,MB.zinek(3)),Math.cos(a)*.17,-.1,Math.sin(a)*.17))}k12.position.set(1.0,.06,0);
 P('12','Kulový čep',k12,[0,.9,0],[.2,.4,0]);
 const m14=new THREE.Group();for(let i=0;i<3;i++){const a=i/3*PI*2+.4,m=matice(.08);m.rotation.x=PI/2;m.position.set(1.0+Math.cos(a)*.17,-.26,Math.sin(a)*.17);m14.add(m)}P('14','Matice M10 (3×)',m14,[0,-.6,0],[1.17,-.3,0]);
 const m13=matice(.12);m13.rotation.x=-PI/2;m13.position.set(1.0,.62,0);P('13','Matice kulového čepu M12×1,5',m13,[0,1.5,0],[.06,.05,0]);
 const s4=sroubPrir(.8,.12);s4.position.set(-1.02,-.08,-.38);P('4','Šroub M12×1,5×80',s4,[-.9,0,-.4],[0,0,0]);
 const m6=matice(.12);m6.position.set(-1.02,-.08,.3);P('6','Matice M12×1,5',m6,[-.9,0,1.0],[0,.1,.05]);
 const s5=new THREE.Group();[-.42,.42].forEach(x=>{const b=sroubPrir(.8,.12);b.rotation.x=PI/2;b.position.set(-.92+x,.35,-1.18);s5.add(b)});P('5','Šroub M12×1,5×80 (2×)',s5,[-.8,.8,-.7],[-.5,.4,-1.18]);
 return poradi(parts)}

/* tyčka stabilizátoru MQB: plastové tělo, dva kulové čepy s manžetami, matice; konec stabilizátoru jako okolí */
function bStabE(){const{parts,P}=sada(),PI=Math.PI;
 const t=new THREE.Group(),pl=MG.plast(0x1a1b1e);t.add(at(cyl(.07,.07,2.2,20,pl),0,0,0));for(let i=0;i<5;i++)t.add(at(box(.03,.3,.16,pl),0,-.8+i*.4,0));
 [[1.15,1],[-1.15,-1]].forEach(([y,k])=>{t.add(at(M3(new THREE.SphereGeometry(.16,24,16),pl),0,y,0));t.add(at(cyl(.1,.13,.14,24,MB.guma()),k*.14,y,0,0,0,PI/2));t.add(at(cyl(.06,.06,.08,6,MB.zinek()),k*.24,y,0,0,0,PI/2));t.add(at(cyl(.055,.055,.3,16,MB.zinek(5)),k*.42,y,0,0,0,PI/2))});
 P('18','Tyčka stabilizátoru',t,[0,0,0],[.07,.5,0]);
 [[1.15,1],[-1.15,-1]].forEach(([y,k])=>{const m=matice(.12);m.rotation.y=k*PI/2;m.position.set(k*.5,y,0);P('19','Matice M12×1,5',m,[k*.6,0,0],[k*.1,.08,0])});
 const st=new THREE.Group(),lk=MK.lak();st.add(tube([[-.6,-1.15,0],[-1.0,-1.25,.1],[-1.6,-1.3,.6],[-1.9,-1.3,1.4]],.11,lk));st.add(at(box(.08,.32,.34,lk),-.6,-1.15,0));
 st.add(at(box(.4,.25,.22,MB.guma()),-1.75,-1.3,1.0,0,.6,0));P('16','Stabilizátor (okolí)',st,[-.4,0,0],[-1.6,-1.15,.6]);
 const s17=new THREE.Group();[-.13,.13].forEach(dz=>{const b=sroubPrir(.7,.08);b.rotation.x=PI/2;b.position.set(-1.75,-.95,1.0+dz*2.2);s17.add(b)});P('17','Šroub M8×70 držáku stabilizátoru',s17,[0,.5,0],[-1.75,-.9,1.0]);
 return poradi(parts)}

/* těhlice a přední ložisko: náboj s přírubou (závitové otvory pro šrouby kola), ložisko na 3 šroubech, šroub hnací hřídele */
function bHubE(){const{parts,P}=sada(),PI=Math.PI,li=MH.litina();
 const n=new THREE.Group();n.add(rotZ([[.15,0],[.7,0],[.72,.03],[.72,.1],[.3,.12],[.3,.24],[.27,.27],[.15,.27]],72,MB.trecny()));
 const dz=[];for(let i=0;i<5;i++){const a=i/5*PI*2+PI/2;dz.push(new THREE.CylinderGeometry(.065,.065,.13,20).rotateX(PI/2).translate(Math.cos(a)*.56,Math.sin(a)*.56,.06))}n.add(M3(merge(dz),MG.plast(0x111214)));
 n.add(rotZ([[.18,-.5],[.45,-.5],[.45,-.06],[.2,-.02],[.18,-.02]],56,MB.zinek()));
 const fl=new THREE.Shape();for(let i=0;i<3;i++){const a=i/3*PI*2+PI/6;fl[i?'lineTo':'moveTo'](Math.cos(a)*.66,Math.sin(a)*.66);fl.lineTo(Math.cos(a+PI/3)*.47,Math.sin(a+PI/3)*.47)}fl.closePath();fl.holes.push(circlePath(0,0,.44,true));
 for(let i=0;i<3;i++){const a=i/3*PI*2+PI/6;fl.holes.push(circlePath(Math.cos(a)*.56,Math.sin(a)*.56,.06,true))}n.add(at(M3(exZ(fl,.08,.01,24),MB.zinek()),0,0,-.3));
 n.add(at(M3(exZ(vysec(.2,.32,0,PI*2),.03,0,48),MG.plast(0x202124)),0,0,-.53));
 P('9','Ložisko předního kola s nábojem',n,[0,0,.9],[.7,.3,.05]);
 const t8=new THREE.Group();t8.add(at(M3(exZ((()=>{const s=new THREE.Shape();s.absarc(0,0,.78,0,PI*2,false);s.holes.push(circlePath(0,0,.46,true));for(let i=0;i<3;i++){const a=i/3*PI*2+PI/6;s.holes.push(circlePath(Math.cos(a)*.56,Math.sin(a)*.56,.07,true))}return s})(),.35,.04,48),li),0,0,-.7));
 t8.add(tube([[.2,.7,-.55],[.25,1.3,-.6],[.3,1.9,-.62]],.17,li));t8.add(at(cyl(.3,.3,.6,32,li),.3,2.15,-.62));t8.add(at(box(.08,.6,.5,li),.3,2.15,-.32));
 t8.add(tube([[-.1,-.7,-.55],[-.15,-1.15,-.6],[-.1,-1.45,-.62]],.16,li));t8.add(at(cyl(.2,.2,.18,24,li),-.1,-1.55,-.62));
 t8.add(tube([[-.65,.2,-.55],[-1.2,.3,-.65],[-1.55,.25,-.7]],.11,li));t8.add(at(cyl(.12,.12,.16,24,li),-1.6,.25,-.7));
 [[.7,.62],[.7,-.62]].forEach(([x,y])=>{t8.add(at(cz(.14,.14,.3,24,li),x,y,-.55))});
 P('8','Těhlice L / P',t8,[0,0,-.6],[-1.2,.35,-.6]);
 const s10=new THREE.Group();for(let i=0;i<3;i++){const a=i/3*PI*2+PI/6,b=sroubPrir(.45,.12,null,true);b.position.set(Math.cos(a)*.56,Math.sin(a)*.56,-.76);s10.add(b)}
 P('10','Šroub ložiska M12×1,5×45, modře značený (3×)',s10,[0,0,-1.2],[.56*.87,.28,-.8]);
 const s11=new THREE.Group();s11.add(at(cz(.1,.1,.1,12,MB.zinek()),0,0,.32));s11.add(at(cz(.075,.075,.7,20,MB.zinek(8)),0,0,-.05));P('11','Šroub hnací hřídele M16×1,5×70',s11,[0,0,1.6],[.1,.05,.32]);
 return poradi(parts)}
Object.assign(B3,{strutE:bStrutE,armE:bArmE,stabE:bStabE,hubE:bHubE});
Object.assign(DRUH,{tlumice:'strutE',ramena:'armE',stab:'stabE',loziska:'hubE'});

export function stavba(id) { return (B3[DRUH[id]] || bSensor)(); }
