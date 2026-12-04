(function(H){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  H.ColonyModel=class{
    constructor(seed=7319){
      this.rng=new H.RNG(seed);this.tick=0;this.time=0;this.wood=140;this.ore=70;this.food=80;this.heat=66;this.power=1;this.level=1;this.mood=78;this.health=100;this.focus='balanced';this.ended=false;this.won=false;this.result='';this.crisis=null;this.crisisCount=0;this.nextCrisis=105;this.warning=false;this.aurora=0;this.evac=0;this.boost=0;this.emergencyCooldown=0;this.research=0;this.events=[];this.serial=0;this.delivered=0;this.stationLevel=1;this.xp=0;this.levelTimes=[0];this.xpSources={delivery:0,build:0,upgrade:0,crisis:0,survival:0};this.rallyCooldown=0;this.boostCooldown=0;this.survivalMilestone=0;this.completed=0;this.unlockAt=-99;this.firstClear=false;this.lastReward=null;this.net={wood:0,ore:0,food:0};this.rateSnapshot={wood:140,ore:70,food:80};this.rateTick=0;this.rewards={wood:0,ore:0,food:0};
      this.buildings=[{id:0,type:'shelter',x:-5,z:3,progress:1,hp:100,level:1},{id:1,type:'store',x:4,z:3,progress:1,hp:100,level:1}];
      this.nodes=[{x:-9,z:-4,type:'wood'},{x:-11,z:4,type:'wood'},{x:8,z:-6,type:'ore'},{x:10,z:5,type:'food'}];
      this.people=Array.from({length:8},(_,i)=>({id:i,x:Math.cos(i)*3,z:Math.sin(i)*3,state:'閒置',task:0,work:0,job:i<4?'wood':i<6?'food':'ore',target:null,carrying:0,cold:0,hunger:i*.2,health:100}));
      this.note('先建伐木站與獵人小屋；第一批補給約 22 秒抵達。');
    }
    note(text,kind='info',x=0,z=0){this.events.push({id:++this.serial,text,kind,x,z,time:this.time});if(this.events.length>40)this.events.shift();}
    threshold(level){return Math.ceil(80*(Math.pow(1.45,level-1)-1)/.45);}
    get xpThresholds(){return Array.from({length:this.stationLevel+1},(_,i)=>this.threshold(i+1));}
    get xpBase(){return this.threshold(this.stationLevel);}
    get nextXP(){return this.threshold(this.stationLevel+1);}
    get efficiency(){return (1+.04*Math.max(0,this.stationLevel-4))*Math.pow(1.35,Math.max(0,this.crisisCount-3));}
    get coreYield(){return this.level<=3?[0,1,2.2,5][this.level]:5*Math.pow(2.2,this.level-3);}
    get population(){return this.buildings.reduce((n,b)=>n+(b.type==='shelter'&&b.progress>=1?(b.id===0?8:4)*Math.pow(2,b.level-1):0),0);}
    get unlocks(){return {lumber:1,hunt:1,mine:2,boost:2,rally:2,emergency:2,tavern:3,clinic:3,shelter:3};}
    required(type){return this.unlocks[type]||1;}
    coreRequired(type){return ['tavern','clinic','shelter'].includes(type)?2:1;}
    reward(wood,ore,food,label,kind='reward'){
      for(const [key,value] of Object.entries({wood,ore,food})){this[key]+=value;this.rewards[key]+=value;}
      this.lastReward={wood,ore,food};this.note(label+' · +'+Math.round(wood)+' 木 +'+Math.round(ore)+' 礦 +'+Math.round(food)+' 糧',kind,3.6,3);
    }
    gainXP(value,source){
      this.xp=Math.round((this.xp+value)*100)/100;this.xpSources[source]=Math.round(((this.xpSources[source]||0)+value)*100)/100;
      while(this.xp>=this.nextXP){
        this.stationLevel++;this.levelTimes.push(this.time);this.unlockAt=this.time;
        const n=this.stationLevel,scale=Math.pow(1.30,n-2);
        this.reward(Math.round(40*scale),Math.round(20*scale),Math.round(16*scale),'觀測站第 '+n+' 級補給');
        this.note('觀測站 Lv'+n+'！'+(n<5?['','','採礦與技能解鎖','新設施與爐心升級解鎖','頂階供熱與第三次危機解鎖'][n]:'全體採集與供熱基礎效率永久 +4%'),'level');
        if(n%5===0)this.note('第 '+n+' 級里程碑 · 長夜拓荒者','landmark');
      }
    }
    get crisisName(){return (this.crisis?{cold:'寒潮',blizzard:'暴風雪',fire:'建築火警'}[this.crisis.type]:(['寒潮','暴風雪','建築火警'][this.crisisCount]||'無盡暴風雪'))||'危機';}
    get warningSeconds(){return Math.max(0,Math.ceil(this.nextCrisis-this.time));}
    count(type){return this.buildings.filter(b=>b.type===type&&b.progress>=1&&b.hp>0).length;}
    cost(type){const base={lumber:[30,8],mine:[70,30],hunt:[25,5],tavern:[145,65],clinic:[160,70],shelter:[140,60]}[type];if(!base)return null;const n=this.buildings.filter(b=>b.type===type&&b.id!==0).length;return base.map(v=>Math.ceil(v*Math.pow(1.18,n)));}
    canBuild(type){const c=this.cost(type);return !!c&&this.stationLevel>=this.required(type)&&this.level>=this.coreRequired(type)&&this.wood>=c[0]&&this.ore>=c[1]&&this.buildings.filter(b=>b.progress<1).length<2&&!this.ended;}
    build(type){if(!this.canBuild(type))return false;const c=this.cost(type);this.wood-=c[0];this.ore-=c[1];const slots=[[-5,-3],[5,-2],[-1,6],[1,-6],[-7,6],[7,6],[-7,-7],[5,-7],[-3,9],[3,9]],n=this.buildings.length-2,a=n*2.399963229728653,r=12+Math.sqrt(Math.max(0,n-10))*3.4,p=slots[n]||[Math.cos(a)*r,Math.sin(a)*r];const b={id:this.buildings.length,type,x:p[0],z:p[1],progress:0,hp:100,level:1};this.buildings.push(b);this.note('建築工地已設立，殖民者正前往施工。','build',b.x,b.z);return true;}
    strength(type){return this.buildings.reduce((n,b)=>n+(b.type===type&&b.progress>=1&&b.hp>0?Math.pow(2,b.level-1):0),0);}
    buildingCost(id){const b=this.buildings[id];if(!b||b.type==='store')return null;const base={lumber:[30,8],mine:[70,30],hunt:[25,5],tavern:[145,65],clinic:[160,70],shelter:[140,60]}[b.type];return base.map(v=>Math.ceil(v*.8*Math.pow(1.85,b.level-1)));}
    canUpgradeBuilding(id){const b=this.buildings[id],c=this.buildingCost(id);return !!c&&b.progress>=1&&b.level<this.level&&this.wood>=c[0]&&this.ore>=c[1]&&!this.ended;}
    upgradeBuilding(id){id=Number(id);if(!this.canUpgradeBuilding(id))return false;const b=this.buildings[id],c=this.buildingCost(id);this.wood-=c[0];this.ore-=c[1];b.level++;b.hp=100;this.gainXP(18,'upgrade');this.note(this.names[b.type]+' Lv'+b.level+' · 效能 ×2','upgrade',b.x,b.z);return true;}
    upgradeCost(){return [150,75].map(v=>Math.ceil(v*(this.level<4?Math.pow(2.4,this.level-1):Math.pow(2.4,2)*Math.pow(12,this.level-3))));}
    corePrerequisites(){return (this.level===1?['lumber','hunt']:['lumber',this.level===2?'mine':'hunt']).map(type=>({type,level:this.level,met:this.buildings.some(b=>b.type===type&&b.level>=this.level&&b.progress>=1)}));}
    canUpgrade(){const c=this.upgradeCost();return this.stationLevel>=(this.level===1?3:4)&&this.corePrerequisites().every(v=>v.met)&&this.wood>=c[0]&&this.ore>=c[1]&&!this.ended;}
    upgrade(){if(!this.canUpgrade())return false;const c=this.upgradeCost();this.wood-=c[0];this.ore-=c[1];this.level++;this.gainXP(35,'upgrade');this.heat=Math.min(100,this.heat+15);this.note('爐心升至第 '+this.level+' 級，採集與熱圈擴張。','upgrade');return true;}
    wave(index=this.crisisCount){const n=Math.max(0,index-2);return {index:index+1,type:['cold','blizzard','fire'][index]||'blizzard',duration:28*Math.pow(1.04,n),cold:32*Math.pow(1.08,n),fuel:Math.pow(1.22/(1.04*1.08),n),threat:Math.pow(1.22,n),calm:92*Math.pow(.97,Math.max(0,index-2))};}
    get fuelRate(){return (this.power===3?1.3:this.power===2?.76:.40)*(1+(this.level-1)*.18)*(this.crisis?this.crisis.fuel:1)/this.efficiency;}
    get forecast(){const active=this.crisis,w=this.wave();return {now:this.temperature,after:active?Math.ceil(active.remaining):this.warningSeconds,low:-27-w.cold,nextLow:-27-this.wave(this.crisisCount+1).cold};}
    action(a,v){if(this.ended)return false;if(a==='build')return this.build(v);if(a==='upgrade')return this.upgrade();if(a==='buildingUpgrade')return this.upgradeBuilding(v);if(a==='power'){const n=Number(v);if(![1,2,3].includes(n)||n===3&&this.stationLevel<4)return false;this.power=n;return true;}if(a==='focus'){this.focus=v;this.note('工作優先：'+({balanced:'均衡',wood:'伐木',ore:'採礦',food:'狩獵'}[v]||v));return true;}
      if(a==='boost'&&this.stationLevel>=2&&this.wood>=12&&this.boostCooldown<=0){this.wood-=12;this.boost=10;this.boostCooldown=18;this.heat=Math.min(100,this.heat+18);this.note('超載供熱！熔爐火焰與融雪範圍急升。','boost');return true;}
      if(a==='rally'&&this.stationLevel>=2&&this.food>=8&&this.rallyCooldown<=0){this.food-=8;this.rallyCooldown=18;this.mood=clamp(this.mood+12,0,100);this.note('熱湯送抵每一雙手，士氣回升。','rally');return true;}
      if(a==='emergency'&&this.stationLevel>=2&&this.emergencyCooldown<=0){this.emergencyCooldown=18;if(this.crisis?.type==='fire'){this.crisis.remaining=Math.max(1,this.crisis.remaining-14);this.buildings.forEach(b=>b.hp=Math.min(100,b.hp+12));}else{this.heat=Math.min(100,this.heat+16);this.people.forEach(p=>p.cold=Math.max(0,p.cold-25));}this.note('緊急應變隊出動。','emergency');return true;}return false;
    }
    get radius(){return 3.7+this.level*1.25+this.heat*.055+(this.boost>0?1.4:0);}
    get temperature(){return -27-(this.crisis?this.crisis.cold:0);}
    get names(){return {shelter:'保溫居所',store:'物資倉庫',lumber:'伐木站',mine:'採礦站',hunt:'獵人小屋',tavern:'極夜酒館',clinic:'醫療站'};}
    move(p,x,z,dt){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.22)return true;const speed=2.2*(this.crisis?.type==='blizzard'?.7:1)*dt;p.x+=dx/d*Math.min(d,speed);p.z+=dz/d*Math.min(d,speed);return false;}
    update(dt){
      if(this.ended)return;this.tick++;this.time=this.tick/60;this.boost=Math.max(0,this.boost-dt);this.boostCooldown=Math.max(0,this.boostCooldown-dt);this.rallyCooldown=Math.max(0,this.rallyCooldown-dt);this.emergencyCooldown=Math.max(0,this.emergencyCooldown-dt);this.aurora=Math.max(0,this.aurora-dt);
      const use=this.fuelRate*dt;const fueled=this.wood>=use;if(fueled)this.wood-=use;const target=fueled?(this.power===3?100:this.power===2?87:65)+this.level*3+(this.boost>0?25:0)-(this.crisis?24*(this.crisis.cold/32)/this.efficiency:0):0;this.heat=clamp(this.heat+(target-this.heat)*dt*.13,0,100);
      const milestone=Math.floor(this.time/30);if(milestone>this.survivalMilestone){this.survivalMilestone=milestone;this.gainXP(10,'survival');this.note('存活 '+milestone*30+' 秒 · +10 經驗','milestone');}
      if(!this.warning&&!this.crisis&&this.time>=this.nextCrisis-20){this.warning=true;this.note(this.crisisName+'將於 20 秒後抵達；儲木、供熱、調整工作。','warning');}
      if(!this.crisis&&this.time>=this.nextCrisis&&(this.crisisCount!==2||this.stationLevel>=4)){const w=this.wave();this.crisis={...w,remaining:w.duration,target:this.buildings.find(b=>b.type!=='store'&&b.progress>=1)?.id??0};this.note('第 '+w.index+' 波'+this.crisisName+' · 最低 '+Math.round(-27-w.cold)+'°C','alarm');}
      if(this.crisis){this.crisis.remaining-=dt;if(this.crisis.type==='fire'){const b=this.buildings[this.crisis.target];b.hp=Math.max(15,b.hp-dt*1.7);}if(this.crisis.remaining<=0){this.crisis=null;this.crisisCount++;this.warning=false;this.nextCrisis=this.crisisCount<3?[105,225,345][this.crisisCount]:this.time+this.wave().calm;this.gainXP(60*Math.pow(1.22,Math.max(0,this.crisisCount-3)),'crisis');this.aurora=24;this.mood=Math.min(100,this.mood+9);this.note('第 '+this.crisisCount+' 波解除'+(this.crisisCount>3?' · 危機研究：採集與供熱效率永久 ×1.35':' · 極光歸來'),'aurora');}}
      const construct=this.buildings.find(b=>b.progress<1);let builders=0;
      for(const p of this.people){
        if(p.health<=0)continue;if(this.time<6){p.state='閒置';continue;}p.hunger+=dt;const warm=this.heat>=22&&Math.hypot(p.x,p.z)<this.radius;p.cold=clamp(p.cold+dt*(warm?-12:this.crisis?3:1.1),0,100);
        if(p.cold>92||p.hunger>40)p.health=clamp(p.health-dt*.7,0,100);else if(warm||this.count('clinic'))p.health=clamp(p.health+dt*(this.count('clinic')?.9*this.strength('clinic'):.08),0,100);
        if(p.hunger>19&&this.food>=this.population/8){p.state='進食';if(this.move(p,3.5,2,dt)){p.work+=dt;if(p.work>1.1){this.food-=this.population/8;p.hunger=0;p.work=0;}}continue;}
        if(p.cold>65||p.state==='取暖'&&p.cold>8){p.state='取暖';this.move(p,Math.cos(p.id)*2.4,Math.sin(p.id)*2.4,dt);continue;}
        if(construct&&construct.progress<1&&builders<2){builders++;p.state='建造';if(this.move(p,construct.x+.7,construct.z+.6,dt)){construct.progress=Math.min(1,construct.progress+dt/13);if(construct.progress===1){this.completed++;this.gainXP(18,'build');this.note(this.names[construct.type]+'完工 · +18 經驗','complete',construct.x,construct.z);}}continue;}
        if(p.carrying>0){p.state='搬運';if(this.move(p,3.6,3,dt)){this[p.job]+=p.carrying;this.delivered+=p.carrying;this.gainXP(p.carrying*.22,'delivery');this.note('+'+p.carrying+' '+({wood:'木材',ore:'礦石',food:'食物'})[p.job],'delivery',3.6,3);p.carrying=0;p.work=0;p.state='閒置';}continue;}
        if(p.state==='閒置'||p.state==='進食'||p.state==='建造'||p.state==='取暖'){p.job=this.focus==='balanced'?(p.id<4?'wood':p.id<6?'food':'ore'):(p.id<5?this.focus:(p.id===5?'wood':p.id===6?'food':'ore'));p.target=this.nodes.find(n=>n.type===p.job);p.state='採集';p.work=0;}
        if(!p.target)p.target=this.nodes.find(n=>n.type===p.job);if(this.move(p,p.target.x+(p.id%2)*.7,p.target.z,dt)){p.state='採集';p.work+=dt*(this.mood>35?1:.7);if(p.work>=6.8){p.carrying=Math.round((4+this.strength({wood:'lumber',ore:'mine',food:'hunt'}[p.job])*4)*this.coreYield*this.efficiency*this.population/8);p.work=0;}}
      }
      this.health=this.people.reduce((a,p)=>a+p.health,0)/this.people.length;
      const moodTarget=55+this.heat*.25+this.strength('tavern')*14+(this.food>10?5:-35)-(this.crisis?12:0);this.mood=clamp(this.mood+(moodTarget-this.mood)*dt*.025,0,100);
      if(this.heat<8&&this.food<1)this.evac+=dt;else this.evac=Math.max(0,this.evac-dt);
      if(this.evac>30||this.health<12||this.people.filter(p=>p.health>0).length<3){this.ended=true;this.won=false;this.result='爐心熄滅，殖民地已撤離。';this.note(this.result,'alarm');}
      if(!this.ended&&!this.firstClear&&this.time>=390){this.firstClear=true;this.won=true;this.aurora=30;this.reward(200,100,80,'390 秒首次通關！無盡長夜啟動','reward');this.note('首次通關 · 390 秒！無盡長夜繼續','landmark');}
      if(this.tick-this.rateTick>=60){const seconds=(this.tick-this.rateTick)/60;for(const key of ['wood','ore','food']){this.net[key]=(this[key]-this.rateSnapshot[key]-this.rewards[key])/seconds;this.rateSnapshot[key]=this[key];this.rewards[key]=0;}this.rateTick=this.tick;}

    }
  };
})(Harbor);
