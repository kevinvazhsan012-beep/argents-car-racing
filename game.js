'use strict';
/* ARGENT'S CAR RACING - offline 3D racing (three.js). Career, garage, upgrades, graphics options. */
const $=i=>document.getElementById(i),cl=(v,a,b)=>Math.max(a,Math.min(b,v)),PI=Math.PI,TAU=PI*2;
const rng=s=>()=>(s=(s*16807)%2147483647)/2147483647,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
// ---------- data
const CARS=[{id:'gt',name:'Argent GT',price:0,acc:11,top:52,grip:8,brk:26,col:0xd8201c,w:1.9,len:4.5,h:.5},
{id:'rs',name:'Raptor RS',price:12000,acc:13,top:62,grip:9,brk:30,col:0x1f6fe0,w:1.95,len:4.6,h:.45},
{id:'vx',name:'Vortex VX',price:30000,acc:15.5,top:72,grip:10,brk:34,col:0xf2b705,w:2,len:4.7,h:.42}];
const UPG=[['eng','Engine','More acceleration & top speed'],['brk','Brakes','Stronger braking'],['tir','Tires','More grip'],['nit','Nitro','Longer boost']];
const COLS=[0xd8201c,0x1f6fe0,0xf2b705,0x22aa55,0xeeeeee,0x111111,0xff7a00,0x8a2be2];
const RACES=[{n:'Green Valley Sprint',laps:3,sk:.72,seed:3,th:0,rw:600},{n:'Desert Run',laps:3,sk:.8,seed:11,th:1,rw:900},{n:'Pine Ridge',laps:3,sk:.88,seed:23,th:2,rw:1300},{n:'Frost Circuit',laps:4,sk:.94,seed:37,th:3,rw:1800},{n:'Neon Night Grand Prix',laps:4,sk:1,seed:51,th:4,rw:2600}];
const TH=[{g:0x4d7a3a,sky:0x8fb8e8,sun:1.1,hm:.9},{g:0xc9a566,sky:0xe8c89a,sun:1.3,hm:1},{g:0x2f5a2c,sky:0x7aa0b8,sun:.9,hm:.8},{g:0xe8eef2,sky:0xbcd0e0,sun:1,hm:1},{g:0x1b2a1b,sky:0x0a0f1f,sun:.3,hm:.45}];
const AIN=['Rex','Mira','Dante'],AIC=[0x22aa55,0xeeeeee,0xff7a00];
let SV={coins:1500,car:'gt',own:{gt:1},up:{},col:{},unl:1,stars:[0,0,0,0,0],g:null};
try{Object.assign(SV,JSON.parse(localStorage.getItem('argentRace')))}catch(e){}
const store=()=>{try{SV.g=G;localStorage.setItem('argentRace',JSON.stringify(SV))}catch(e){}};
const carDef=id=>CARS.find(c=>c.id===id);
function stats(id){const d=carDef(id),u=SV.up[id]||{},e=u.eng||0,b=u.brk||0,t=u.tir||0,n=u.nit||0;return{acc:d.acc*(1+.07*e),top:d.top*(1+.04*e),brk:d.brk*(1+.08*b),grip:d.grip*(1+.06*t),nd:.3/(1+.25*n)}}
const upCost=l=>Math.round(500*(l+1)*(1+l*.4)),paintOf=id=>SV.col[id]??carDef(id).col;
// ---------- graphics settings
const PRE={low:{res:.6,shadows:0,refl:0,part:1,hdr:0,mb:0,auto:1},bal:{res:.75,shadows:1,refl:0,part:1,hdr:1,mb:0,auto:1},ultra:{res:1,shadows:1,refl:1,part:1,hdr:1,mb:1,auto:0}};
const weak=(navigator.hardwareConcurrency||8)<=4||(navigator.deviceMemory||4)<=3;
let G=Object.assign({fps:0},PRE[weak?'low':'bal'],SV.g||{});
const presetOf=()=>{for(const k in PRE)if(Object.keys(PRE[k]).every(p=>PRE[k][p]===G[p]))return k;return'custom'};
let curRes=G.res;
// ---------- renderer / scene
const RD=new THREE.WebGLRenderer({antialias:true,powerPreference:'high-performance'});document.body.prepend(RD.domElement);
const S=new THREE.Scene(),cam=new THREE.PerspectiveCamera(60,1,.1,1600);S.add(cam);
const hemi=new THREE.HemisphereLight(0xffffff,0x556644,.9),sun=new THREE.DirectionalLight(0xfff0d8,1.1);Object.assign(sun.shadow.camera,{left:-45,right:45,top:45,bottom:-45,far:260});S.add(hemi,sun,sun.target);
const envC=document.createElement('canvas');envC.width=128;envC.height=64;{const x=envC.getContext('2d'),g=x.createLinearGradient(0,0,0,64);g.addColorStop(0,'#6fa8ff');g.addColorStop(.5,'#e8f0ff');g.addColorStop(.52,'#555');g.addColorStop(1,'#222');x.fillStyle=g;x.fillRect(0,0,128,64)}
const envT=new THREE.CanvasTexture(envC);envT.mapping=THREE.EquirectangularReflectionMapping;
const dotC=document.createElement('canvas');dotC.width=dotC.height=32;{const x=dotC.getContext('2d'),g=x.createRadialGradient(16,16,0,16,16,16);g.addColorStop(0,'rgba(255,255,255,1)');g.addColorStop(1,'rgba(255,255,255,0)');x.fillStyle=g;x.fillRect(0,0,32,32)}
const dotT=new THREE.CanvasTexture(dotC);
const GB=new THREE.BoxGeometry(1,1,1),GY=new THREE.CylinderGeometry(1,1,1,16),SH=new Set([GB,GY]);
const MAT=(c,r=.6,m=.1)=>new THREE.MeshStandardMaterial({color:c,roughness:r,metalness:m});
const glassM=MAT(0x0a1420,.1,.8),darkM=MAT(0x1a1a1c,.6,.3),tireM=MAT(0x0b0b0b,.9,0),rimM=MAT(0xc8c8d0,.3,.9),headM=new THREE.MeshStandardMaterial({color:0xfff2c0,emissive:0xfff2c0,emissiveIntensity:.8});
function applyG(){curRes=Math.min(curRes,G.res);setRes();RD.shadowMap.enabled=!!G.shadows;sun.castShadow=!!G.shadows;const sz=G.res>=1?2048:1024;if(sun.shadow.mapSize.x!==sz){sun.shadow.mapSize.set(sz,sz);if(sun.shadow.map){sun.shadow.map.dispose();sun.shadow.map=null}}
RD.toneMapping=G.hdr?THREE.ACESFilmicToneMapping:THREE.NoToneMapping;RD.toneMappingExposure=1.15;pts.visible=!!G.part;pRT.samples=G.res>=1?4:2;setRefl();S.traverse(o=>{if(o.material)[].concat(o.material).forEach(m=>m.needsUpdate=true)});$('fps').style.display=G.fps?'block':'none';store()}
function setRes(){RD.setPixelRatio(Math.min(devicePixelRatio||1,2)*curRes);RD.setSize(innerWidth,innerHeight,false);cam.aspect=innerWidth/innerHeight;cam.updateProjectionMatrix()}
addEventListener('resize',setRes);
// post pass (motion blur)
const pRT=new THREE.WebGLRenderTarget(4,4),pS=new THREE.Scene(),pCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1),v2=new THREE.Vector2();
const pq=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({uniforms:{t:{value:null},k:{value:0}},depthTest:false,depthWrite:false,
vertexShader:'varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}',
fragmentShader:'uniform sampler2D t;uniform float k;varying vec2 u;void main(){vec2 c=u-.5;vec3 s=vec3(0.);for(int i=0;i<8;i++){s+=texture2D(t,u-c*float(i)/7.*k).rgb;}gl_FragColor=vec4(s/8.,1.);\n#include <tonemapping_fragment>\n}'}));pq.frustumCulled=false;pS.add(pq);
// particles (single draw call)
const PN=140,pP=new Float32Array(PN*3).fill(-999),pC=new Float32Array(PN*3),pV=new Float32Array(PN*3),pL=new Float32Array(PN),pg=new THREE.BufferGeometry();
pg.setAttribute('position',new THREE.BufferAttribute(pP,3));pg.setAttribute('color',new THREE.BufferAttribute(pC,3));
const pts=new THREE.Points(pg,new THREE.PointsMaterial({size:2,map:dotT,vertexColors:true,transparent:true,opacity:.7,depthWrite:false}));pts.frustumCulled=false;S.add(pts);
let pi=0;function emit(x,y,z,c,n,sp,up=1){if(!G.part)return;for(let k=0;k<n;k++){const i=pi++%PN;pP[i*3]=x;pP[i*3+1]=y;pP[i*3+2]=z;pV[i*3]=(Math.random()-.5)*sp;pV[i*3+1]=Math.random()*sp*.5*up+.5;pV[i*3+2]=(Math.random()-.5)*sp;pC[i*3]=(c>>16&255)/255;pC[i*3+1]=(c>>8&255)/255;pC[i*3+2]=(c&255)/255;pL[i]=.8}}
function updPart(dt){for(let i=0;i<PN;i++)if(pL[i]>0){pL[i]-=dt;for(let k=0;k<3;k++)pP[i*3+k]+=pV[i*3+k]*dt;if(pL[i]<=0)pP[i*3+1]=-999}pg.attributes.position.needsUpdate=true;pg.attributes.color.needsUpdate=true}
// reflections
let cubeRT=null,cubeCam=null;
function setRefl(){if(G.refl&&!cubeRT){cubeRT=new THREE.WebGLCubeRenderTarget(128);cubeCam=new THREE.CubeCamera(.5,600,cubeRT);S.add(cubeCam)}else if(!G.refl&&cubeRT){cubeRT.dispose();S.remove(cubeCam);cubeRT=cubeCam=null}
if(typeof showCar!=='undefined'&&showCar)showCar.m.paint.envMap=cubeRT?cubeRT.texture:envT;if(typeof player!=='undefined'&&player)player.m.paint.envMap=cubeRT?cubeRT.texture:envT}
// ---------- car model
function mkCarMesh(def,color){const g=new THREE.Group(),b=new THREE.Group();g.add(b);const paint=new THREE.MeshStandardMaterial({color,roughness:.25,metalness:.6,envMap:envT}),wh=[];
const bx=(sx,sy,sz,x,y,z,m)=>{const o=new THREE.Mesh(GB,m);o.scale.set(sx,sy,sz);o.position.set(x,y,z);o.castShadow=true;b.add(o);return o};
bx(def.w,def.h,def.len,0,.55,0,paint);bx(def.w*.84,.45,def.len*.45,0,.55+def.h/2+.18,-.2,glassM);bx(def.w*.8,.06,def.len*.4,0,.55+def.h/2+.42,-.2,paint);bx(def.w,.05,.45,0,def.h+.8,-def.len/2+.15,darkM);
bx(.45,.12,.05,.7,.65,def.len/2,headM);bx(.45,.12,.05,-.7,.65,def.len/2,headM);const bl=new THREE.MeshStandardMaterial({color:0x800000,emissive:0xff0000,emissiveIntensity:.2});bx(.5,.1,.05,.7,.7,-def.len/2,bl);bx(.5,.1,.05,-.7,.7,-def.len/2,bl);
[[1,1.4],[-1,1.4],[1,-1.4],[-1,-1.4]].forEach((w,i)=>{const piv=new THREE.Group(),sp=new THREE.Group(),t=new THREE.Mesh(GY,tireM),r=new THREE.Mesh(GY,rimM),m=new THREE.Mesh(GB,darkM);t.scale.set(.36,.3,.36);r.scale.set(.22,.31,.22);m.scale.set(.32,.35,.06);t.rotation.z=r.rotation.z=PI/2;t.castShadow=true;sp.add(t,r,m);piv.add(sp);piv.position.set(w[0]*(def.w/2),.36,w[1]);g.add(piv);wh.push({piv,sp,front:i<2})});
return{g,b,paint,wh,bl}}
// cockpit rig (steering wheel + driver's hands)
const rig=new THREE.Group(),wheel=new THREE.Group();cam.add(rig);rig.visible=false;
{wheel.add(new THREE.Mesh(new THREE.TorusGeometry(.22,.03,8,24),MAT(0x111111,.6,.2)));[-1,1].forEach(s=>{const h=new THREE.Mesh(new THREE.SphereGeometry(.05,10,8),MAT(0xd9a679,.8,0));h.position.set(s*.2,0,.02);wheel.add(h);const f=new THREE.Mesh(new THREE.CylinderGeometry(.03,.035,.3,8),MAT(0x303a4a,.8,0));f.position.set(s*.22,-.14,.12);f.rotation.set(.9,0,-s*.15);wheel.add(f)});
wheel.position.set(0,-.36,-.65);wheel.rotation.x=-.5;rig.add(wheel);const d=new THREE.Mesh(new THREE.BoxGeometry(1.4,.25,.5),MAT(0x15161a,.5,.2));d.position.set(0,-.6,-.8);rig.add(d)}
// ---------- showroom
const SR=new THREE.Group();S.add(SR);let showCar=null,gc=SV.car;
{const f=new THREE.Mesh(GY,MAT(0x101216,.2,.8));f.scale.set(9,.1,9);f.position.y=-.05;f.receiveShadow=true;SR.add(f);const r=new THREE.Mesh(GY,new THREE.MeshBasicMaterial({color:0xff5a1a}));r.scale.set(9.2,.02,9.2);r.position.y=-.06;SR.add(r)}
function showroomCar(id){if(showCar)SR.remove(showCar.m.g);showCar={m:mkCarMesh(carDef(id),paintOf(id))};SR.add(showCar.m.g);if(cubeRT)showCar.m.paint.envMap=cubeRT.texture}
// ---------- track
let W=new THREE.Group(),P=[],Tn=[],Nn=[],NS=360,TL=0,TW=16,trk=null,mini=null;S.add(W);
function disposeW(){W.traverse(o=>{if(o.geometry&&!SH.has(o.geometry))o.geometry.dispose();if(o.material&&!o.userData.keep)[].concat(o.material).forEach(m=>m.dispose())});S.remove(W);W=new THREE.Group();S.add(W)}
function ribbon(o0,o1,y,col,skip){const pos=[],idx=[],cols=[];for(let i=0;i<=NS;i++){const k=i%NS,p=P[k],n=Nn[k];pos.push(p.x+n.x*o0,y,p.z+n.z*o0,p.x+n.x*o1,y,p.z+n.z*o1);if(col){const c=col(i);cols.push(...c,...c)}}
for(let i=0;i<NS;i++){if(skip&&skip(i))continue;const a=i*2;idx.push(a,a+2,a+1,a+1,a+2,a+3)}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));if(col)g.setAttribute('color',new THREE.Float32BufferAttribute(cols,3));g.setIndex(idx);g.computeVertexNormals();return g}
function buildTrack(R){disposeW();const th=TH[R.th],r=rng(R.seed),N=11,pp=[];for(let i=0;i<N;i++){const a=i/N*TAU,rad=250*(1+(r()-.5)*.42);pp.push(new THREE.Vector3(Math.cos(a)*rad,0,Math.sin(a)*rad))}
const cv=new THREE.CatmullRomCurve3(pp,true,'centripetal');TL=cv.getLength();P=[];Tn=[];Nn=[];for(let i=0;i<NS;i++){const t=i/NS;P.push(cv.getPointAt(t));const T=cv.getTangentAt(t);T.y=0;T.normalize();Tn.push(T);Nn.push(new THREE.Vector3(T.z,0,-T.x))}
S.background=new THREE.Color(th.sky);S.fog=new THREE.Fog(th.sky,120,760);sun.intensity=th.sun;hemi.intensity=th.hm;
const gnd=new THREE.Mesh(new THREE.PlaneGeometry(3000,3000),MAT(th.g,1,0));gnd.rotation.x=-PI/2;gnd.receiveShadow=true;W.add(gnd);
const road=new THREE.Mesh(ribbon(-TW/2,TW/2,.05,i=>{const k=(i>>2)%2?.17:.19;return[k,k,k+.02]}),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.9}));road.receiveShadow=true;W.add(road);
W.add(new THREE.Mesh(ribbon(-.25,.25,.07,null,i=>(i>>1)%2),new THREE.MeshBasicMaterial({color:0xffffff})));
const kc=i=>(i>>1)%2?[.9,.1,.1]:[.95,.95,.95],kmat=new THREE.MeshBasicMaterial({vertexColors:true});W.add(new THREE.Mesh(ribbon(TW/2,TW/2+1.2,.07,kc),kmat),new THREE.Mesh(ribbon(-TW/2-1.2,-TW/2,.07,kc),kmat));
// barriers (instanced)
const D=new THREE.Object3D(),bar=new THREE.InstancedMesh(GB,MAT(0xffffff,.7,0),NS),off=TW/2+4.5;let bi=0;
for(let i=0;i<NS;i+=2)for(const s of[1,-1]){const p=P[i];D.position.set(p.x+Nn[i].x*off*s,.55,p.z+Nn[i].z*off*s);D.rotation.set(0,Math.atan2(Tn[i].x,Tn[i].z),0);D.scale.set(.6,1.1,TL/NS*2.1);D.updateMatrix();bar.setMatrixAt(bi,D.matrix);bar.setColorAt(bi++,new THREE.Color((i>>1)%2?0xd01c1c:0xf2f2f2))}
bar.count=bi;W.add(bar);
// start line + gantry
const c=document.createElement('canvas');c.width=64;c.height=8;{const x=c.getContext('2d');for(let i=0;i<16;i++)for(let j=0;j<2;j++){x.fillStyle=(i+j)%2?'#fff':'#111';x.fillRect(i*4,j*4,4,4)}}
const ct=new THREE.CanvasTexture(c),sl=new THREE.Mesh(new THREE.PlaneGeometry(TW,2),new THREE.MeshBasicMaterial({map:ct}));sl.position.set(P[0].x,.09,P[0].z);sl.rotation.set(-PI/2,0,0);sl.rotation.order='YXZ';sl.rotation.y=Math.atan2(Tn[0].x,Tn[0].z);W.add(sl);
const gm=MAT(0xff5a1a,.5,.2);for(const s of[1,-1]){const q=new THREE.Mesh(GB,gm);q.scale.set(.8,9,.8);q.position.set(P[0].x+Nn[0].x*(TW/2+2)*s,4.5,P[0].z+Nn[0].z*(TW/2+2)*s);W.add(q)}
const bn=new THREE.Mesh(GB,gm);bn.scale.set(TW+5,1.6,.8);bn.position.set(P[0].x,9,P[0].z);bn.rotation.y=Math.atan2(Tn[0].x,Tn[0].z);W.add(bn);
// scenery
const cnt=G.res<.7?70:150,cf=R.th===1?new THREE.DodecahedronGeometry(2.2):new THREE.ConeGeometry(2.6,7,7),sc=new THREE.InstancedMesh(cf,MAT(R.th===1?0x8a6a40:R.th===3?0xdfe8ee:R.th===4?0x1a3a22:0x2d6a30,1,0),cnt);let n=0;const rr=rng(R.seed+5);
for(let t=0;t<cnt*4&&n<cnt;t++){const x=(rr()-.5)*1000,z=(rr()-.5)*1000;let ok=true;for(let i=0;i<NS;i+=3)if((P[i].x-x)**2+(P[i].z-z)**2<(TW/2+16)**2){ok=false;break}if(!ok)continue;D.position.set(x,R.th===1?1:3.5,z);D.rotation.set(0,rr()*6,0);D.scale.setScalar(.8+rr()*.8);D.updateMatrix();sc.setMatrixAt(n++,D.matrix)}
sc.count=n;sc.castShadow=false;W.add(sc);
const mc=new THREE.InstancedMesh(new THREE.ConeGeometry(1,1,6),MAT(R.th===3?0xdfe8ee:0x6d7078,1,0),14);for(let i=0;i<14;i++){const a=i/14*TAU;D.position.set(Math.cos(a)*850,60,Math.sin(a)*850);D.rotation.set(0,0,0);D.scale.set(200+rr()*120,150+rr()*130,200+rr()*120);D.updateMatrix();mc.setMatrixAt(i,D.matrix)}W.add(mc);
// minimap
const mcv=document.createElement('canvas');mcv.width=mcv.height=140;const x=mcv.getContext('2d');x.strokeStyle='#fff';x.lineWidth=4;x.beginPath();P.forEach((p,i)=>{const q=m2(p);i?x.lineTo(q[0],q[1]):x.moveTo(q[0],q[1])});x.closePath();x.stroke();mini=mcv}
const m2=p=>[70+p.x*.26,70+p.z*.26];
// ---------- cars & physics
let cars=[],player=null,state='menu',cdT=0,raceT=0,raceI=0,finOrd=[],lapT=0,bestLap=0,msgT=0,camMode=0,shake=0,camH=0,spd=0,scrN='';
const inp={};
function spawn(R){cars.forEach(c=>S.remove(c.m.g));cars=[];const st=stats(SV.car),slots=[[0,1],[0,-1],[1,1],[1,-1]],order=[0,1,2,3];
for(let i=0;i<4;i++){const isP=i===3,def=isP?carDef(SV.car):CARS[(i+1)%3],m=mkCarMesh(def,isP?paintOf(SV.car):AIC[i]);const sl=slots[i];
const c={m,ai:!isP,name:isP?'YOU':AIN[i],st:isP?st:{acc:11+raceI*1.2,top:55+raceI*5,brk:26,grip:8.5,nd:.35},in:{},steer:0,vx:0,vz:0,nit:1,rpm:800,spin:0,fin:0,off:(Math.random()-.5)*5,sk:R.sk*(.96+Math.random()*.06),mx:0};
const back=7+sl[0]*8,lat=sl[1]*3.6,p=P[0].clone().addScaledVector(Tn[0],-back).addScaledVector(Nn[0],lat);c.x=p.x;c.z=p.z;c.h=Math.atan2(Tn[0].x,Tn[0].z);const bs=Math.round(back/(TL/NS));c.idx=(NS-bs)%NS;c.tot=-bs;c.m.g.position.set(c.x,0,c.z);c.m.g.rotation.y=c.h;S.add(c.m.g);cars.push(c)}
player=cars[3];setRefl()}
const NOP={gas:0,brake:0,steer:0,nit:0,hb:0};
function aiDrive(c,dt){const v=Math.hypot(c.vx,c.vz),la=cl(Math.round(v*.25)+3,4,20),j=(c.idx+la)%NS,tp=P[j].clone().addScaledVector(Nn[j],c.off),err=wrap(Math.atan2(tp.x-c.x,tp.z-c.z)-c.h);
const ang=Math.acos(cl(Tn[c.idx].dot(Tn[(c.idx+12)%NS]),-1,1));let rb=1;if(player&&c!==player){const d=(c.tot-player.tot)*TL/NS;rb=d>90?.93:d<-90?1.06:1}
const tv=c.st.top*c.sk*rb*(1-cl(ang*.9,0,.6));c.in={gas:v<tv?1:0,brake:v>tv*1.08?1:0,steer:cl(-err*2,-1,1),nit:v>tv*.9&&ang<.12&&c.nit>.4?1:0,hb:0}}
function step(c,dt,frozen){const s=c.st,i=frozen?NOP:c.in,sh=Math.sin(c.h),ch=Math.cos(c.h);let vf=c.vx*sh+c.vz*ch,vl=c.vx*ch-c.vz*sh;
const top=s.top,gmx=[.17,.3,.46,.64,.82,1].map(k=>k*top);let g=1;while(g<6&&gmx[g-1]<Math.abs(vf)*1.04)g++;
const nitOn=i.nit&&c.nit>0&&i.gas,lim=gmx[g-1]*(nitOn?1.25:1),ratio=Math.abs(vf)/lim,dd=Math.hypot(P[c.idx].x-c.x,P[c.idx].z-c.z),off=Math.abs((c.x-P[c.idx].x)*Nn[c.idx].x+(c.z-P[c.idx].z)*Nn[c.idx].z)>TW/2+.5;
let ef=i.gas*s.acc*(1-Math.min(1,ratio*ratio));if(ratio<.15)ef*=.4+ratio*4;if(nitOn){ef*=1.8;c.nit-=dt*s.nd}else c.nit=Math.min(1,c.nit+dt*.03);c.boost=nitOn;
if(vf>lim)vf-=(vf-lim)*Math.min(1,dt*2);vf+=ef*dt;vf-=vf*(.05+(off?.55:0))*dt;
if(i.brake){if(vf>1)vf-=s.brk*dt;else vf=Math.max(-12,vf-s.acc*.4*dt)}if(i.hb){const d=7*dt;vf=Math.abs(vf)<d?0:vf-Math.sign(vf)*d}
let grip=s.grip*(1-.45*Math.min(1,Math.abs(vf)/top));if(i.hb)grip=1.2;if(off)grip=Math.min(grip,3.5);vl*=Math.exp(-grip*dt);
c.vx=sh*vf+ch*vl;c.vz=ch*vf-sh*vl;c.steer+=(i.steer*.5/(1+Math.abs(vf)/22)-c.steer)*Math.min(1,dt*7);const yaw=-vf/2.7*Math.tan(c.steer)*(i.hb?1.5:1);c.h+=yaw*dt;c.x+=c.vx*dt;c.z+=c.vz*dt;
c.vf=vf;c.vl=vl;c.off_=off;c.rpm+=((i.gas?900:800)+Math.min(1,ratio)*5200*(i.gas?1:.5)-c.rpm)*Math.min(1,dt*8);c.gear=vf<-1?-1:g;
// progress
let bd=1e9,bi=c.idx;for(let k=-6;k<=14;k++){const j=(c.idx+k+NS)%NS,q=(P[j].x-c.x)**2+(P[j].z-c.z)**2;if(q<bd){bd=q;bi=j}}let dl=bi-c.idx;if(dl>NS/2)dl-=NS;if(dl<-NS/2)dl+=NS;c.tot+=dl;c.idx=bi;c.dl=dl;
// walls
const lat=(c.x-P[bi].x)*Nn[bi].x+(c.z-P[bi].z)*Nn[bi].z,wl=TW/2+4;if(Math.abs(lat)>wl){const sg=Math.sign(lat),ex=Math.abs(lat)-wl;c.x-=Nn[bi].x*ex*sg;c.z-=Nn[bi].z*ex*sg;const vn=(c.vx*Nn[bi].x+c.vz*Nn[bi].z)*sg;if(vn>0){c.vx-=1.5*vn*Nn[bi].x*sg;c.vz-=1.5*vn*Nn[bi].z*sg;c.vx*=.9;c.vz*=.9;if(vn>4){c.hit=vn;if(c===player){shake=Math.min(.6,vn/25);thud=Math.min(1,vn/15)}emit(c.x,.6,c.z,0xdddddd,6,5)}}}
// visuals
const m=c.m;m.g.position.set(c.x,0,c.z);m.g.rotation.y=c.h;c.spin+=vf*dt;m.wh.forEach(w=>{w.sp.rotation.x=c.spin/.36;if(w.front)w.piv.rotation.y=-c.steer});
c.pt=(c.pt||0)+((-(ef-(i.brake?s.brk:0))*.004)-(c.pt||0))*Math.min(1,dt*6);c.rl=(c.rl||0)+(cl(yaw*vf*.006,-.12,.12)-(c.rl||0))*Math.min(1,dt*6);m.b.rotation.x=cl(c.pt,-.08,.08);m.b.rotation.z=c.rl;m.bl.emissiveIntensity=i.brake?2:.2;
if(Math.abs(vl)>4&&Math.abs(vf)>8&&Math.random()<.7){const q=c.m.wh[2];q.piv.getWorldPosition(wv);emit(wv.x,.3,wv.z,0xcccccc,2,3)}else if(off&&Math.abs(vf)>8&&Math.random()<.5){const q=c.m.wh[3];q.piv.getWorldPosition(wv);emit(wv.x,.3,wv.z,TH[RACES[raceI].th].g>0x888888?0xb09a70:0x7a6a4a,2,3)}
if(nitOn&&Math.random()<.8){const bk=c.m.g.localToWorld(new THREE.Vector3(0,.6,-2.5));emit(bk.x,bk.y,bk.z,0xff8a20,2,2,.3)}}
const wv=new THREE.Vector3();
function carHit(){for(let a=0;a<4;a++)for(let b=a+1;b<4;b++){const A=cars[a],B_=cars[b],dx=B_.x-A.x,dz=B_.z-A.z,d=Math.hypot(dx,dz);if(d<2.3&&d>0){const nx=dx/d,nz=dz/d,p=(2.3-d)/2;A.x-=nx*p;A.z-=nz*p;B_.x+=nx*p;B_.z+=nz*p;const rv=(B_.vx-A.vx)*nx+(B_.vz-A.vz)*nz;if(rv<0){const j=-rv*.6;A.vx-=j*nx;A.vz-=j*nz;B_.vx+=j*nx;B_.vz+=j*nz;if(-rv>3&&(A===player||B_===player)){shake=Math.min(.5,-rv/20);thud=Math.min(1,-rv/12)}}}}}
// ---------- race flow
function startRace(i){raceI=i;scr('');state='load';SR.visible=false;buildTrack(RACES[i]);spawn(RACES[i]);applyG();finOrd=[];lastCd=4;raceT=0;lapT=0;bestLap=0;cdT=3.6;state='count';$('hud').style.display='block';$('ctl').style.display='flex';player.m.g.visible=true;setCamera();say('',1)}
function endToMenu(n){state='menu';$('hud').style.display='none';$('ctl').style.display='none';cars.forEach(c=>S.remove(c.m.g));cars=[];player=null;disposeW();S.background=new THREE.Color(0x0b0d12);S.fog=null;sun.intensity=1.1;hemi.intensity=.8;SR.visible=true;gc=SV.car;showroomCar(gc);sun.castShadow=false;applyG();scr(n||'lobby')}
const rankOf=c=>{if(c.fin)return finOrd.indexOf(c)+1;let r=finOrd.length+1;for(const o of cars)if(!o.fin&&o!==c&&o.tot>c.tot)r++;return r};
function finish(c){c.fin=raceT;finOrd.push(c);if(c===player){c.ai=true;const rk=finOrd.length,mult=[1,.6,.35,.2][rk-1],R=RACES[raceI],coins=Math.round(R.rw*mult),stars=[3,2,1,0][rk-1];SV.coins+=coins;if(stars>(SV.stars[raceI]||0))SV.stars[raceI]=stars;if(rk<=3&&raceI+1>=SV.unl&&raceI<4)SV.unl=raceI+2;store();setTimeout(()=>{if(state==='race')showRes(rk,coins,stars)},1800);}}
function showRes(rk,coins,stars){state='done';const order=cars.slice().sort((a,b)=>rankOf(a)-rankOf(b));scr('res',{rk,coins,stars,order})}
function say(t,ms=2500){$('msg').textContent=t;msgT=ms/1000}
// ---------- input
const keys={ArrowLeft:'l',ArrowRight:'r',ArrowUp:'gas',ArrowDown:'brake',a:'l',d:'r',w:'gas',s:'brake',' ':'hb',Shift:'nitro'};
addEventListener('keydown',e=>{if(keys[e.key])inp[keys[e.key]]=1;if(e.key==='c')setCamera(1);if(e.key==='Escape')pause();audio()});addEventListener('keyup',e=>{if(keys[e.key])inp[keys[e.key]]=0});
function hold(el,k){const on=e=>{e.preventDefault();inp[k]=1;audio();el.classList.add('on')},off=()=>{inp[k]=0;el.classList.remove('on')};el.addEventListener('pointerdown',on);['pointerup','pointerleave','pointercancel'].forEach(n=>el.addEventListener(n,off))}
[['◀','l','big'],['▶','r','big']].forEach(a=>{const b=document.createElement('button');b.textContent=a[0];b.className=a[2];$('cL').appendChild(b);hold(b,a[1])});
[['GAS','gas','big'],['BRAKE','brake','big'],['NITRO','nitro',''],['DRIFT','hb','']].forEach(a=>{const b=document.createElement('button');b.textContent=a[0];b.className=a[2];$('cR').appendChild(b);hold(b,a[1])});
function setCamera(t){if(t)camMode^=1;rig.visible=false}
function pause(){if(state==='race'||state==='count'){state='pause';scr('pause')}}
// ---------- UI screens
const tg=(k,l,d)=>`<div class=up><span><b>${l}</b><small>${d}</small></span><button class="${G[k]?'on':''}" data-a=tg data-v=${k}>${G[k]?'ON':'OFF'}</button></div>`;
const bar=(l,v,m)=>`<div class=st><label>${l}</label><div class=bar><i style="width:${cl(v/m*100,0,100)}%"></i></div></div>`;
const TPL={
lobby:()=>`<div class=side><h1>ARGENT’S<br><span>CAR RACING</span></h1><div class=pill>🪙 ${SV.coins} · Races won ${SV.stars.filter(s=>s>0).length}/5</div><button class=pri data-a=career>▶ CAREER</button><button data-a=garage>GARAGE</button><button data-a=settings>SETTINGS</button></div>`,
career:()=>`<div class="side wide"><h2>CAREER</h2>${RACES.map((r,i)=>{const lk=i>=SV.unl;return`<button class="card" ${lk?'disabled':''} data-a=race data-v=${i}><b>${i+1}. ${r.n}</b><small>${r.laps} laps · opponents ${Math.round(r.sk*100)}% · prize up to 🪙${r.rw}</small><span>${lk?'🔒 Finish top 3 in the previous race':'★'.repeat(SV.stars[i])+'☆'.repeat(3-SV.stars[i])}</span></button>`}).join('')}<button data-a=lobby>◀ BACK</button></div>`,
garage:()=>{const d=carDef(gc),own=SV.own[gc],s=stats(gc),u=SV.up[gc]||{};return`<div class="side wide"><h2>GARAGE</h2><div class=row><button data-a=gprev>◀</button><b class=nm>${d.name}</b><button data-a=gnext>▶</button><span class=pill>🪙 ${SV.coins}</span></div>${bar('Acceleration',s.acc,22)}${bar('Top speed',s.top,100)}${bar('Handling',s.grip,16)}${bar('Braking',s.brk,50)}${bar('Nitro',1/s.nd,8)}
${own?(SV.car===gc?'<div class=pill>✔ SELECTED</div>':'<button class=pri data-a=sel>SELECT</button>'):`<button class=pri data-a=buy>BUY 🪙${d.price}</button>`}
${own?UPG.map(x=>{const l=u[x[0]]||0;return`<div class=up><span><b>${x[1]}</b><small>${x[2]}</small>${'■'.repeat(l)+'□'.repeat(5-l)}</span>${l>=5?'<em>MAX</em>':`<button data-a=up data-v=${x[0]}>🪙${upCost(l)}</button>`}</div>`}).join('')+`<div class=row>${COLS.map(c=>`<i class=sw style="background:#${c.toString(16).padStart(6,'0')}" data-a=col data-v=${c}></i>`).join('')}</div>`:''}<button data-a=lobby>◀ BACK</button></div>`},
settings:()=>`<div class="side wide"><h2>GRAPHICS</h2><div class=row>${[['low','LOW'],['bal','BALANCED'],['ultra','ULTRA']].map(p=>`<button class="${presetOf()===p[0]?'on':''}" data-a=pre data-v=${p[0]}>${p[1]}</button>`).join('')}<span class=pill>${presetOf()==='custom'?'CUSTOM':'PRESET'}</span></div>
${tg('shadows','Shadows','Car shadows · GPU cost: high')}${tg('refl','Reflections','Real-time reflections on your car · GPU cost: high')}${tg('part','Particles','Smoke, dust, nitro flames · cost: low')}${tg('hdr','HDR','Filmic tone-mapping, richer highlights · cost: low')}${tg('mb','Motion blur','Speed blur when going fast · cost: medium')}
<div class=up><span><b>Render resolution</b><small>Lower = faster, softer image · cost: very high</small></span><span class=row>${[.5,.6,.75,.9,1].map(r=>`<button class="${G.res===r?'on':''}" data-a=res data-v=${r}>${r*100}%</button>`).join('')}</span></div>
${tg('auto','Dynamic resolution','Automatically lowers resolution to hold 60 FPS')}${tg('fps','Show FPS','FPS and resolution overlay')}<button data-a=lobby>◀ BACK</button></div>`,
pause:()=>`<div class=side><h2>PAUSED</h2><button class=pri data-a=resume>RESUME</button><button data-a=retry>RESTART</button><button data-a=quit>QUIT TO LOBBY</button></div>`,
res:d=>`<div class="side wide"><h2>${['🏆 1ST PLACE','2ND PLACE','3RD PLACE','4TH PLACE'][d.rk-1]}</h2><div class=pill>+🪙${d.coins} · ${'★'.repeat(d.stars)||'no stars'}</div>${d.order.map((c,i)=>`<div class=up><span><b>${i+1}. ${c.name}</b></span><small>${c.fin?c.fin.toFixed(1)+' s':'racing'}</small></div>`).join('')}${d.rk<=3&&raceI<4?'<button class=pri data-a=next>NEXT RACE</button>':''}<button data-a=retry>RACE AGAIN</button><button data-a=quit>LOBBY</button></div>`};
function scr(n,d){scrN=n;const u=$('ui');u.innerHTML=n?TPL[n](d):'';u.style.display=n?'flex':'none'}
document.addEventListener('click',e=>{const a=e.target.closest&&e.target.closest('[data-a]');if(!a)return;audio();const v=a.dataset.v,k=a.dataset.a;
if(k==='career'||k==='garage'||k==='settings'||k==='lobby'){if(k==='garage'){gc=SV.car;showroomCar(gc)}if(k==='lobby'&&gc!==SV.car){gc=SV.car;showroomCar(gc)}scr(k);return}
if(k==='race')return startRace(+v);if(k==='retry')return startRace(raceI);if(k==='next')return startRace(raceI+1);if(k==='quit')return endToMenu();if(k==='resume'){state='race';scr('');return}
if(k==='gprev'||k==='gnext'){const i=CARS.findIndex(c=>c.id===gc);gc=CARS[(i+(k==='gnext'?1:2))%3].id;showroomCar(gc)}
if(k==='sel'){SV.car=gc}if(k==='buy'){const d=carDef(gc);if(SV.coins>=d.price){SV.coins-=d.price;SV.own[gc]=1;SV.car=gc}}
if(k==='up'){const u=SV.up[gc]=SV.up[gc]||{},l=u[v]||0,c=upCost(l);if(l<5&&SV.coins>=c){SV.coins-=c;u[v]=l+1}}
if(k==='col'){SV.col[gc]=+v;showCar.m.paint.color.setHex(+v)}
if(k==='pre'){Object.assign(G,PRE[v]);curRes=G.res;applyG()}if(k==='tg'){G[v]=G[v]?0:1;applyG()}if(k==='res'){G.res=curRes=+v;applyG()}
store();scr(scrN)});
// ---------- audio
let AC,eo,eg,ng,nf,thud=0;function audio(){if(AC){AC.resume();return}try{AC=new(window.AudioContext||window.webkitAudioContext)();eo=AC.createOscillator();eo.type='sawtooth';const f=AC.createBiquadFilter();f.type='lowpass';f.frequency.value=450;eg=AC.createGain();eg.gain.value=0;eo.connect(f);f.connect(eg);eg.connect(AC.destination);eo.start();
const nb=AC.createBuffer(1,AC.sampleRate,AC.sampleRate),d=nb.getChannelData(0);for(let i=0;i<d.length;i++)d[i]=Math.random()*2-1;const ns=AC.createBufferSource();ns.buffer=nb;ns.loop=true;nf=AC.createBiquadFilter();nf.type='bandpass';nf.frequency.value=1800;ng=AC.createGain();ng.gain.value=0;ns.connect(nf);nf.connect(ng);ng.connect(AC.destination);ns.start()}catch(e){AC=null}}
function beep(f,l){if(!AC)return;const o=AC.createOscillator(),g=AC.createGain();o.frequency.value=f;g.gain.value=.15;o.connect(g);g.connect(AC.destination);o.start();o.stop(AC.currentTime+l)}
// ---------- main loop
const tv=new THREE.Vector3();let last=performance.now(),acc=0,fc=0,fpsT=0,frame=0,lastCd=4;
function frameLoop(now){const dt=Math.min(.05,(now-last)/1000||.016);last=now;frame++;
if(state==='menu'){const t=now/5000;cam.position.set(Math.sin(t)*8.5,2.4,Math.cos(t)*8.5);cam.lookAt(0,.8,0);sun.position.set(6,10,6);sun.target.position.set(0,0,0);if(showCar){showCar.m.wh.forEach(w=>w.sp.rotation.x+=dt)}}
else if(state!=='pause'&&state!=='load'){race(dt)}
updPart(dt);
if(cubeRT&&frame%3===0&&((state!=='menu'&&player)||(state==='menu'&&showCar))){const t=state==='menu'?showCar.m.g:player.m.g;t.visible=false;pts.visible=false;cubeCam.position.set(t.position.x,1.3,t.position.z);cubeCam.update(RD,S);t.visible=true;pts.visible=!!G.part}
draw(dt);requestAnimationFrame(frameLoop)}
function race(dt){if(state==='count'){cdT-=dt;const n=Math.ceil(cdT);if(n!==lastCd){lastCd=n;if(n>0&&n<4){say(String(n),900);beep(440,.15)}else if(n<=0){say('GO!',1200);beep(880,.4)}}if(cdT<=0)state='race'}
else if(state==='race'||state==='done'){raceT+=dt}
const frozen=state==='count';cars.forEach(c=>{if(c.ai||state==='done')aiDrive(c,dt);else c.in={gas:inp.gas||0,brake:inp.brake||0,steer:(inp.r||0)-(inp.l||0),nit:inp.nitro||0,hb:inp.hb||0};step(c,dt,frozen)});carHit();
for(const c of cars){if(!c.fin&&c.tot>=RACES[raceI].laps*NS&&state!=='count')finish(c);}
// lap / hud
const lap=cl(Math.floor(player.tot/NS)+1,1,RACES[raceI].laps),pl=Math.floor(player.tot/NS);if(pl+1>(player.lapN||0)&&pl>=0){if(pl>0){const lt=raceT-lapT;if(!bestLap||lt<bestLap)bestLap=lt;say('LAP '+Math.min(lap,RACES[raceI].laps)+' · '+lt.toFixed(1)+' s',2500)}lapT=raceT;player.lapN=pl+1}
const cp=Math.floor(player.tot/(NS/4));if(cp>(player.cp||0)&&cp>0&&cp%4){player.cp=cp;say('CHECKPOINT',1000)}else if(cp>(player.cp||0))player.cp=cp;
if(player.dl<-0.5&&state==='race'&&Math.hypot(player.vx,player.vz)>5)say('WRONG WAY',500);
spd=Math.hypot(player.vx,player.vz);$('spd').textContent=Math.round(spd*3.6);$('gr').textContent=player.gear<0?'R':player.gear;$('rpm').style.width=cl((player.rpm-700)/5700*100,0,100)+'%';$('nit').style.width=player.nit*100+'%';
$('lap').textContent='LAP '+lap+'/'+RACES[raceI].laps;$('pos').textContent=rankOf(player)+'/4';$('tm').textContent=raceT.toFixed(1)+' s'+(bestLap?'  ·  best '+bestLap.toFixed(1):'');
if(msgT>0){msgT-=dt;if(msgT<=0)$('msg').textContent=''}
const mc=$('mini').getContext('2d');mc.clearRect(0,0,140,140);mc.drawImage(mini,0,0);cars.forEach(c=>{const q=m2({x:c.x,z:c.z});mc.fillStyle=c===player?'#ff5a1a':'#9ad';mc.beginPath();mc.arc(q[0],q[1],c===player?4:3,0,TAU);mc.fill()});
// camera
const c=player;if(camMode===1){const g=c.m.g;g.updateMatrixWorld(true);cam.position.copy(g.localToWorld(tv.set(-.4,1.15,.3)));cam.quaternion.copy(g.getWorldQuaternion(new THREE.Quaternion()));cam.rotateX(c.pt||0);rig.visible=true;wheel.rotation.z=-c.steer*3.2;}
else{rig.visible=false;const vh=spd>4?Math.atan2(c.vx,c.vz):c.h;camH+=wrap(c.h*.5+vh*.5-camH)*Math.min(1,dt*3);const a=camH+PI;tv.set(c.x+Math.sin(a)*7.5,3.2,c.z+Math.cos(a)*7.5);cam.position.lerp(tv,1-Math.exp(-dt*6));cam.lookAt(c.x+Math.sin(camH)*5,1.2,c.z+Math.cos(camH)*5)}
if(shake>0){cam.position.x+=(Math.random()-.5)*shake;cam.position.y+=(Math.random()-.5)*shake;shake=Math.max(0,shake-dt*1.5)}
cam.fov+=(62+Math.min(16,spd*.22)+(c.boost?10:0)-cam.fov)*.1;cam.updateProjectionMatrix();sun.position.set(c.x+60,90,c.z+40);sun.target.position.set(c.x,0,c.z);
if(AC&&eg){eo.frequency.value=22+c.rpm*.04;eg.gain.value=.05+(c.in.gas?.05:0);ng.gain.value=Math.max(thud*.4,Math.abs(c.vl||0)>4?.05:0);thud=Math.max(0,thud-dt*3)}
// dynamic resolution
if(G.auto&&state==='race'){acc+=dt;fc++;if(acc>1.5){const ms=acc/fc*1000;if(ms>19&&curRes>.5){curRes=Math.max(.5,+(curRes-.1).toFixed(2));setRes()}else if(ms<12.5&&curRes<G.res){curRes=Math.min(G.res,+(curRes+.05).toFixed(2));setRes()}acc=fc=0}}}
function draw(dt){const mb=G.mb&&state==='race'?cl((spd-22)/40,0,1)*.05:0;
if(mb>.002){RD.getDrawingBufferSize(v2);if(pRT.width!==v2.x||pRT.height!==v2.y)pRT.setSize(v2.x,v2.y);RD.setRenderTarget(pRT);RD.render(S,cam);RD.setRenderTarget(null);pq.material.uniforms.t.value=pRT.texture;pq.material.uniforms.k.value=mb;RD.render(pS,pCam)}else RD.render(S,cam);
fpsT+=dt;fcnt++;if(fpsT>.5){if(G.fps)$('fps').textContent=Math.round(fcnt/fpsT)+' FPS · '+Math.round(curRes*100)+'% res';fpsT=0;fcnt=0}}
let fcnt=0;
// init
$('hud').style.display='none';$('ctl').style.display='none';
S.background=new THREE.Color(0x0b0d12);applyG();showroomCar(SV.car);scr('lobby');
if(typeof window!=='undefined')window.__argent={step:frameLoop,get state(){return state},get cars(){return cars},startRace,get TL(){return TL},get NS(){return NS},finOrd:()=>finOrd};
requestAnimationFrame(frameLoop);
