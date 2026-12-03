(function(H){
  'use strict';
  const clamp=(v,a,b)=>Math.max(a,Math.min(b,v));
  H.ColonyModel=class{
    constructor(seed=7319){
      this.rng=new H.RNG(seed);this.tick=0;this.time=0;this.wood=105;this.ore=48;this.food=65;this.heat=66;this.power=1;this.level=1;this.mood=78;this.health=100;this.focus='balanced';this.ended=false;this.won=false;this.result='';this.crisis=null;this.crisisCount=0;this.nextCrisis=48;this.aurora=0;this.evac=0;this.boost=0;this.emergencyCooldown=0;this.research=0;this.events=[];this.serial=0;this.delivered=0;
      this.buildings=[{id:0,type:'shelter',x:-5,z:3,progress:1,hp:100},{id:1,type:'store',x:4,z:3,progress:1,hp:100}];
      this.nodes=[{x:-9,z:-4,type:'wood'},{x:-11,z:4,type:'wood'},{x:8,z:-6,type:'ore'},{x:10,z:5,type:'food'}];
      this.people=Array.from({length:8},(_,i)=>({id:i,x:Math.cos(i)*3,z:Math.sin(i)*3,state:'閒置',task:0,work:0,job:i<4?'wood':i<6?'food':'ore',target:null,carrying:0,cold:0,hunger:i*.2,health:100}));
      this.note('爐心已點燃。建造採集站，讓八名殖民者熬過三次危機。');
    }
    note(text,kind='info',x=0,z=0){this.events.push({id:++this.serial,text,kind,x,z,time:this.time});if(this.events.length>40)this.events.shift();}
    count(type){return this.buildings.filter(b=>b.type===type&&b.progress>=1&&b.hp>0).length;}
    cost(type){return {lumber:[30,8],mine:[28,12],hunt:[25,5],tavern:[40,20],clinic:[45,25],shelter:[30,12]}[type];}
    canBuild(type){const c=this.cost(type);return !!c&&this.wood>=c[0]&&this.ore>=c[1]&&this.buildings.length<12&&!this.buildings.some(b=>b.progress<1)&&!this.ended;}
    build(type){if(!this.canBuild(type))return false;const c=this.cost(type);this.wood-=c[0];this.ore-=c[1];const slots=[[-5,-3],[5,-2],[-1,6],[1,-6],[-7,6],[7,6],[-7,-7],[5,-7],[-3,9],[3,9]];const p=slots[this.buildings.length-2];const b={id:this.buildings.length,type,x:p[0],z:p[1],progress:0,hp:100};this.buildings.push(b);this.note('建築工地已設立，殖民者正前往施工。','build',b.x,b.z);return true;}
    upgradeCost(){return [55*this.level,30*this.level];}
    upgrade(){const c=this.upgradeCost();if(this.level>=3||this.wood<c[0]||this.ore<c[1]||this.ended)return false;this.wood-=c[0];this.ore-=c[1];this.level++;this.heat=Math.min(100,this.heat+15);this.note('爐心升至第 '+this.level+' 級，熱圈擴張。','upgrade');return true;}
    action(a,v){if(this.ended)return false;if(a==='build')return this.build(v);if(a==='upgrade')return this.upgrade();if(a==='power'){this.power=Number(v);return true;}if(a==='focus'){this.focus=v;this.note('工作優先：'+({balanced:'均衡',wood:'伐木',ore:'採礦',food:'狩獵'}[v]||v));return true;}
      if(a==='boost'&&this.wood>=12&&this.boost<=0){this.wood-=12;this.boost=12;this.heat=Math.min(100,this.heat+18);this.note('超載供熱！熔爐火焰與融雪範圍急升。','boost');return true;}
      if(a==='rally'&&this.food>=8){this.food-=8;this.mood=clamp(this.mood+12,0,100);this.note('熱湯送抵每一雙手，士氣回升。','rally');return true;}
      if(a==='emergency'&&this.emergencyCooldown<=0){this.emergencyCooldown=35;if(this.crisis?.type==='fire'){this.crisis.remaining=Math.max(1,this.crisis.remaining-14);this.buildings.forEach(b=>b.hp=Math.min(100,b.hp+12));}else{this.heat=Math.min(100,this.heat+16);this.people.forEach(p=>p.cold=Math.max(0,p.cold-25));}this.note('緊急應變隊出動。','emergency');return true;}return false;
    }
    get radius(){return 3.7+this.level*1.25+this.heat*.055+(this.boost>0?1.4:0);}
    get temperature(){return -27-(this.crisis?(this.crisis.type==='cold'?32:18):0);}
    get names(){return {shelter:'保溫居所',store:'物資倉庫',lumber:'伐木站',mine:'採礦站',hunt:'獵人小屋',tavern:'極夜酒館',clinic:'醫療站'};}
    move(p,x,z,dt){const dx=x-p.x,dz=z-p.z,d=Math.hypot(dx,dz);if(d<.22)return true;const speed=2.2*(this.crisis?.type==='blizzard'?.7:1)*dt;p.x+=dx/d*Math.min(d,speed);p.z+=dz/d*Math.min(d,speed);return false;}
    update(dt){
      if(this.ended)return;this.tick++;this.time=this.tick/60;this.boost=Math.max(0,this.boost-dt);this.emergencyCooldown=Math.max(0,this.emergencyCooldown-dt);this.aurora=Math.max(0,this.aurora-dt);
      const use=(this.power===2?.76:.40)*(1+(this.level-1)*.18)*dt;const fueled=this.wood>=use;if(fueled)this.wood-=use;const target=fueled?(this.power===2?87:65)+this.level*3+(this.boost>0?25:0)-(this.crisis?24:0):0;this.heat=clamp(this.heat+(target-this.heat)*dt*.13,0,100);
      if(!this.crisis&&this.time>=this.nextCrisis&&this.crisisCount<3){const type=['cold','blizzard','fire'][this.crisisCount];this.crisis={type,remaining:27,target:this.buildings.find(b=>b.type!=='store'&&b.progress>=1)?.id??0};this.note(({cold:'寒潮警報：氣溫驟降，請增加供熱。',blizzard:'暴風雪來襲：行動受阻，啟動緊急應變。',fire:'火警！居所起火，請立即派出應變隊。'})[type],'alarm');}
      if(this.crisis){this.crisis.remaining-=dt;if(this.crisis.type==='fire'){const b=this.buildings[this.crisis.target];b.hp=Math.max(15,b.hp-dt*1.7);}if(this.crisis.remaining<=0){this.crisis=null;this.crisisCount++;this.nextCrisis=this.time+44;this.aurora=24;this.mood=Math.min(100,this.mood+9);this.note('危機解除。極光正為倖存者照亮天空。','aurora');}}
      const construct=this.buildings.find(b=>b.progress<1);let builders=0;
      for(const p of this.people){
        if(p.health<=0)continue;p.hunger+=dt;const warm=Math.hypot(p.x,p.z)<this.radius;p.cold=clamp(p.cold+dt*(warm?-12:this.crisis?3:1.1),0,100);
        if(p.hunger>19&&this.food>=1){p.state='進食';if(this.move(p,3.5,2,dt)){p.work+=dt;if(p.work>1.1){this.food-=1;p.hunger=0;p.work=0;}}continue;}
        if(p.cold>65||p.state==='取暖'&&p.cold>8){p.state='取暖';this.move(p,Math.cos(p.id)*2.4,Math.sin(p.id)*2.4,dt);continue;}
        if(construct&&builders<2){builders++;p.state='建造';if(this.move(p,construct.x+.7,construct.z+.6,dt)){construct.progress=Math.min(1,construct.progress+dt/13);if(construct.progress===1)this.note(this.names[construct.type]+'完工。','complete',construct.x,construct.z);}continue;}
        if(p.carrying>0){p.state='搬運';if(this.move(p,3.6,3,dt)){this[p.job]+=p.carrying;this.delivered+=p.carrying;this.note('+'+p.carrying+' '+({wood:'木材',ore:'礦石',food:'食物'})[p.job],'delivery',3.6,3);p.carrying=0;p.work=0;p.state='閒置';}continue;}
        if(p.state==='閒置'||p.state==='進食'||p.state==='建造'||p.state==='取暖'){p.job=this.focus==='balanced'?(p.id<4?'wood':p.id<6?'food':'ore'):(p.id<5?this.focus:(p.id===5?'wood':p.id===6?'food':'ore'));p.target=this.nodes.find(n=>n.type===p.job);p.state='採集';p.work=0;}
        if(!p.target)p.target=this.nodes.find(n=>n.type===p.job);if(this.move(p,p.target.x+(p.id%2)*.7,p.target.z,dt)){p.state='採集';p.work+=dt*(this.mood>35?1:.7);if(p.work>=3.8){p.carrying=4+this.count({wood:'lumber',ore:'mine',food:'hunt'}[p.job])*4;p.work=0;}}
        if(p.cold>92||p.hunger>40)p.health=clamp(p.health-dt*.7,0,100);else if(warm||this.count('clinic'))p.health=clamp(p.health+dt*(this.count('clinic')?.9:.08),0,100);
      }
      this.health=this.people.reduce((a,p)=>a+p.health,0)/this.people.length;
      const moodTarget=55+this.heat*.25+this.count('tavern')*14+(this.food>10?5:-35)-(this.crisis?12:0);this.mood=clamp(this.mood+(moodTarget-this.mood)*dt*.025,0,100);
      if(this.heat<8&&this.food<1)this.evac+=dt;else this.evac=Math.max(0,this.evac-dt);
      if(this.evac>30||this.health<12){this.ended=true;this.result='爐心熄滅，殖民地已撤離。';this.note(this.result,'alarm');}
      if(this.crisisCount===3&&this.time>=210&&this.level>=2&&this.health>=35){this.ended=true;this.won=true;this.result='長夜已過，八盞燈火仍在雪原閃耀。';this.note(this.result,'aurora');}
    }
  };
})(Harbor);
