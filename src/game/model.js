(function(H){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  H.ColonyModel=class{
    constructor(seed=7319){
      this.rng=new H.RNG(seed);this.tick=0;this.time=0;this.wood=140;this.ore=70;this.food=80;this.heat=66;this.power=1;this.level=1;this.mood=78;this.health=100;this.focus='balanced';this.ended=false;this.won=false;this.result='';this.crisis=null;this.crisisCount=0;this.nextCrisis=105;this.warning=false;this.aurora=0;this.evac=0;this.boost=0;this.emergencyCooldown=0;this.research=0;this.events=[];this.serial=0;this.delivered=0;this.stationLevel=1;this.xp=0;this.levelTimes=[0];this.xpSources={delivery:0,build:0,upgrade:0,crisis:0,survival:0};this.rallyCooldown=0;this.boostCooldown=0;this.survivalMilestone=0;this.completed=0;this.unlockAt=-99;
      this.buildings=[{id:0,type:'shelter',x:-5,z:3,progress:1,hp:100},{id:1,type:'store',x:4,z:3,progress:1,hp:100}];
      this.nodes=[{x:-9,z:-4,type:'wood'},{x:-11,z:4,type:'wood'},{x:8,z:-6,type:'ore'},{x:10,z:5,type:'food'}];
      this.people=Array.from({length:8},(_,i)=>({id:i,x:Math.cos(i)*3,z:Math.sin(i)*3,state:'閒置',task:0,work:0,job:i<4?'wood':i<6?'food':'ore',target:null,carrying:0,cold:0,hunger:i*.2,health:100}));
      this.note('先建伐木站與獵人小屋；第一批補給約 22 秒抵達。');
    }
    note(text,kind='info',x=0,z=0){this.events.push({id:++this.serial,text,kind,x,z,time:this.time});if(this.events.length>40)this.events.shift();}
    get xpThresholds(){return [0,80,265,590];}
    get nextXP(){return this.xpThresholds[this.stationLevel]??this.xpThresholds[3];}
    get unlocks(){return {lumber:1,hunt:1,mine:2,boost:2,rally:2,emergency:2,tavern:3,clinic:3,shelter:3};}
    required(type){return this.unlocks[type]||1;}
    gainXP(value,source){
      this.xp+=value;this.xpSources[source]+=value;
      while(this.stationLevel<4&&this.xp>=this.nextXP){this.stationLevel++;this.levelTimes.push(this.time);this.unlockAt=this.time;this.note('觀測站 Lv'+this.stationLevel+'！'+['','','採礦與技能解鎖','新設施與爐心升級解鎖','頂階供熱與最終危機解鎖'][this.stationLevel],'level');}
    }
    get crisisName(){return (this.crisis?{cold:'寒潮',blizzard:'暴風雪',fire:'建築火警'}[this.crisis.type]:['寒潮','暴風雪','建築火警'][this.crisisCount])||'危機';}
    get warningSeconds(){return Math.max(0,Math.ceil(this.nextCrisis-this.time));}
    count(type){return this.buildings.filter(b=>b.type===type&&b.progress>=1&&b.hp>0).length;}
    cost(type){return {lumber:[30,8],mine:[70,30],hunt:[25,5],tavern:[145,65],clinic:[160,70],shelter:[140,60]}[type];}
    canBuild(type){const c=this.cost(type);return !!c&&this.stationLevel>=this.required(type)&&this.wood>=c[0]&&this.ore>=c[1]&&this.buildings.length<12&&this.buildings.filter(b=>b.progress<1).length<2&&!this.ended;}
    build(type){if(!this.canBuild(type))return false;const c=this.cost(type);this.wood-=c[0];this.ore-=c[1];const slots=[[-5,-3],[5,-2],[-1,6],[1,-6],[-7,6],[7,6],[-7,-7],[5,-7],[-3,9],[3,9]];const p=slots[this.buildings.length-2];const b={id:this.buildings.length,type,x:p[0],z:p[1],progress:0,hp:100};this.buildings.push(b);this.note('建築工地已設立，殖民者正前往施工。','build',b.x,b.z);return true;}
    upgradeCost(){return this.level===1?[150,75]:[360,180];}
    upgrade(){const c=this.upgradeCost();if(this.stationLevel<(this.level===1?3:4)||this.level>=3||this.wood<c[0]||this.ore<c[1]||this.ended)return false;this.wood-=c[0];this.ore-=c[1];this.level++;this.gainXP(35,'upgrade');this.heat=Math.min(100,this.heat+15);this.note('爐心升至第 '+this.level+' 級，熱圈擴張。','upgrade');return true;}
    action(a,v){if(this.ended)return false;if(a==='build')return this.build(v);if(a==='upgrade')return this.upgrade();if(a==='power'){const n=Number(v);if(![1,2,3].includes(n)||n===3&&this.stationLevel<4)return false;this.power=n;return true;}if(a==='focus'){this.focus=v;this.note('工作優先：'+({balanced:'均衡',wood:'伐木',ore:'採礦',food:'狩獵'}[v]||v));return true;}
      if(a==='boost'&&this.stationLevel>=2&&this.wood>=12&&this.boostCooldown<=0){this.wood-=12;this.boost=10;this.boostCooldown=18;this.heat=Math.min(100,this.heat+18);this.note('超載供熱！熔爐火焰與融雪範圍急升。','boost');return true;}
      if(a==='rally'&&this.stationLevel>=2&&this.food>=8&&this.rallyCooldown<=0){this.food-=8;this.rallyCooldown=18;this.mood=clamp(this.mood+12,0,100);this.note('熱湯送抵每一雙手，士氣回升。','rally');return true;}
      if(a==='emergency'&&this.stationLevel>=2&&this.emergencyCooldown<=0){this.emergencyCooldown=18;if(this.crisis?.type==='fire'){this.crisis.remaining=Math.max(1,this.crisis.remaining-14);this.buildings.forEach(b=>b.hp=Math.min(100,b.hp+12));}else{this.heat=Math.min(100,this.heat+16);this.people.forEach(p=>p.cold=Math.max(0,p.cold-25));}this.note('緊急應變隊出動。','emergency');return true;}return false;
    }
    get radius(){return 3.7+this.level*1.25+this.heat*.055+(this.boost>0?1.4:0);}
    get temperature(){return -27-(this.crisis?(this.crisis.type==='cold'?32:18):0);}
    get names(){return {shelter:'保溫居所',store:'物資倉庫',lumber:'伐木站',mine:'採礦站',hunt:'獵人小屋',tavern:'極夜酒館',clinic:'醫療站'};}
    move(p,x,z,dt){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.22)return true;const speed=2.2*(this.crisis?.type==='blizzard'?.7:1)*dt;p.x+=dx/d*Math.min(d,speed);p.z+=dz/d*Math.min(d,speed);return false;}
    update(dt){
      if(this.ended)return;this.tick++;this.time=this.tick/60;this.boost=Math.max(0,this.boost-dt);this.boostCooldown=Math.max(0,this.boostCooldown-dt);this.rallyCooldown=Math.max(0,this.rallyCooldown-dt);this.emergencyCooldown=Math.max(0,this.emergencyCooldown-dt);this.aurora=Math.max(0,this.aurora-dt);
      const use=(this.power===3?1.3:this.power===2?.76:.40)*(1+(this.level-1)*.18)*dt;const fueled=this.wood>=use;if(fueled)this.wood-=use;const target=fueled?(this.power===3?100:this.power===2?87:65)+this.level*3+(this.boost>0?25:0)-(this.crisis?24:0):0;this.heat=clamp(this.heat+(target-this.heat)*dt*.13,0,100);
      const milestone=Math.floor(this.time/30);if(milestone>this.survivalMilestone){this.survivalMilestone=milestone;this.gainXP(10,'survival');this.note('存活 '+milestone*30+' 秒 · +10 經驗','milestone');}
      if(!this.warning&&!this.crisis&&this.crisisCount<3&&this.time>=this.nextCrisis-20){this.warning=true;this.note(this.crisisName+'將於 20 秒後抵達；儲木、供熱、調整工作。','warning');}
      if(!this.crisis&&this.time>=this.nextCrisis&&this.crisisCount<3&&(this.crisisCount<2||this.stationLevel>=4)){const type=['cold','blizzard','fire'][this.crisisCount];this.crisis={type,remaining:28,target:this.buildings.find(b=>b.type!=='store'&&b.progress>=1)?.id??0};this.note(({cold:'寒潮警報：氣溫驟降，請增加供熱。',blizzard:'暴風雪來襲：行動受阻，啟動緊急應變。',fire:'火警！居所起火，請立即派出應變隊。'})[type],'alarm');}
      if(this.crisis){this.crisis.remaining-=dt;if(this.crisis.type==='fire'){const b=this.buildings[this.crisis.target];b.hp=Math.max(15,b.hp-dt*1.7);}if(this.crisis.remaining<=0){this.crisis=null;this.crisisCount++;this.warning=false;this.nextCrisis=[105,225,345][this.crisisCount]??Infinity;this.gainXP(60,'crisis');this.aurora=24;this.mood=Math.min(100,this.mood+9);this.note('危機解除。極光正為倖存者照亮天空。','aurora');}}
      const construct=this.buildings.find(b=>b.progress<1);let builders=0;
      for(const p of this.people){
        if(p.health<=0)continue;if(this.time<6){p.state='閒置';continue;}p.hunger+=dt;const warm=Math.hypot(p.x,p.z)<this.radius;p.cold=clamp(p.cold+dt*(warm?-12:this.crisis?3:1.1),0,100);
        if(p.hunger>19&&this.food>=1){p.state='進食';if(this.move(p,3.5,2,dt)){p.work+=dt;if(p.work>1.1){this.food-=1;p.hunger=0;p.work=0;}}continue;}
        if(p.cold>65||p.state==='取暖'&&p.cold>8){p.state='取暖';this.move(p,Math.cos(p.id)*2.4,Math.sin(p.id)*2.4,dt);continue;}
        if(construct&&construct.progress<1&&builders<2){builders++;p.state='建造';if(this.move(p,construct.x+.7,construct.z+.6,dt)){construct.progress=Math.min(1,construct.progress+dt/13);if(construct.progress===1){this.completed++;this.gainXP(18,'build');this.note(this.names[construct.type]+'完工 · +18 經驗','complete',construct.x,construct.z);}}continue;}
        if(p.carrying>0){p.state='搬運';if(this.move(p,3.6,3,dt)){this[p.job]+=p.carrying;this.delivered+=p.carrying;this.gainXP(p.carrying*.22,'delivery');this.note('+'+p.carrying+' '+({wood:'木材',ore:'礦石',food:'食物'})[p.job],'delivery',3.6,3);p.carrying=0;p.work=0;p.state='閒置';}continue;}
        if(p.state==='閒置'||p.state==='進食'||p.state==='建造'||p.state==='取暖'){p.job=this.focus==='balanced'?(p.id<4?'wood':p.id<6?'food':'ore'):(p.id<5?this.focus:(p.id===5?'wood':p.id===6?'food':'ore'));p.target=this.nodes.find(n=>n.type===p.job);p.state='採集';p.work=0;}
        if(!p.target)p.target=this.nodes.find(n=>n.type===p.job);if(this.move(p,p.target.x+(p.id%2)*.7,p.target.z,dt)){p.state='採集';p.work+=dt*(this.mood>35?1:.7);if(p.work>=6.8){p.carrying=Math.round((4+this.count({wood:'lumber',ore:'mine',food:'hunt'}[p.job])*4)*[1,1,2.2,5][this.level]);p.work=0;}}
        if(p.cold>92||p.hunger>40)p.health=clamp(p.health-dt*.7,0,100);else if(warm||this.count('clinic'))p.health=clamp(p.health+dt*(this.count('clinic')?.9:.08),0,100);
      }
      this.health=this.people.reduce((a,p)=>a+p.health,0)/this.people.length;
      const moodTarget=55+this.heat*.25+this.count('tavern')*14+(this.food>10?5:-35)-(this.crisis?12:0);this.mood=clamp(this.mood+(moodTarget-this.mood)*dt*.025,0,100);
      if(this.heat<8&&this.food<1)this.evac+=dt;else this.evac=Math.max(0,this.evac-dt);
      if(this.evac>30||this.health<12){this.ended=true;this.result='爐心熄滅，殖民地已撤離。';this.note(this.result,'alarm');}
      if(this.crisisCount===3&&this.time>=390&&this.stationLevel>=4&&this.level>=2&&this.health>=35){this.ended=true;this.won=true;this.result='長夜已過，八盞燈火仍在雪原閃耀。';this.note(this.result,'aurora');}
    }
  };
})(Harbor);
