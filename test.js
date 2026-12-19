const vm=require('vm'),fs=require('fs');
const stub=()=>new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>0:stub(),apply:()=>stub(),set:()=>true});
class El{constructor(){this.style={};this.classList={add(){},remove(){}};this.dataset={};this.children=[];this.textContent='';this.innerHTML='';this.width=this.height=64}appendChild(c){this.children.push(c);return c}addEventListener(){}getContext(){return stub()}setAttribute(){}}
const els={},listeners={};
global.document={createElement:()=>new El(),getElementById:i=>els[i]||(els[i]=new El()),body:{prepend(){}},addEventListener:(t,f)=>listeners[t]=f};
global.window=global;global.innerWidth=1280;global.innerHeight=720;global.devicePixelRatio=2;
global.navigator={hardwareConcurrency:8,deviceMemory:8};global.localStorage={_d:{},getItem(k){return this._d[k]||null},setItem(k,v){this._d[k]=v}};
global.addEventListener=()=>{};global.requestAnimationFrame=()=>{};global.setTimeout=(f)=>{global._to=f};
global.performance={now:()=>0};
const THREE=global.THREE=require('./www/three.min.js');
let calls=0;THREE.CubeCamera.prototype.update=function(){calls++};
THREE.WebGLRenderer=class{constructor(){this.domElement=new El();this.shadowMap={};this.n=0}setPixelRatio(){}setSize(){}getDrawingBufferSize(v){v.set(1280,720)}setRenderTarget(){}render(){this.n++}};
vm.runInThisContext(fs.readFileSync('./www/game.js','utf8'),{filename:'game.js'});
const A=window.__argent;let t=0;const fr=(n)=>{for(let i=0;i<n;i++){t+=16.7;A.step(t)}};
const click=(a,v)=>listeners.click({target:{closest:()=>({dataset:{a,v}})}});
const ok=(c,m)=>{if(!c){console.log('FAIL',m);process.exitCode=1}else console.log('ok  ',m)};
fr(10);ok(A.state==='menu','boots into menu');
// garage: buy engine upgrade (coins 1500, cost 500)
click('garage');click('up','eng');ok(vm.runInThisContext('SV.up.gt.eng')===1&&vm.runInThisContext('SV.coins')===1000,'engine upgrade purchased');
click('gnext');click('buy');ok(!vm.runInThisContext('SV.own.rs'),'cannot buy RS without coins');
click('lobby');
for(const preset of['low','bal','ultra']){click('settings');click('pre',preset);fr(3);ok(vm.runInThisContext('presetOf()')===preset,'preset '+preset)}
click('tg','mb');ok(vm.runInThisContext('presetOf()')==='custom','toggle makes custom');click('pre','ultra');
for(let r=0;r<2;r++){
click('race',String(r));ok(A.state==='count','race '+r+' countdown');fr(300);ok(A.state==='race','race started');
vm.runInThisContext('player.ai=true;player.sk=1.3;player.st.top=95;player.st.acc=30');
let n=0,hits=0;while(A.state!=='done'&&n<40000){fr(1);n++;if(vm.runInThisContext('cars.some(c=>c.fin&&c.ai&&c===player)')&&global._to){global._to();global._to=null}}
console.log('  avg speed m/s',(A.TL*vm.runInThisContext('RACES[raceI].laps')/(A.finOrd()[0].fin)).toFixed(1));console.log('  frames',n,'sim s',(n/60).toFixed(0),'state',A.state,'finished',A.finOrd().map(c=>c.name+':'+c.fin.toFixed(0)).join(' '),'TL',Math.round(A.TL));
ok(A.state==='done','race '+r+' completes, results shown');
ok(vm.runInThisContext('SV.unl')>=2||r>0,'next race unlocked');
click('quit');
}
ok(calls>0,'reflection cube updates');
console.log('coins',vm.runInThisContext('SV.coins'),'stars',vm.runInThisContext('SV.stars'));
// manual input path
click('race','0');fr(300);vm.runInThisContext('inp.gas=1;inp.nitro=1');fr(120);ok(Math.hypot(...vm.runInThisContext('[player.vx,player.vz]'))>5,'manual input accelerates');
