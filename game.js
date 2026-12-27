import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.module.js';

const $=s=>document.querySelector(s), canvas=$('#world'), minimap=$('#minimap');
const CAR_DATA=[
 {name:'NIGHTFALL GT-R',type:'STREET // AWD',rating:'A 742',color:'#d61d32',power:565,shape:0},
 {name:'VORTEX RS',type:'TRACK // RWD',rating:'S 891',color:'#e4e1d6',power:670,shape:1},
 {name:'KAIJU 900',type:'STREET // AWD',rating:'S 904',color:'#4a7aff',power:810,shape:2},
 {name:'SILVERLINE S',type:'SPORT // RWD',rating:'A 788',color:'#b2c2c5',power:490,shape:3},
 {name:'MIDNIGHT C',type:'MUSCLE // RWD',rating:'A 765',color:'#292d31',power:620,shape:4},
 {name:'SOLARIS X',type:'HYPER // AWD',rating:'S 936',color:'#ffc542',power:780,shape:5},
 {name:'DRIFT KING',type:'DRIFT // RWD',rating:'A 801',color:'#e94c26',power:540,shape:6},
 {name:'GHOST E',type:'ELECTRIC // AWD',rating:'S 877',color:'#99d7c8',power:720,shape:7},
 {name:'COBALT GT',type:'SPORT // AWD',rating:'A 829',color:'#202e64',power:610,shape:8},
 {name:'APEX GT3',type:'RACE // RWD',rating:'S 952',color:'#f1f0e8',power:690,shape:9}
];
const PAINTS=[['RACE RED','#d61d32'],['ARCTIC WHITE','#e8e9e4'],['ELECTRIC BLUE','#2865d7'],['LIME SHIFT','#c8e84c'],['SUNSET ORANGE','#ef6b2e'],['MIDNIGHT','#171c22'],['VIOLET HAZE','#8656bc'],['CHAMPAGNE','#bba987'],['MINT PEARL','#77c5ae'],['GRAPHITE','#59616a'],['GOLD RUSH','#e3b842'],['HOT PINK','#e64382']];
const state={car:0,paint:0,tab:'cars',speed:0,distance:0,odo:0,gas:false,brake:false,turn:0,hand:false,yaw:0,camMode:0,driving:false,exhaust:0,spoiler:0,kit:0,wheel:0,tire:0};
let scene,camera,renderer,player,carRoot,wheels=[],bodyMat,clock,last=0,toastTimer,keys={};
const clamp=(n,a,b)=>Math.max(a,Math.min(b,n));
function init(){
 scene=new THREE.Scene();scene.background=new THREE.Color('#91b8c1');scene.fog=new THREE.FogExp2('#91b8c1',.00048);
 camera=new THREE.PerspectiveCamera(54,innerWidth/innerHeight,.1,6000);
 renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));renderer.setSize(innerWidth,innerHeight);renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.12;
 scene.add(new THREE.HemisphereLight(0xd9f2ff,0x506047,2.15));const sun=new THREE.DirectionalLight(0xffefcf,3.1);sun.position.set(-150,240,-90);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-170;sun.shadow.camera.right=170;sun.shadow.camera.top=190;sun.shadow.camera.bottom=-190;sun.shadow.bias=-.0002;scene.add(sun);
 makeWorld();player=new THREE.Group();scene.add(player);carRoot=new THREE.Group();player.add(carRoot);buildCar();clock=new THREE.Clock();drawMinimap();makeRpmBars();
 addEvents();requestAnimationFrame(loop);setTimeout(()=>$('#loading').classList.add('done'),650);
}
function mat(color,rough=.55,metal=0){return new THREE.MeshStandardMaterial({color,roughness:rough,metalness:metal})}
function box(parent,x,y,z,w,h,d,material,rot=0){const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);m.position.set(x,y,z);m.rotation.y=rot;m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
function makeWorld(){
 const ground=new THREE.Mesh(new THREE.PlaneGeometry(10000,10000),mat('#718871',1));ground.rotation.x=-Math.PI/2;ground.position.y=-.08;ground.receiveShadow=true;scene.add(ground);
 // highway and shoulders
 box(scene,0,-.035,0,22,.08,6000,mat('#333a3c',.94));box(scene,0,.012,0,16,.03,6000,mat('#424849',.92));
 for(const x of [-9.3,9.3]){box(scene,x,.025,0,.24,.03,6000,mat('#e8e5d9'));box(scene,x*1.2,.01,0,2,.02,6000,mat('#85877e'));}
 for(const z of Array.from({length:240},(_,i)=>i*25-3000)){
  box(scene,0,.035,z,0.18,.025,11,mat('#e7e1cf'));
  // reflector posts
  if(z%50===0)for(const x of [-11.6,11.6]){box(scene,x,.54,z,.12,1,.12,mat('#d8d4c5'));box(scene,x,.83,z,.14,.16,.15,mat('#dc5741'));}
 }
 // side roads and broad open-world connection
 for(const z of [-430,-90,330,790,1280]){box(scene,0,.01,z,180,.03,10,mat('#404748'));for(let x=-80;x<=80;x+=15)box(scene,x,.035,z,7,.02,.15,mat('#dedacb'));}
 // low poly coastal ridge backdrop
 for(let i=0;i<26;i++){const h=38+Math.random()*100,w=110+Math.random()*200;const m=new THREE.Mesh(new THREE.ConeGeometry(w,h,5),mat(i%2?'#637a6a':'#718576',1));m.position.set((i%2?1:-1)*(350+Math.random()*1200),h/2-6, -1600+i*128);m.rotation.y=Math.random()*1.3;scene.add(m);}
 // trees, shrubs, buildings, street furniture in a broad driveable area
 const treeMats=['#49694e','#557751','#647e4f','#738451'].map(c=>mat(c,1));const trunk=mat('#554839');
 for(let i=0;i<280;i++){
  const side=Math.random()<.5?-1:1, x=side*(26+Math.random()*650),z=-2200+Math.random()*4400;
  if(Math.random()<.48){const h=5+Math.random()*14,r=2.5+Math.random()*5;const trunkMesh=new THREE.Mesh(new THREE.CylinderGeometry(.35,.55,h*.45,6),trunk);trunkMesh.position.set(x,h*.23,z);trunkMesh.castShadow=true;scene.add(trunkMesh);const crown=new THREE.Mesh(new THREE.ConeGeometry(r,h,7),treeMats[Math.floor(Math.random()*treeMats.length)]);crown.position.set(x,h*.66,z);crown.castShadow=true;scene.add(crown);}
  else {const w=12+Math.random()*26,h=9+Math.random()*39,d=12+Math.random()*28;const b=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(['#9a9c8a','#b7ac91','#747f80','#c3b59c'][Math.floor(Math.random()*4)],.85));b.position.set(x,h/2,z);b.castShadow=true;b.receiveShadow=true;scene.add(b);const roof=new THREE.Mesh(new THREE.BoxGeometry(w+1,.6,d+1),mat('#555b57'));roof.position.set(x,h+.25,z);scene.add(roof);}
 }
 // poles / lamps near road
 for(let z=-1800;z<2000;z+=95)for(const side of [-1,1]){const x=side*15;const post=box(scene,x,3.3,z,.12,6.5,.12,mat('#4d5551'));box(scene,x-side*1.1,6.45,z,.12,.12,2.2,mat('#4d5551'));const glow=new THREE.Mesh(new THREE.SphereGeometry(.18,8,6),new THREE.MeshBasicMaterial({color:0xfff1bd}));glow.position.set(x-side*2.1,6.35,z);scene.add(glow);}
 // roadside sign
 const signpost=box(scene,14,2.6,48,.18,5.2,.18,mat('#d1d0be'));const sign=box(scene,14,4.6,48,3.5,1.3,.15,mat('#245b48'));box(scene,14,4.6,47.9,3.2,.04,.03,mat('#dfe7d2'));
}
function buildCar(){
 while(carRoot.children.length)carRoot.remove(carRoot.children[0]);wheels=[];const c=CAR_DATA[state.car],paint=PAINTS[state.paint]?.[1]||c.color;bodyMat=new THREE.MeshPhysicalMaterial({color:paint,metalness:.72,roughness:.24,clearcoat:1,clearcoatRoughness:.1});const dark=mat('#111719',.3,.2),glass=new THREE.MeshPhysicalMaterial({color:'#16262b',metalness:.4,roughness:.11,transparent:true,opacity:.84,clearcoat:1}),rubber=mat('#101213',.95),chrome=mat('#aab5b2',.25,.9),light=new THREE.MeshStandardMaterial({color:'#fff1cb',emissive:'#f7c86f',emissiveIntensity:2}),red=new THREE.MeshStandardMaterial({color:'#b9151d',emissive:'#f12025',emissiveIntensity:1.6});
 const shape=CAR_DATA[state.car].shape;const length=shape===5?4.7:4.5+(shape%3)*.13,width=1.9+(shape%4)*.025;
 const hull=new THREE.Shape();hull.moveTo(-.66,-2.22);hull.quadraticCurveTo(-.91,-2.18,-.96,-1.86);hull.lineTo(-.98,1.55);hull.quadraticCurveTo(-.98,2.14,-.64,2.25);hull.quadraticCurveTo(0,2.36,.64,2.25);hull.quadraticCurveTo(.98,2.14,.98,1.55);hull.lineTo(.96,-1.86);hull.quadraticCurveTo(.91,-2.18,.66,-2.22);hull.quadraticCurveTo(0,-2.34,-.66,-2.22);
 const hullMesh=new THREE.Mesh(new THREE.ExtrudeGeometry(hull,{depth:.48,bevelEnabled:true,bevelSegments:3,steps:1,bevelSize:.11,bevelThickness:.09}),bodyMat);hullMesh.rotation.x=-Math.PI/2;hullMesh.position.y=.31;hullMesh.castShadow=true;carRoot.add(hullMesh);
 // hood and rear deck silhouette
 const hood=box(carRoot,0,.84,.94,width*.87,.10,length*.34,bodyMat,0);hood.position.z=.94;
 box(carRoot,0,.84,-1.48,width*.78,.11,.67,bodyMat);
 // side sills
 for(const s of [-1,1])box(carRoot,s*width*.47,.49,0,.14,.22,2.95,bodyMat);
 // cockpit + windows
 const cabin=box(carRoot,0,1.22,-.16,width*.7,.43,1.72,bodyMat);cabin.rotation.x=-.035;
 box(carRoot,0,1.44,-.18,width*.61,.035,.86,glass,-.015);
 box(carRoot,0,1.37,.02,width*.58,.28,1.34,glass,-.02);
 // front/rear windscreen dark panels
 const wind=new THREE.Mesh(new THREE.BoxGeometry(width*.73,.035,.54,1,1,1),glass);wind.position.set(0,1.55,.72);wind.rotation.x=-.48;carRoot.add(wind);
 const rearGlass=new THREE.Mesh(new THREE.BoxGeometry(width*.72,.035,.46),glass);rearGlass.position.set(0,1.53,-.95);rearGlass.rotation.x=.48;carRoot.add(rearGlass);
 // front fascia, grille, lamps, taillights
 box(carRoot,0,.59,2.24,width*.83,.27,.12,dark);box(carRoot,0,.61,2.31,.72,.12,.03,mat('#252b2c'));
 for(const s of [-1,1]){box(carRoot,s*.68,.91,2.22,.42,.13,.08,light);box(carRoot,s*.73,.91,-2.22,.37,.12,.08,red);box(carRoot,s*.75,.57,2.05,.44,.12,.14,dark);}
 // mirrors
 for(const s of [-1,1]){box(carRoot,s*1.03,1.2,.47,.24,.13,.22,bodyMat);box(carRoot,s*1.12,1.18,.47,.06,.09,.15,chrome);}
 // wheels and detailed rims
 const tireMat=state.tire===1?mat('#17191b',.8):rubber;const rimColors=['#b8c1bd','#d5a735','#d83f27','#151a1d'];const rim=mat(rimColors[state.wheel%4],.25,.9);
 for(const x of [-.97,.97])for(const z of [-1.4,1.4]){const wheel=new THREE.Group();wheel.position.set(x,.48,z);carRoot.add(wheel);const t=new THREE.Mesh(new THREE.CylinderGeometry(.47,.47,.31,24),tireMat);t.rotation.z=Math.PI/2;t.castShadow=true;wheel.add(t);const rr=new THREE.Mesh(new THREE.CylinderGeometry(.29,.29,.335,12),rim);rr.rotation.z=Math.PI/2;wheel.add(rr);const hub=new THREE.Mesh(new THREE.CylinderGeometry(.09,.09,.35,12),chrome);hub.rotation.z=Math.PI/2;wheel.add(hub);for(let i=0;i<5;i++){const spoke=box(wheel,0,0,0,.04,.45,.03,chrome);spoke.rotation.x=i*Math.PI/5;spoke.rotation.z=Math.PI/2;spoke.position.set(x>0?.18:-.18,0,0);}const caliper=box(wheel,x>0?.17:-.17,0,.19,.08,.25,.11,mat('#b53b2b'));wheel.userData.tire=t;wheel.userData.rim=rr;wheels.push(wheel);
 }
 // spoiler and body kit
 if(state.spoiler>0||state.car%3!==1){const height=state.spoiler===2?1.48:1.24;for(const s of [-1,1])box(carRoot,s*.66,height,-1.77,.09,.42,.08,dark);box(carRoot,0,height+.2,-1.8,1.65,.12,.42,bodyMat);}
 if(state.kit>0){for(const s of [-1,1]){box(carRoot,s*.87,.53,.95,.28,.15,1.5,dark);box(carRoot,s*.85,.5,-1.93,.34,.13,.35,bodyMat);}box(carRoot,0,.45,2.28,1.5,.17,.23,dark);}
 // exhaust pipes, quad on upgrade
 const n=state.exhaust?4:2;for(let i=0;i<n;i++){const x=(i-(n-1)/2)*.23;const pipe=new THREE.Mesh(new THREE.CylinderGeometry(.075,.09,.24,12),chrome);pipe.rotation.x=Math.PI/2;pipe.position.set(x,.49,-2.31);carRoot.add(pipe);const inner=new THREE.Mesh(new THREE.CylinderGeometry(.053,.053,.02,10),dark);inner.rotation.x=Math.PI/2;inner.position.set(x,.49,-2.44);carRoot.add(inner);}
 // underglow
 if(state.kit===2){const glow=new THREE.PointLight('#49d6ff',3,5);glow.position.set(0,.1,0);carRoot.add(glow);}
 // exhaust puff effect
 for(const s of [-1,1]){const puff=new THREE.Mesh(new THREE.SphereGeometry(.09,8,6),new THREE.MeshBasicMaterial({color:'#aab9b1',transparent:true,opacity:.3}));puff.position.set(s*.22,.48,-2.6);puff.visible=false;carRoot.add(puff);}
 carRoot.position.y=0;
}
function makeRpmBars(){const el=$('#rpmBars');el.innerHTML='';for(let i=0;i<13;i++){const b=document.createElement('i');if(i>9)b.classList.add('hot');el.append(b)}}
function setTab(tab){state.tab=tab;document.querySelectorAll('.garage-tab').forEach(b=>b.classList.toggle('active',b.dataset.tab===tab));const host=$('#tabContent');host.innerHTML='';
 if(tab==='cars'){host.innerHTML='<div class="section-label">SELECT YOUR MACHINE · 10 CARS</div><div class="car-list">'+CAR_DATA.map((c,i)=>`<div class="car-option ${i===state.car?'selected':''}" data-car="${i}" style="--car-color:${c.color}"><div class="mini-car"></div><strong>${c.name}</strong><small>${c.type.split(' // ')[0]} · ${c.power} HP</small>${i===state.car?'<span class="selected-check">✓</span>':''}</div>`).join('')+'</div><div class="section-label" style="margin-top:19px">VEHICLE CLASS</div><div class="finish-option active"><div><strong>STREET SPEC</strong><small>Balanced setup for the open road</small></div><span class="radio-dot"></span></div>';
 host.querySelectorAll('[data-car]').forEach(el=>el.onclick=()=>{state.car=+el.dataset.car;state.paint=0;buildCar();updateCarUi();setTab('cars');toast(`${CAR_DATA[state.car].name} SELECTED`)});
 } else if(tab==='paint'){host.innerHTML='<div class="section-label">FACTORY COLORS · SELECT A FINISH</div><div class="swatches">'+PAINTS.map((p,i)=>`<button class="swatch ${i===state.paint?'active':''}" title="${p[0]}" aria-label="${p[0]}" data-paint="${i}" style="background:${p[1]}"></button>`).join('')+'</div><div class="section-label">SURFACE FINISH</div>'+['GLOSS / HIGH REFLECTION','SATIN / LOW SHEEN','METALLIC / FLAKE'].map((n,i)=>`<div class="finish-option ${i===0?'active':''}" data-finish="${i}"><div><strong>${n.split(' / ')[0]}</strong><small>${n.split(' / ')[1]}</small></div><span class="radio-dot"></span></div>`).join('')+'<div class="section-label" style="margin-top:17px">PAINT PREVIEW</div><div style="height:72px;border:1px solid var(--line);background:linear-gradient(135deg,#ffffff1b,transparent),linear-gradient(110deg,'+(PAINTS[state.paint]?.[1]||'#d61d32')+',#161c22);display:grid;place-items:center;font:9px var(--mono);letter-spacing:1px;color:#ffffffb3">APEX CUSTOM PAINT</div>';
 host.querySelectorAll('[data-paint]').forEach(el=>el.onclick=()=>{state.paint=+el.dataset.paint;buildCar();setTab('paint');toast(`${PAINTS[state.paint][0]} FINISH APPLIED`)});host.querySelectorAll('[data-finish]').forEach(el=>el.onclick=()=>{host.querySelectorAll('[data-finish]').forEach(x=>x.classList.remove('active'));el.classList.add('active')});
 }else {const opts=[['exhaust','◉','EXHAUST SYSTEM','Performance cat-back · deeper tone','+18 HP'],['spoiler','⌁','AERO SPOILER','Adjustable carbon wing · high downforce','+12 grip'],['kit','▰','WIDE BODY KIT','Track arches, splitter & side skirts','+25 rating'],['wheel','✣','FORGED WHEELS','Lightweight 5-spoke alloys','−8 kg'],['tire','◉','RACE TIRE COMPOUND','Semi-slick performance rubber','+20 grip']];host.innerHTML='<div class="section-label">PERFORMANCE & STYLE · INSTALLED FREE</div>'+opts.map(([id,icon,title,desc,val])=>`<div class="tune-option ${state[id]?'active':''}" data-tune="${id}"><span class="tune-icon">${icon}</span><div class="tune-copy"><strong>${title}</strong><small>${desc}</small></div><span class="${state[id]?'installed':'price'}">${state[id]?'INSTALLED':val}</span></div>`).join('')+'<div class="section-label" style="margin-top:18px">TUNING NOTE</div><div style="font:10px/1.7 var(--sans);color:#9aa5a0;padding:4px 1px">Every part changes your build. Take the car out and feel the difference. No credits required — the road is your test track.</div>';
 host.querySelectorAll('[data-tune]').forEach(el=>el.onclick=()=>{const id=el.dataset.tune;state[id]=state[id]?0:(id==='spoiler'?1:1);buildCar();setTab('tuning');toast(`${id.toUpperCase()} ${state[id]?'INSTALLED':'REMOVED'}`)});
 }
}
function updateCarUi(){$('#carName').textContent=CAR_DATA[state.car].name;$('#carClass').textContent=CAR_DATA[state.car].type;$('#ratingValue').textContent=CAR_DATA[state.car].rating;$('#carName').closest('.car-summary').querySelector('.car-number').innerHTML=`${String(state.car+1).padStart(2,'0')} <span>/ 10</span>`}
function toast(msg){const el=$('#toast');el.textContent=msg;el.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>el.classList.remove('show'),1800)}
function addEvents(){
 addEventListener('resize',()=>{camera.aspect=innerWidth/innerHeight;camera.updateProjectionMatrix();renderer.setSize(innerWidth,innerHeight);renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));});
 addEventListener('keydown',e=>{keys[e.code]=true;if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();if(e.code==='KeyG')toggleGarage();if(e.code==='KeyC'){state.camMode=(state.camMode+1)%3;toast(['CHASE CAM','HOOD CAM','CINEMATIC CAM'][state.camMode])}if(e.code==='Escape')$('#garageDrawer').classList.remove('open')});addEventListener('keyup',e=>keys[e.code]=false);
 $('#startButton').onclick=()=>{state.driving=true;$('#intro').classList.add('hidden');toast('FREE ROAM ENGAGED')};$('#driveButton').onclick=()=>{state.driving=true;$('#garageDrawer').classList.remove('open');$('#intro').classList.add('hidden');toast('BUILD READY · LET IT RIP')};$('#openGarage').onclick=toggleGarage;$('#closeGarage').onclick=()=>$('#garageDrawer').classList.remove('open');$('#introGarage').onclick=()=>{$('#intro').classList.add('hidden');toggleGarage()};document.querySelectorAll('.garage-tab').forEach(b=>b.onclick=()=>setTab(b.dataset.tab));$('#soundBtn').onclick=()=>toast('ENGINE AUDIO COMING SOON');
 document.querySelectorAll('[data-control]').forEach(b=>{const c=b.dataset.control;const on=e=>{e.preventDefault();b.setPointerCapture?.(e.pointerId);if(c==='gas')state.gas=true;if(c==='brake')state.brake=true;if(c==='left')state.turn=-1;if(c==='right')state.turn=1},off=e=>{e.preventDefault();if(c==='gas')state.gas=false;if(c==='brake')state.brake=false;if(c==='left'&&state.turn<0)state.turn=0;if(c==='right'&&state.turn>0)state.turn=0};b.addEventListener('pointerdown',on);b.addEventListener('pointerup',off);b.addEventListener('pointercancel',off);b.addEventListener('lostpointercapture',off)});
}
function toggleGarage(){const d=$('#garageDrawer');d.classList.toggle('open');if(d.classList.contains('open'))setTab(state.tab)}
function loop(t){requestAnimationFrame(loop);const dt=Math.min(clock.getDelta(),.04);update(dt);renderer.render(scene,camera);}
function update(dt){if(!player)return;
 const forward=keys.KeyW||keys.ArrowUp||state.gas,back=keys.KeyS||keys.ArrowDown||state.brake,left=keys.KeyA||keys.ArrowLeft,right=keys.KeyD||keys.ArrowRight;state.hand=keys.Space;
 let accel=forward?1:0;if(back)accel=-.8;
 if(state.driving){const max=state.hand?25:(state.exhaust?270:245);state.speed+=accel*(accel>0?41:50)*dt;state.speed*=Math.pow(accel===0?.987:.997,dt*60);if(state.hand)state.speed*=Math.pow(.94,dt*60);state.speed=clamp(state.speed,0,max);const turn=(left?-1:0)+(right?1:0);state.yaw+=turn*dt*(.65+Math.min(state.speed/110,1)*.76)*(state.speed<0?-1:1);const v=state.speed/3.6;player.position.x+=Math.sin(state.yaw)*v*dt;player.position.z+=Math.cos(state.yaw)*v*dt;state.distance+=Math.abs(v*dt)/1000;state.odo+=Math.abs(v*dt)/1000;player.rotation.y=state.yaw;}
 const targetY=state.camMode===1?2.2:state.camMode===2?8:4.2,backDist=state.camMode===1?-.4:state.camMode===2?13:9.5;const behind=new THREE.Vector3(-Math.sin(state.yaw)*backDist,targetY,-Math.cos(state.yaw)*backDist);const target=player.position.clone().add(behind);camera.position.lerp(target,1-Math.pow(.0001,dt));const look=player.position.clone().add(new THREE.Vector3(Math.sin(state.yaw)*4,1.05,Math.cos(state.yaw)*4));camera.lookAt(look);
 wheels.forEach((w,i)=>{w.rotation.x-=state.speed/3.6*dt/.47;if(i%2===1)w.rotation.y=(left?-.28:right?.28:0)});carRoot.rotation.z=THREE.MathUtils.damp(carRoot.rotation.z,(left?.07:right?-.07:0),4,dt);
 const kmh=Math.round(state.speed);$('#speed').textContent=String(kmh).padStart(3,'0');$('#distance').textContent=state.odo.toFixed(2);$('#speedFill').style.width=`${Math.min(kmh/260*100,100)}%`;$('#gear').textContent=kmh===0?'N':String(Math.min(6,Math.floor(kmh/42)+1));const rpm=Math.max(.8,Math.min(8.8,.8+kmh/35+(forward?1.1:0)));$('#rpm').textContent=rpm.toFixed(1);const bars=$('#rpmBars').children;for(let i=0;i<bars.length;i++)bars[i].classList.toggle('on',i<rpm/9*13);
 drawMinimap();
}
function drawMinimap(){const ctx=minimap.getContext('2d'),w=minimap.width,h=minimap.height;ctx.clearRect(0,0,w,h);ctx.fillStyle='#1d302e';ctx.fillRect(0,0,w,h);ctx.strokeStyle='#2a443d';ctx.lineWidth=1;for(let i=0;i<7;i++){ctx.beginPath();ctx.moveTo(i*40-30,0);ctx.lineTo(i*40+55,h);ctx.stroke()}for(let i=0;i<5;i++){ctx.beginPath();ctx.moveTo(0,i*40);ctx.lineTo(w,i*40+15);ctx.stroke()}
 // route and neighborhood paths
 ctx.strokeStyle='#606864';ctx.lineWidth=13;ctx.beginPath();ctx.moveTo(w*.49,0);ctx.lineTo(w*.49,h);ctx.stroke();ctx.strokeStyle='#d9c997';ctx.lineWidth=1.4;ctx.setLineDash([6,6]);ctx.beginPath();ctx.moveTo(w*.49,0);ctx.lineTo(w*.49,h);ctx.stroke();ctx.setLineDash([]);for(const y of [.24,.7]){ctx.strokeStyle='#5c6560';ctx.lineWidth=6;ctx.beginPath();ctx.moveTo(0,h*y);ctx.lineTo(w,h*y);ctx.stroke()}
 const px=w/2+clamp(player?.position.x||0,-350,350)*.12,py=h/2-clamp(player?.position.z||0,-350,350)*.12;ctx.save();ctx.translate(px,py);ctx.rotate(-(player?.rotation.y||0));ctx.fillStyle='#d9ff59';ctx.shadowColor='#d9ff59';ctx.shadowBlur=9;ctx.beginPath();ctx.moveTo(0,-7);ctx.lineTo(5,5);ctx.lineTo(0,3);ctx.lineTo(-5,5);ctx.closePath();ctx.fill();ctx.restore();}
init();setTab('cars');
