(function(H){
 'use strict';
 H.Game=class{
  constructor(world,sound){
   this.world=world;this.scene=world.scene;this.sound=sound;this.model=new H.ColonyModel();this.started=false;this.time=0;this.lastEvent=0;this.distance=49;this.rng=new H.RNG(7319);this.buildMeshes=[];this.people=[];this.floats=[];this.config={symbol:'♨',brand:'永夜觀測站',tagline:'極地殖民地 ／ 北緯八十九度',kicker:'讓最後一盞燈，穿過漫長極夜',heading:'永夜<br><span>爐心</span>',title:'極地殖民地',subtitle:'寒風會帶走一切，除了你守住的溫度。',description:'採集、建造、維繫八人的微小世界。<br>在三場災變之後，等待極光歸來。',startLabel:'點燃長夜',seed:7319,objective:'目標：熬過三次危機，將爐心升至二級。',help:'<p>八名殖民者會自動採集、搬運、建造、取暖與進食。木材同時是燃料，切勿一次花光。</p><p>先建伐木站，再建採礦站與獵人小屋。右側可調整工作優先、供熱功率。爐心升至二級後，熬過三次危機並守至第 210 秒即可勝利。</p><p>超載供熱消耗 12 木材並立即擴張融雪圈；緊急應變可撲滅火警或抵抗寒潮。酒館提升士氣，醫療站治療殖民者。庫存、健康與警報均會即時顯示。</p><p>拖曳旋轉、滾輪縮放；空白鍵暫停，Enter 開始。行動速度可切換兩倍，每個模擬步長仍為 1/60 秒。</p>'};
   this.materials={wood:H.mat('#483932'),wall:H.mat('#4b6269'),roof:H.mat('#aec9d8'),dark:H.mat('#172e3d'),snow:H.mat('#d0e8f0'),metal:H.mat('#61737b'),orange:H.glow('#ff8c29'),fire:H.glow('#ffcf70'),cyan:H.glow('#90deff'),red:H.glow('#ff4630')};
   this.scene.background=new THREE.Color('#081827');this.scene.fog=new THREE.FogExp2('#102b42',.018);world.sun.color.set('#bddfff');world.sun.intensity=2.8;world.bloom.strength=.65;
   this.scene.children.filter(o=>o.isPointLight).forEach(o=>{o.color.set('#83b9e3');o.intensity=22;});
   this.makeTerrain();this.makeFurnace();this.makeNodes();this.makePeople();this.makeWeather();
   this.particles=new H.ParticlePool(this.scene,{capacity:380,seed:8871});this.fireEmitter=this.particles.continuous(new THREE.Vector3(0,6.1,0),18,{color:'#ffd487',midColor:'#ff861d',endColor:'#b93219',speedMin:1,speedMax:3,gravity:.1,lifeMin:.8,lifeMax:2,spread:.5});this.syncBuildings();this.warningLights=[];this.scene.traverse(o=>{if(o.isPointLight)this.warningLights.push({light:o,color:o.color.clone()});});
  }
  makeTerrain(){
   const m=this.materials;
   H.cylinder(this.scene,m.dark,18,15,2,0,-1.25,0,48);
   const geometry=new THREE.PlaneGeometry(36,36,64,64);geometry.rotateX(-Math.PI/2);const pos=geometry.attributes.position;
   for(let i=0;i<pos.count;i++){const x=pos.getX(i),z=pos.getZ(i),d=Math.hypot(x,z);pos.setY(i,.08+Math.max(0,d-8)*(.07+Math.sin(x*.6)*.025)+Math.sin(x*.7)*Math.cos(z*.55)*.07);}geometry.computeVertexNormals();
   this.snowUniforms={radius:{value:8},time:{value:0}};const snow=new THREE.MeshStandardMaterial({color:'#d7e9f1',roughness:.98});
   snow.onBeforeCompile=shader=>{shader.uniforms.uHeatRadius=this.snowUniforms.radius;shader.uniforms.uSnowTime=this.snowUniforms.time;shader.vertexShader='varying vec3 vSnowWorld;\n'+shader.vertexShader;shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\nvSnowWorld=(modelMatrix*vec4(transformed,1.)).xyz;');shader.fragmentShader='uniform float uHeatRadius; uniform float uSnowTime; varying vec3 vSnowWorld;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\nfloat d=length(vSnowWorld.xz);float rip=sin(vSnowWorld.x*2.8)*cos(vSnowWorld.z*3.1)*.16;float melt=1.-smoothstep(uHeatRadius-.7,uHeatRadius+.4,d+rip);float grain=.93+.07*sin(vSnowWorld.x*17.)*sin(vSnowWorld.z*13.);diffuseColor.rgb=mix(diffuseColor.rgb*grain,vec3(.13,.19,.21),melt*.95);float rim=exp(-abs(d-uHeatRadius)*4.);diffuseColor.rgb+=vec3(.13,.18,.19)*rim;');};
   H.mesh(this.scene,geometry,snow);this.snow=snow;
   for(let i=0;i<30;i++){const a=i/30*Math.PI*2,r=this.rng.range(17,23),h=this.rng.range(2.8,8);const mountain=H.mesh(this.scene,new THREE.ConeGeometry(this.rng.range(2,4.2),h,5),i%3?m.snow:m.roof,Math.cos(a)*r,h/2-.4,Math.sin(a)*r);mountain.rotation.y=this.rng.range(0,6);}
   for(let i=0;i<15;i++){const a=i*Math.PI*2/15;H.line(this.scene,[[Math.cos(a)*2,.19,Math.sin(a)*2],[Math.cos(a)*8,.19,Math.sin(a)*8]],'#3c5865');}
   const c=new Float32Array(600);for(let i=0;i<200;i++){c[i*3]=this.rng.range(-65,65);c[i*3+1]=this.rng.range(16,50);c[i*3+2]=this.rng.range(-55,15);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(c,3));this.scene.add(new THREE.Points(g,new THREE.PointsMaterial({color:'#b7e1ff',size:.08,transparent:true,opacity:.75,toneMapped:false})));
  }
  makeFurnace(){
   const m=this.materials;this.furnace=new THREE.Group();this.scene.add(this.furnace);
   H.cylinder(this.furnace,m.dark,2.8,3.2,.5,0,.3,0,12);H.cylinder(this.furnace,m.metal,1.9,2.3,3.2,0,2,0,12);H.cylinder(this.furnace,m.dark,1.5,1.9,.35,0,3.65,0,12);H.cylinder(this.furnace,m.metal,.85,1.35,3,0,5.1,0,12);H.cylinder(this.furnace,m.dark,1.15,1.15,.4,0,6.55,0,12);
   this.core=H.cylinder(this.furnace,m.orange,1.95,1.98,1.6,0,2.1,0,12);
   for(let i=0;i<8;i++){const a=i/8*Math.PI*2;H.box(this.furnace,m.metal,.3,2.8,.35,Math.cos(a)*2.02,1.9,Math.sin(a)*2.02);H.box(this.furnace,m.wood,.15,1.5,.15,Math.cos(a)*3.7,.9,Math.sin(a)*3.7);H.box(this.furnace,m.orange,.35,.25,.35,Math.cos(a)*3.7,1.7,Math.sin(a)*3.7);}
   const ring=new THREE.Mesh(new THREE.TorusGeometry(2.15,.07,6,48),m.fire);ring.rotation.x=Math.PI/2;ring.position.y=3.1;this.furnace.add(ring);this.ring=ring;
   this.furnaceLight=new THREE.PointLight('#ff8d35',320,22,1.7);this.furnaceLight.position.set(0,3.5,0);this.scene.add(this.furnaceLight);
   const sign=H.label('中央爐心','#ffd499',4.2);sign.position.set(0,8.3,0);this.scene.add(sign);
  }
  makeNodes(){
   const m=this.materials;
   this.model.nodes.forEach((n,i)=>{const group=new THREE.Group();group.position.set(n.x,0,n.z);this.scene.add(group);
    if(n.type==='wood'){for(let j=0;j<6;j++){const x=this.rng.range(-2,2),z=this.rng.range(-2,2),h=this.rng.range(2.3,4.1);H.cylinder(group,m.wood,.12,.2,h*.55,x,h*.25,z,6);H.mesh(group,new THREE.ConeGeometry(h*.35,h,6),m.dark,x,h*.8,z);H.mesh(group,new THREE.ConeGeometry(h*.25,h*.65,6),m.snow,x,h*1.02,z);}}
    if(n.type==='ore'){for(let j=0;j<7;j++){const rock=H.mesh(group,new THREE.DodecahedronGeometry(this.rng.range(.6,1.3),0),j%2?m.metal:m.dark,this.rng.range(-1.6,1.6),.6,this.rng.range(-1.6,1.6));rock.rotation.set(j,.2*j,j*.4);H.box(group,m.cyan,.12,.6,.12,rock.position.x,.9,rock.position.z);}}
    if(n.type==='food'){H.cylinder(group,m.wood,.8,1.3,1.3,0,.8,0,4);H.mesh(group,new THREE.ConeGeometry(1.7,1.8,4),m.snow,0,2,0);for(let j=0;j<3;j++){H.box(group,m.roof,.6,.55,1.1,j-1,.5,2);H.cylinder(group,m.dark,.12,.12,.8,j-1,1,2.35,5);}}
    const label=H.label(({wood:'針葉林',ore:'晶礦脈',food:'狩獵地'})[n.type],'#b8d8e9',3.3);label.position.set(0,5.6,0);group.add(label);
   });
  }
  syncBuildings(){
   const m=this.materials;
   for(const b of this.model.buildings){if(this.buildMeshes[b.id])continue;const g=new THREE.Group();g.position.set(b.x,.1,b.z);this.scene.add(g);const warm=b.type==='clinic'?'#a4ffdb':b.type==='tavern'?'#ff91b0':'#ffbe70';const wall=H.mat(b.type==='clinic'?'#43616b':b.type==='tavern'?'#674852':'#42545d');
    H.box(g,m.dark,2.8,.23,2.4,0,.08,0);H.box(g,wall,2.35,1.6,1.9,0,.95,0);const roof=H.mesh(g,new THREE.ConeGeometry(1.95,1.1,4),m.roof,0,2.2,0);roof.rotation.y=Math.PI/4;H.box(g,m.wood,.5,.9,.13,0,.7,1);for(const x of [-.75,.75])H.box(g,H.glow(warm),.45,.5,.08,x,1.1,1.02);H.cylinder(g,m.dark,.17,.2,.9,.7,2.6,-.4,6);
    const tag=H.label(this.model.names[b.type],warm,2.7);tag.position.set(0,3.3,0);g.add(tag);
    if(b.type==='lumber'){H.box(g,m.wood,.6,.5,1.6,1.6,.4,.2);H.box(g,m.wood,.6,.5,1.6,1.6,.9,.2);}if(b.type==='clinic'){H.box(g,H.glow('#c8ffe1'),.25,.8,.1,0,1.4,1.08);H.box(g,H.glow('#c8ffe1'),.7,.2,.1,0,1.4,1.08);}if(b.type==='tavern'){const sign=H.label('暖一杯','#ff91b0',2);sign.position.set(0,2.5,1.2);g.add(sign);}
    this.buildMeshes[b.id]={group:g,tag};
   }
  }
  makePeople(){
   const m=this.materials;this.icons={};for(const [s,t] of Object.entries({'閒置':'待','採集':'採','搬運':'搬','建造':'建','取暖':'暖','進食':'食'})){this.icons[s]=H.label(t,s==='取暖'?'#ffb261':'#d3f4ff',.95).material;}
   this.model.people.forEach((p,i)=>{const g=new THREE.Group();this.scene.add(g);const coat=H.mat(['#c59064','#5f91a4','#9e6c74','#d7b789'][i%4]);H.cylinder(g,coat,.23,.34,.65,0,.7,0,6);H.mesh(g,new THREE.IcosahedronGeometry(.23,0),m.roof,0,1.18,0);H.box(g,m.dark,.38,.18,.12,0,1.16,.19);const legs=[];for(const x of [-.13,.13])legs.push(H.box(g,m.dark,.12,.4,.15,x,.24,0));const arm=H.box(g,coat,.12,.5,.13,.35,.7,0);arm.rotation.z=.3;H.box(g,m.orange,.15,.2,.15,.47,.48,.1);const light=new THREE.PointLight('#ffbd68',7,3,1.6);light.position.set(.45,.7,.15);g.add(light);const icon=new THREE.Sprite(this.icons[p.state]);icon.scale.set(.95,.95/4,1);icon.position.set(0,1.8,0);g.add(icon);const cargo=H.box(g,m.wood,.5,.4,.4,0,.7,-.34);cargo.visible=false;this.people.push({group:g,legs,icon,light,cargo});});
  }
  makeWeather(){
   const n=850;this.flakes=new Float32Array(n*3);this.flakeSpeed=new Float32Array(n);for(let i=0;i<n;i++){this.flakes[i*3]=this.rng.range(-24,24);this.flakes[i*3+1]=this.rng.range(1,23);this.flakes[i*3+2]=this.rng.range(-22,22);this.flakeSpeed[i]=this.rng.range(.6,1.5);}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.BufferAttribute(this.flakes,3));this.snowfall=new THREE.Points(g,new THREE.PointsMaterial({color:'#b5e7ff',size:.065,transparent:true,opacity:.55,depthWrite:false}));this.snowfall.frustumCulled=false;this.scene.add(this.snowfall);
   this.auroraUniforms={time:{value:0},strength:{value:.12}};const mat=new THREE.ShaderMaterial({uniforms:this.auroraUniforms,vertexShader:'varying vec2 vUv;uniform float time;void main(){vUv=uv;vec3 p=position;p.z+=sin(p.x*.28+time*.22)*2.;p.y+=sin(p.x*.18+time*.13);gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.);}',fragmentShader:'varying vec2 vUv;uniform float time;uniform float strength;void main(){float ribbon=pow(max(0.,sin(vUv.x*17.+sin(vUv.x*5.+time*.2)*2.+time*.3)),2.);float veil=sin(vUv.y*3.14159)*(.3+.7*ribbon);vec3 c=mix(vec3(.15,.95,.72),vec3(.45,.25,.95),vUv.x);gl_FragColor=vec4(c*1.5,veil*strength);}',transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,toneMapped:false});
   for(let i=0;i<2;i++){const p=new THREE.Mesh(new THREE.PlaneGeometry(55,12,60,10),mat);p.position.set(0,17+i*3,-21-i*4);p.rotation.y=i*.25;this.scene.add(p);}
  }
  start(){this.started=true;this.model.note('立即可操作：試試「超載供熱」，觀察融雪圈向外擴張。','start');}
  handle(a,v){if(this.model.action(a,v)){this.sound.play(a==='emergency'?'alarm':a==='build'||a==='upgrade'?'build':'click');this.syncBuildings();}else if(!['cancel'].includes(a))this.model.note('目前物資不足、已有工地，或技能正在冷卻。');}
  eventFx(){for(const e of this.model.events){if(e.id<=this.lastEvent)continue;this.lastEvent=e.id;const p=new THREE.Vector3(e.x,1,e.z);if(['build','complete','upgrade','boost','emergency','aurora'].includes(e.kind))this.particles.burst(p,55,{color:e.kind==='aurora'?'#83ffcc':'#ffc276',midColor:'#ff893a',endColor:'#b34f38',spread:3,speedMin:2,speedMax:5});if(e.kind==='delivery'){const l=H.label(e.text,'#ffd28e',2.6);l.position.set(e.x,2.3,e.z);this.scene.add(l);this.floats.push({sprite:l,life:2});}if(e.kind==='alarm')this.sound.play('alarm');}}
  update(dt){
   this.time+=dt;if(this.started)this.model.update(dt);const s=this.model,m=this.materials;this.syncBuildings();this.eventFx();
   this.snowUniforms.radius.value=s.radius;this.snowUniforms.time.value=this.time;this.furnaceLight.intensity=(s.heat*4+30)*(1+Math.sin(this.time*12)*.045);this.core.scale.y=.96+Math.sin(this.time*8)*.04;this.ring.rotation.z=this.time*.2;this.fireEmitter.rate=s.boost>0?65:18;this.particles.update(dt);
   const warning=!!s.crisis;document.body.classList.toggle('warning-mode',warning);const pulse=(Math.sin(this.time*7)+1)/2;this.world.sun.color.set(warning?(pulse>.5?'#ffb3a0':'#7daacb'):'#bddfff');this.warningLights.forEach(v=>{v.light.color.copy(v.color);if(warning)v.light.color.lerp(new THREE.Color('#ff4c32'),.65+pulse*.35);});
   for(const b of s.buildings){const v=this.buildMeshes[b.id];v.group.scale.y=.12+.88*b.progress;v.tag.visible=b.progress>=1;if(s.crisis?.type==='fire'&&s.crisis.target===b.id&&this.time%(.12)<dt)this.particles.burst(new THREE.Vector3(b.x,2,b.z),3,{color:'#ffd36e',midColor:'#ff5b1e',endColor:'#ad1e1e',spread:1.2,gravity:.6});}
   s.people.forEach((p,i)=>{const v=this.people[i],dx=p.x-v.group.position.x,dz=p.z-v.group.position.z;v.group.position.set(p.x,.15,p.z);if(Math.hypot(dx,dz)>.001)v.group.rotation.y=Math.atan2(dx,dz);v.legs.forEach((l,j)=>l.rotation.x=Math.hypot(dx,dz)>.001?Math.sin(this.time*9+j*Math.PI)*.5:0);v.icon.material=this.icons[p.state];v.cargo.visible=p.carrying>0;});
   const storm=s.crisis?.type==='blizzard',wind=storm?12:1.1;this.snowfall.material.opacity=storm?.95:.5;this.snowfall.material.size=storm?.11:.065;this.scene.fog.density=storm?.035:.018;
   for(let i=0;i<this.flakeSpeed.length;i++){const k=i*3;this.flakes[k]-=dt*wind*this.flakeSpeed[i];this.flakes[k+1]-=dt*(storm?6:1.8)*this.flakeSpeed[i];if(this.flakes[k]<-24)this.flakes[k]+=48;if(this.flakes[k+1]<.2){this.flakes[k+1]+=23;this.flakes[k+2]=this.rng.range(-22,22);}}this.snowfall.geometry.attributes.position.needsUpdate=true;
   this.auroraUniforms.time.value=this.time;const target=s.aurora>0?.75:this.started?.04:.16;this.auroraUniforms.strength.value+=(target-this.auroraUniforms.strength.value)*dt*.8;
   for(let i=this.floats.length-1;i>=0;i--){const f=this.floats[i];f.life-=dt;f.sprite.position.y+=dt*.8;f.sprite.material.opacity=Math.min(1,f.life);if(f.life<=0){f.sprite.removeFromParent();f.sprite.material.map.dispose();f.sprite.material.dispose();this.floats.splice(i,1);}}
  }
  hud(){
   const s=this.model,b=H.button;const c=s.upgradeCost(),workers={};s.people.forEach(p=>workers[p.state]=(workers[p.state]||0)+1);const build=(type,desc)=>{const cost=s.cost(type);return `<div class="build-item">${b('build',s.names[type]+` <small>${cost[0]} 木 / ${cost[1]} 礦</small>`,type,!s.canBuild(type))}<p>${desc}</p></div>`;};
   return {resources:H.stat('♨','爐心溫度',Math.round(s.heat)+'°','燃料 '+s.wood.toFixed(0))+H.stat('♧','木材',Math.floor(s.wood),'持續供熱消耗')+H.stat('◇','礦石',Math.floor(s.ore),'建築與爐心升級')+H.stat('◒','食物',Math.floor(s.food),'八人的溫熱餐食')+H.stat('♡','健康／士氣',Math.round(s.health)+' / '+Math.round(s.mood),'共八名殖民者'),
   sidebar:`<div class="phase">第 ${Math.floor(s.time/60)+1} 段長夜 · ${Math.floor(s.time)} 秒</div><h2>${s.crisis?({cold:'寒潮警報',blizzard:'暴風雪警報',fire:'建築火警'})[s.crisis.type]:'極夜中的一點暖光'}</h2><p class="${s.crisis?'alert':''}">外界 ${s.temperature}°C · 已度過 ${s.crisisCount} / 3 次危機${s.crisis?' · 剩餘 '+Math.ceil(s.crisis.remaining)+' 秒':''}</p><div class="meter"><span style="width:${s.heat}%"></span></div><h3>爐心第 ${s.level} 級 · 熱圈 ${s.radius.toFixed(1)} 公尺</h3><div class="row">${b('power','標準供熱','1',false,s.power===1)}${b('power','強力供熱','2',false,s.power===2)}</div>${b('upgrade',s.level>=3?'爐心已達最高級':`升級爐心 · ${c[0]} 木 / ${c[1]} 礦`,'',s.level>=3||s.wood<c[0]||s.ore<c[1])}<h3>工作優先</h3><div class="row">${Object.entries({balanced:'均衡',wood:'伐木',ore:'採礦',food:'狩獵'}).map(([v,t])=>b('focus',t,v,false,s.focus===v)).join('')}</div><p>${Object.entries(workers).map(([k,v])=>k+' '+v).join(' · ')}</p><h3>殖民地設施 · ${s.buildings.length} / 12</h3>${build('lumber','每次伐木搬運量增加 4。')}${build('mine','每次礦石搬運量增加 4。')}${build('hunt','每次食物搬運量增加 4。')}${build('tavern','提高士氣，避免低落造成採集減速。')}${build('clinic','持續恢復殖民者健康。')}<p class="hint">保留至少 25 木材作燃料。升至二級，守至 210 秒並度過三次危機即可勝利。</p>`,
   dock:b('boost',`超載供熱<small>${s.boost>0?'剩餘 '+Math.ceil(s.boost)+' 秒':'消耗 12 木材 · 即時融雪'}</small>`,'',s.wood<12||s.boost>0)+b('emergency',`緊急應變<small>${s.emergencyCooldown>0?'冷卻 '+Math.ceil(s.emergencyCooldown)+' 秒':'撲火／急救保溫'}</small>`,'',s.emergencyCooldown>0)+b('rally','分發熱湯<small>消耗 8 食物 · 士氣 +12</small>','',s.food<8)+b('speed',`行動速度<small>${H.app?.speed===2?'兩倍 · 點擊切回正常':'正常 · 點擊切換兩倍'}</small>`),event:s.events.at(-1)?.text||'',objective:`目標：爐心二級 ${s.level>=2?'✓':'○'} · 三次危機 ${s.crisisCount}/3 · 存活 ${Math.min(210,Math.floor(s.time))}/210 秒`};
  }
 };
})(Harbor);
