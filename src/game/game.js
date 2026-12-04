(function(H){
 'use strict';
 H.Game=class{
  constructor(world,sound){
   this.world=world;this.scene=world.scene;this.sound=sound;this.model=new H.ColonyModel();this.started=false;this.time=0;this.lastEvent=0;this.distance=49;this.rng=new H.RNG(7319);this.buildMeshes=[];this.people=[];this.floats=[];this.config={symbol:'♨',brand:'永夜觀測站',tagline:'極地殖民地 ／ 北緯八十九度',kicker:'讓最後一盞燈，穿過漫長極夜',heading:'永夜<br><span>爐心</span>',title:'極地殖民地',subtitle:'寒風會帶走一切，除了你守住的溫度。',description:'採集、建造、維繫八人的微小世界。<br>守過 390 秒，展開永無止境的極光長夜。',startLabel:'點燃長夜',seed:7319,objective:'首次里程碑：守過 390 秒；其後無盡建造與求生。',help:'<p>開局可即時建立伐木站與獵人小屋。八名殖民者自動採集、搬運與施工，第一批補給約 22 秒入庫。木材同時是燃料，請保留 25 木材。</p><p>底部圖示磚整合建造、工作優先、供熱與技能。鎖定磚會標示所需 Lv；採集、完工、升級、危機與每 30 秒存活里程碑提供經驗。</p><p>Lv2：採礦站、超載供熱、熱湯與應變。Lv3：酒館、醫療站、居所與爐心二級；爐心升級同步提高採集搬運量。Lv4：爐心三級、頂階供熱與第三次危機。</p><p>危機在 105、225、345 秒來襲，提前 20 秒預警；第三次需 Lv4。技能冷卻 18 秒；390 秒發首次通關補給，其後暴風雪無限續波。每波更冷、更久、耗熱更高，平靜期縮短；第 4 波起度過危機即獲永久效率 ×1.35。</p><p>觀測站等級無上限，第 5 級起每級基礎效率 +4%，升等即送木／礦／糧。爐心與設施皆可持續升級，設施每級效能 ×2；爐心放行設施等級，升爐前需先完成面板列明的設施。居所床位即實際人口，八名角色代表全體居民採集與消耗。頂欄顯示最近一秒扣除獎勵包後的淨存量變化，建造支出亦計入。</p><p>點選場景建築可查看小卡；拖曳環繞、滾輪縮放、空白鍵暫停。兩倍速度維持固定 1/60 秒模擬。右上可切換輝光與音效。</p>'};
   this.materials={wood:H.mat('#483932'),wall:H.mat('#4b6269'),roof:H.mat('#aec9d8'),dark:H.mat('#172e3d'),snow:H.mat('#d0e8f0'),metal:H.mat('#61737b'),orange:H.glow('#ff8c29'),fire:H.glow('#ffcf70'),cyan:H.glow('#90deff'),red:H.glow('#ff4630')};
   this.scene.background=new THREE.Color('#081827');this.scene.fog=new THREE.FogExp2('#102b42',.018);world.sun.color.set('#bddfff');world.sun.intensity=2.8;world.bloom.strength=.65;
   this.scene.children.filter(o=>o.isPointLight).forEach(o=>{o.color.set('#83b9e3');o.intensity=22;});
   this.selected='core';this.makeTerrain();this.makeFurnace();this.makeNodes();this.makePeople();this.makeWeather();
   this.particles=new H.ParticlePool(this.scene,{capacity:380,seed:8871});this.fireEmitter=this.particles.continuous(new THREE.Vector3(0,6.1,0),18,{color:'#ffd487',midColor:'#ff861d',endColor:'#b93219',speedMin:1,speedMax:3,gravity:.1,lifeMin:.8,lifeMax:2,spread:.5});this.syncBuildings();this.bindSelection();this.warningLights=[];this.scene.traverse(o=>{if(o.isPointLight)this.warningLights.push({light:o,color:o.color.clone()});});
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
   for(const b of this.model.buildings){if(this.buildMeshes[b.id])continue;const g=new THREE.Group();g.position.set(b.x,.1,b.z);this.scene.add(g);if(Math.hypot(b.x,b.z)>16)H.cylinder(g,m.snow,2.6,2.4,.5,0,-.2,0,12);const warm=b.type==='clinic'?'#a4ffdb':b.type==='tavern'?'#ff91b0':'#ffbe70';const wall=H.mat(b.type==='clinic'?'#43616b':b.type==='tavern'?'#674852':'#42545d');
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
  bindSelection(){
   const canvas=this.world.renderer.domElement;let start=null;
   canvas.addEventListener('pointerdown',e=>{start={x:e.clientX,y:e.clientY};});
   canvas.addEventListener('pointerup',e=>{if(!this.started||!start||Math.hypot(e.clientX-start.x,e.clientY-start.y)>8)return;const r=canvas.getBoundingClientRect(),ray=new THREE.Raycaster();ray.setFromCamera(new THREE.Vector2((e.clientX-r.left)/r.width*2-1,1-(e.clientY-r.top)/r.height*2),this.orbit.camera);this.scene.updateMatrixWorld(true);const groups=[this.furnace,...this.buildMeshes.map(v=>v.group)];const hit=ray.intersectObjects(groups,true)[0];if(hit){let n=hit.object;while(n&&!groups.includes(n))n=n.parent;this.selected=n===this.furnace?'core':this.buildMeshes.findIndex(v=>v.group===n);this.ui?.update(1);}});
  }
  start(){this.started=true;this.model.note('先建伐木站與獵人小屋，再用工作優先調配採集。','start');}
  handle(a,v){
   const s=this.model;
   if(a==='inspect'){this.selected=v==='core'?'core':Number(v);if(this.orbit){const b=s.buildings[this.selected];this.orbit.target.set(b?.x||0,.6,b?.z||0);}return;}
   if(a==='nextBuilding'){this.selected=this.selected==='core'?0:(this.selected+1)%s.buildings.length;if(this.orbit){const b=s.buildings[this.selected];this.orbit.target.set(b.x,.6,b.z);}return;}
   if(a==='focus'&&!v){const f=['balanced','wood','ore','food'];v=f[(f.indexOf(s.focus)+1)%4];}
   if(a==='power'&&!v)v=s.power%(s.stationLevel>=4?3:2)+1;
   if(s.action(a,v)){if(a==='build')this.selected=s.buildings.length-1;this.sound.play(a==='emergency'?'alarm':a==='build'||a==='upgrade'?'build':'click');this.syncBuildings();}else if(a!=='cancel')s.note('需要物資、空閒工地、足夠等級或技能冷卻。');
  }
  eventFx(){for(const e of this.model.events){if(e.id<=this.lastEvent)continue;this.lastEvent=e.id;const p=new THREE.Vector3(e.x,1,e.z);
   if(['build','complete','upgrade','boost','emergency','aurora','delivery','level','milestone','rally','reward','landmark'].includes(e.kind))this.particles.burst(p,e.kind==='level'?110:e.kind==='delivery'?8:35,{color:e.kind==='level'||e.kind==='aurora'?'#83ffcc':'#ffc276',midColor:'#ffbd70',endColor:'#d27480',spread:e.kind==='level'?7:3,speedMin:2,speedMax:e.kind==='level'?9:5});
   if(['delivery','level','complete','upgrade','aurora','milestone','reward','landmark'].includes(e.kind)){const l=H.label(e.text,e.kind==='level'?'#adffe0':'#ffd28e',e.kind==='delivery'?2.6:5);l.position.set(e.x,2.3,e.z);this.scene.add(l);this.floats.push({sprite:l,life:2.4});this.sound.play(e.kind==='level'?'level':e.kind==='delivery'?'cash':'build');}
   if(e.kind==='alarm'||e.kind==='warning')this.sound.play('alarm');
  }}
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
  summary(){const s=this.model;return `<span>觀測站 Lv${s.stationLevel}</span><span>存活時間 ${s.time.toFixed(1)} 秒</span><span>採集 ${H.fmt(s.delivered)} · 完工 ${s.completed}</span><span>度過危機 ${s.crisisCount} 次 · 爐心 ${s.level} 級</span><span>人口 ${H.fmt(s.population)} · 健康 ${Math.round(s.health)}</span>`;}
  hud(){
   const s=this.model,c=s.upgradeCost(),fresh=s.time-s.unlockAt<6,f=H.fmt;
   const tile=(action,icon,label,cost='',value='',required=1,disabled=false,active=false)=>H.tile({action,icon,label,cost,value,required,level:s.stationLevel,disabled:disabled||s.ended,active,fresh:fresh&&required===s.stationLevel});
   const build=(type,icon)=>{const c=s.cost(type),need=s.coreRequired(type);return tile('build',icon,s.names[type],s.level<need?'爐心 '+need+' 級':f(c[0])+'/'+f(c[1]),type,s.required(type),!s.canBuild(type));};
   const focus={balanced:'均衡工作',wood:'木材優先',ore:'礦石優先',food:'食物優先'};
   let context='';
   if(this.selected==='core'){
    const target=s.level+1,requirements=s.corePrerequisites().map(v=>`<span>${v.met?'✓':'○'} ${s.names[v.type]} Lv${v.level}</span>`).join('');
    const unlocks=target===2?['酒館、醫療站與新居所建造','設施可升至 Lv2；產出或床位 ×2','全體採集 ×2.2；熱圈擴張']:['設施可升至 Lv'+target+'；產出或床位 ×2','全體採集 ×'+(target===3?'2.27':'2.2')+'；熱圈擴張','居所可升級：床位與人口 ×2'];
    context=`<b>爐心 Lv${s.level} → Lv${target}</b><div class="preview-list">${unlocks.map(t=>'<span>解鎖：'+t+'</span>').join('')}</div><div class="prerequisites">${requirements}</div><span>需要觀測站 Lv${s.level===1?3:4} · ${f(c[0])} 木／${f(c[1])} 礦</span>${H.button('upgrade','升級爐心','',!s.canUpgrade())}${H.button('nextBuilding','巡覽設施')}`;
   }else{const b=s.buildings[this.selected];if(b){const bc=s.buildingCost(b.id);context=`<b>${s.names[b.type]} Lv${b.level}</b><span>${b.progress<1?'施工 '+Math.round(b.progress*100)+'%':'運作中'} · 耐久 ${Math.round(b.hp)}%</span>${bc?`<span>下級效能 ×2 · ${f(bc[0])} 木／${f(bc[1])} 礦${b.level>=s.level?' · 請先升爐心':''}</span>${H.button('buildingUpgrade','升級設施',b.id,!s.canUpgradeBuilding(b.id))}`:''}${H.button('inspect','爐心預覽','core')}${H.button('nextBuilding','下一設施')}`;}}
   const crisis=s.crisis?`第 ${s.crisisCount+1} 波${s.crisisName} · ${Math.ceil(s.crisis.remaining)} 秒`:s.warning?`${s.crisisName}預警 ${s.warningSeconds} 秒${s.crisisCount===2&&s.stationLevel<4?' · 需 Lv4':''}`:`第 ${s.crisisCount+1} 波 · ${s.warningSeconds} 秒後抵達`;
   let goal,target='core';
   if(!s.count('lumber')||!s.count('hunt'))goal='建伐木站與獵人小屋 · 完工各 +18 XP';
   else if(s.stationLevel<3)goal='採集與度過危機 · 升等即領補給包';
   else if(s.level<2)goal='升級爐心至 Lv2 · 採集 ×2.2、解鎖居所';
   else{const missing=s.corePrerequisites().find(v=>!v.met);if(missing){const b=s.buildings.find(b=>b.type===missing.type);target=b?.id??'core';goal='升'+s.names[missing.type]+'至 Lv'+missing.level+' · 效能 ×2，備戰下波';}else goal='升級爐心至 Lv'+(s.level+1)+' · 全體採集 ×2.2；居所擴張人口';}
   const weather=s.forecast,forecast=`<span>氣溫 ${Math.round(weather.now)}°</span><span>${s.crisis?'回暖':'降溫'} ${weather.after}秒 → ${s.crisis?'−27':Math.round(weather.low)}°</span><span>再下波 ${Math.round(weather.nextLow)}°</span>`;
   const resource=(key,icon,name)=>`<div class="resource-stack">${H.stat(icon,name,f(s[key]))}<span class="net-rate">${name} ${H.rate(s.net[key])}/秒</span></div>`;
   return {resources:resource('wood','wood','木材')+resource('ore','ore','礦石')+resource('food','food','食物')+H.stat('fire','熱度',Math.round(s.heat)+'°')+H.stat('home','人口',f(s.population)),context,forecast,task:`<span>健康 ${Math.round(s.health)} · 士氣 ${Math.round(s.mood)}</span><span>下一步：${goal}</span>${H.button('inspect','前往',target)}`,
    dock:build('lumber','wood')+build('hunt','food')+build('mine','mine')+tile('boost','bolt','超載供熱',s.boostCooldown>0?Math.ceil(s.boostCooldown)+'秒':'12木','',2,s.boostCooldown>0||s.wood<12,s.boost>0)+tile('emergency','shield','緊急應變',s.emergencyCooldown>0?Math.ceil(s.emergencyCooldown)+'秒':'就緒','',2,s.emergencyCooldown>0)+tile('rally','cup','分發熱湯',s.rallyCooldown>0?Math.ceil(s.rallyCooldown)+'秒':'8糧','',2,s.rallyCooldown>0||s.food<8)+build('tavern','cup')+build('clinic','clinic')+build('shelter','home')+tile('inspect','upgrade','爐心預覽','Lv'+s.level,'core')+tile('focus','focus',focus[s.focus],'切換')+tile('power','fire',['','標準供熱','強力供熱','頂階供熱'][s.power],H.rate(-s.fuelRate)+'木/秒')+tile('speed','speed','行動速度',H.app?.speed===2?'×2':'×1'),
    event:this.started&&s.time-(s.events.at(-1)?.time||0)<7?s.events.at(-1)?.text||'':'',objective:(s.firstClear?'無盡長夜 · ':`首次通關 ${Math.floor(s.time)}/390秒 · `)+crisis,progress:s.crisis?1-s.crisis.remaining/s.crisis.duration:Math.min(1,s.time/390)};
  }
 };
})(Harbor);
