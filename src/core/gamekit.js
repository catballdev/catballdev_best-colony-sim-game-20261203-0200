(function (H) {
  'use strict';
  H.mesh = function (parent, geometry, material, x=0, y=0, z=0) {
    const m=new THREE.Mesh(geometry,material); m.position.set(x,y,z); m.castShadow=true; m.receiveShadow=true; parent.add(m); return m;
  };
  H.box=(p,m,w,h,d,x=0,y=0,z=0)=>H.mesh(p,new THREE.BoxGeometry(w,h,d),m,x,y,z);
  H.cylinder=(p,m,top,bottom,h,x=0,y=0,z=0,n=12)=>H.mesh(p,new THREE.CylinderGeometry(top,bottom,h,n),m,x,y,z);
  H.mat=(color,emissive=null,intensity=1)=>new THREE.MeshStandardMaterial({color,roughness:.76,metalness:.22,...(emissive?{emissive,emissiveIntensity:intensity}:{})});
  H.glow=(color)=>new THREE.MeshBasicMaterial({color,toneMapped:false});
  H.label=function(text,color='#b6f9ff',size=2.5){
    const c=document.createElement('canvas');c.width=512;c.height=128;const x=c.getContext('2d');
    x.textAlign='center';x.textBaseline='middle';x.font='600 48px "Microsoft JhengHei",system-ui,sans-serif';
    x.strokeStyle='#061425';x.lineWidth=10;x.strokeText(text,256,64);x.fillStyle=color;x.fillText(text,256,64);
    const t=new THREE.CanvasTexture(c);t.colorSpace=THREE.SRGBColorSpace;
    const s=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true,depthWrite:false,toneMapped:false}));s.scale.set(size,size/4,1);return s;
  };
  H.line=function(parent,points,color='#62f7ef'){
    const g=new THREE.BufferGeometry().setFromPoints(points.map(p=>new THREE.Vector3(...p)));
    const l=new THREE.Line(g,new THREE.LineBasicMaterial({color,transparent:true,opacity:.72,toneMapped:false}));parent.add(l);return l;
  };
  H.Sound=class{
    constructor(){this.enabled=true;this.context=null;}
    unlock(){try{if(!this.context)this.context=new(window.AudioContext||window.webkitAudioContext)();this.context.resume();}catch{this.enabled=false;}}
    play(kind='click'){
      if(!this.enabled||!this.context)return;
      const ac=this.context,t=ac.currentTime;const notes=kind==='cash'?[660,880,1320]:kind==='alarm'?[220,165,220]:kind==='build'?[330,440,660]:[520];
      notes.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=kind==='alarm'?'triangle':'sine';o.frequency.setValueAtTime(f,t+i*.075);g.gain.setValueAtTime(0,t+i*.075);g.gain.linearRampToValueAtTime(.035,t+i*.075+.012);g.gain.exponentialRampToValueAtTime(.001,t+i*.075+.24);o.connect(g);g.connect(ac.destination);o.start(t+i*.075);o.stop(t+i*.075+.26);});
    }
  };
  H.GameUI=class{
    constructor(game){
      this.game=game;this.time=0;const c=game.config;this.root=document.createElement('div');this.root.className='hud';
      this.root.innerHTML=`<header class="topbar"><div class="brand"><span class="brand-symbol">${c.symbol}</span><span>${c.brand}<small>${c.tagline}</small></span></div><nav><button data-action="help">玩法</button><button data-action="sound" id="sound">音效：開</button><button data-action="bloom" id="bloom">輝光：開</button><button data-action="pause" id="pause">暫停</button></nav></header><section class="intro"><div class="eyebrow">${c.kicker}</div><h1>${c.heading}<b>${c.title}</b></h1><p class="subtitle">${c.subtitle}</p><p class="description">${c.description}</p><button class="launch" data-action="start">${c.startLabel}<span>↗</span></button><div class="title-note">即時三維場景 · 種子 ${c.seed} · 完整離線</div></section><section class="resources" id="resources" aria-live="off"></section><aside class="sidebar" id="sidebar"></aside><section class="dock" id="dock"></section><div class="eventline" id="eventline" role="status"></div><footer><span id="objective">${c.objective}</span><span class="view-hint">拖曳環繞 · 滾輪縮放 · 空白鍵暫停</span></footer><div class="modal-backdrop" id="help" hidden><div class="modal"><h2>操作與目標</h2>${c.help}<button class="launch" data-action="help">返回場景</button></div></div><div class="modal-backdrop" id="result" hidden></div>`;
      document.body.append(this.root);this.resources=this.root.querySelector('#resources');this.sidebar=this.root.querySelector('#sidebar');this.dock=this.root.querySelector('#dock');
      this.root.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b&&!b.disabled&&this.onAction)this.onAction(b.dataset.action,b.dataset.value);});
      this.update(1);
    }
    update(dt){this.time+=dt;if(this.time<.2)return;this.time=0;const v=this.game.hud();this.resources.innerHTML=v.resources;this.sidebar.innerHTML=v.sidebar;this.dock.innerHTML=v.dock;this.root.querySelector('#eventline').textContent=v.event;this.root.querySelector('#objective').textContent=v.objective;}
    start(){this.root.classList.add('running');this.game.started=true;}
    help(){const e=this.root.querySelector('#help');e.hidden=!e.hidden;}
    result(won,content){const e=this.root.querySelector('#result');e.hidden=false;e.innerHTML=`<div class="modal"><div class="eyebrow">${won?'任務完成':'任務結束'}</div><h2>${content}</h2><p>相同種子可重新挑戰，或關閉此視窗檢視場景。</p><button class="launch" data-action="restart">重新開始</button><button data-action="dismiss">檢視場景</button></div>`;}
  };
  H.stat=(icon,name,value,detail='')=>`<div class="stat"><span class="stat-icon">${icon}</span><div><small>${name}</small><strong>${value}</strong><em>${detail}</em></div></div>`;
  H.button=(action,text,value='',disabled=false,active=false)=>`<button data-action="${action}" data-value="${value}" ${disabled?'disabled':''} class="${active?'active':''}">${text}</button>`;
})(Harbor);
