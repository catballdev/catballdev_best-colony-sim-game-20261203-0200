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
    x.textBaseline='alphabetic';let metrics=x.measureText(text);
    if(metrics.width>480){x.font='600 '+(48*480/metrics.width)+'px "Microsoft JhengHei",system-ui,sans-serif';metrics=x.measureText(text);}
    const y=64+((metrics.actualBoundingBoxAscent||34)-(metrics.actualBoundingBoxDescent||10))/2;
    x.strokeStyle='#061425';x.lineWidth=10;x.strokeText(text,256,y);x.fillStyle=color;x.fillText(text,256,y);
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
      const ac=this.context,t=ac.currentTime;const notes=kind==='level'?[523,659,784,1047,1319]:kind==='cash'?[660,880,1320]:kind==='alarm'?[220,165,220]:kind==='build'?[330,440,660]:[520];
      notes.forEach((f,i)=>{const o=ac.createOscillator(),g=ac.createGain();o.type=kind==='alarm'?'triangle':'sine';o.frequency.setValueAtTime(f,t+i*.075);g.gain.setValueAtTime(0,t+i*.075);g.gain.linearRampToValueAtTime(.035,t+i*.075+.012);g.gain.exponentialRampToValueAtTime(.001,t+i*.075+.24);o.connect(g);g.connect(ac.destination);o.start(t+i*.075);o.stop(t+i*.075+.26);});
    }
  };
  const paths={
    fire:'M12 2c2 5-3 5-1 9 2-1 3-3 3-5 5 5 7 9 4 13-3 4-11 3-13-1-3-5 1-9 4-12-1 4-1 6 1 7 3-3 4-6 2-11Z',
    wood:'m12 2 7 9h-4l5 6h-6v5h-4v-5H4l5-6H5Z',
    ore:'m12 3 9 8-9 10L3 11Z M3 11h18M8 6l4 15 4-15',
    food:'M5 3v6c0 3 6 3 6 0V3M8 3v18M18 3c-5 4-5 10 0 10V3v18',
    heart:'M12 21 3 12C-2 5 6 0 12 7c6-7 14-2 9 5Z',
    help:'M9 8a3 3 0 1 1 5 2c-2 1-2 2-2 4m0 3v1 M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20',
    sound:'M3 9h4l5-5v16l-5-5H3Z M16 8q4 4 0 8m3-11q7 7 0 14',
    pause:'M8 5v14M16 5v14',play:'m8 4 12 8-12 8Z',
    glow:'M12 6v12M6 12h12M4 4l3 3m10 10 3 3M20 4l-3 3M7 17l-3 3',
    lock:'M6 11h12v10H6ZM8 11V7a4 4 0 0 1 8 0v4m-4 4v2',
    home:'m2 11 10-9 10 9M5 10v11h14V10M10 21v-7h4v7',
    mine:'m3 19 9-12 4 4-11 10ZM7 4c5-4 11-1 14 4l-4 2C14 6 12 4 7 4',
    cup:'M4 6h13v10a5 5 0 0 1-10 0V6m10 1h3v7h-3M5 22h14M9 1v2m5-2v2',
    clinic:'M8 3h8v5h5v8h-5v5H8v-5H3V8h5Z',
    upgrade:'m4 13 8-9 8 9h-5v8H9v-8Z',
    bolt:'m13 2-9 12h7l-1 8 10-13h-7Z',
    shield:'m12 2 8 3v7q-1 7-8 10-7-3-8-10V5Zm-4 10 3 3 5-6',
    focus:'M2 7V2h5m10 0h5v5M2 17v5h5m10 0h5v-5M7 12h10m-5-5v10',
    speed:'m3 5 8 7-8 7Zm10 0 8 7-8 7Z',
    money:'M12 2v20m5-16H9a4 4 0 0 0 0 8h6a4 4 0 0 1 0 8H6',
    crate:'m3 7 9-5 9 5v10l-9 5-9-5Zm0 0 9 5 9-5m-9 5v10M7 4l10 5',
    press:'M4 3h16v5H4Zm3 5v5h10V8M3 21h18M6 21v-5h12v5',
    dock:'M3 21h18M5 21V9h14v12M4 9l8-6 8 6M8 13v4m8-4v4',
    drone:'m12 6 4 6-4 6-4-6Zm-4 6H3m13 0h5M2 9v6m20-6v6M12 2v4m0 12v4',
    expand:'M3 9V3h6m6 0h6v6M3 15v6h6m6 0h6v-6M3 3l6 6m12-6-6 6M3 21l6-6m12 6-6-6',
    clock:'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18m0 4v6l4 2',
    cancel:'m6 6 12 12M6 18 18 6'
  };
  H.icon=(name)=>`<svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="${paths[name]||paths.crate}"/></svg>`;
  H.button=(action,text,value='',disabled=false,active=false)=>`<button data-action="${action}" data-value="${value}" ${disabled?'disabled':''} class="${active?'active':''}">${text}</button>`;
  H.fmt=value=>Math.abs(value)<1e6?Math.floor(value).toLocaleString('zh-TW'):value.toExponential(2);
  H.rate=value=>(value>=0?'+':'−')+(Math.abs(value)<1e4?Math.abs(value).toFixed(1):H.fmt(Math.abs(value)));
  H.stat=(icon,name,value)=>`<div class="stat" title="${name}" aria-label="${name} ${value}">${H.icon(icon)}<strong>${value}</strong><small>${name}</small></div>`;
  H.tile=({action,value='',icon,label,cost='',required=1,level=1,disabled=false,active=false,fresh=false})=>{
    const locked=level<required;
    return `<button class="tile ${locked?'locked':''} ${active?'active':''} ${fresh&&!locked?'unlocked':''}" data-key="${action}:${value}" data-action="${action}" data-value="${value}" ${locked||disabled?'disabled':''} title="${label} · ${locked?'需要 Lv'+required:cost}" aria-label="${label} · ${locked?'需要等級 '+required:cost}"><span class="tile-icon">${H.icon(locked?'lock':icon)}</span><span class="tile-label">${label}</span><span class="cost">${locked?'Lv'+required:cost}</span></button>`;
  };
  H.GameUI=class{
    constructor(game){
      this.game=game;this.time=0;this.lastLevel=1;this.bannerUntil=0;const c=game.config;
      this.root=document.createElement('div');this.root.className='hud';
      const tool=(action,icon,label)=>`<button class="round" id="${action}" data-action="${action}" title="${label}" aria-label="${label}">${H.icon(icon)}</button>`;
      this.root.innerHTML=`<div class="brand">${H.icon('fire')}<span>${c.brand}</span></div><nav>${tool('help','help','玩法')}${tool('sound','sound','音效：開')}${tool('bloom','glow','輝光：開')}${tool('pause','pause','暫停')}</nav><div class="top-hud"><section class="resources" id="resources"></section><div class="experience"><span class="level-badge" id="level"></span><div class="xp-track" role="progressbar" aria-label="升級經驗"><i id="xp-fill"></i></div><span id="xp-text"></span></div><div class="objective-capsule"><span id="objective"></span><div class="goal-track"><i id="goal-fill"></i></div></div><div class="forecast" id="forecast"></div><div id="pause-label" hidden>已暫停</div></div><section class="intro"><div class="eyebrow">${c.kicker}</div><h1>${c.heading.replace('<br>','')}<b>${c.title}</b></h1><p>${c.subtitle}</p><button class="launch" data-action="start">${c.startLabel}${H.icon('play')}</button><small>拖曳環繞 · 滾輪縮放 · 空白鍵暫停</small></section><div class="level-banner" id="level-banner" role="status" hidden></div><div class="bottom-hud"><div class="taskbar" id="taskbar"></div><div class="eventline" id="eventline" role="status"></div><aside class="context" id="context"></aside><section class="dock" id="dock" aria-label="建造與指令列"></section></div><div class="modal-backdrop" id="help-panel" hidden><div class="modal"><h2>操作與目標</h2>${c.help}<button class="launch" data-action="help">返回場景</button></div></div><div class="modal-backdrop" id="result" hidden></div>`;
      document.body.append(this.root);this.resources=this.root.querySelector('#resources');this.context=this.root.querySelector('#context');this.dock=this.root.querySelector('#dock');
      this.root.addEventListener('click',e=>{const b=e.target.closest('[data-action]');if(b&&!b.disabled&&this.onAction)this.onAction(b.dataset.action,b.dataset.value);});
      this.update(1);
    }
    setHTML(el,html){if(el._html!==html){el.innerHTML=html;el._html=html;}}
    update(dt){
      this.time+=dt;if(this.time<.15)return;this.time=0;const v=this.game.hud(),s=this.game.model;
      this.setHTML(this.resources,v.resources);this.setHTML(this.root.querySelector('#forecast'),v.forecast||'');this.setHTML(this.root.querySelector('#taskbar'),v.task||'');this.setHTML(this.context,v.context||'');
      // 更新同一顆圖示磚，保留焦點、捲動位置及一次性的解鎖動畫。
      const temp=document.createElement('div');temp.innerHTML=v.dock;
      const keys=new Set();for(const node of [...temp.children]){const key=node.dataset.key;keys.add(key);let old=[...this.dock.children].find(n=>n.dataset.key===key);if(!old){this.dock.append(node);continue;}for(const a of ['class','title','aria-label','data-action','data-value'])old.setAttribute(a,node.getAttribute(a)||'');old.disabled=node.disabled;if(old.innerHTML!==node.innerHTML)old.innerHTML=node.innerHTML;}
      for(const node of [...this.dock.children])if(!keys.has(node.dataset.key))node.remove();
      this.root.querySelector('#eventline').textContent=v.event;
      this.root.querySelector('#objective').textContent=v.objective;this.root.querySelector('#goal-fill').style.width=Math.min(100,v.progress*100)+'%';
      const level=s.stationLevel||s.authorityLevel||1,base=s.xpBase,next=s.nextXP;
      this.root.querySelector('#level').textContent=(s.stationLevel?'觀測站':'港務局')+' Lv'+level;
      this.root.querySelector('#xp-fill').style.width=Math.max(0,Math.min(100,(s.xp-base)/(next-base)*100))+'%';
      const track=this.root.querySelector('.xp-track');track.setAttribute('aria-valuemin',base);track.setAttribute('aria-valuemax',next);track.setAttribute('aria-valuenow',Math.min(next,Math.floor(s.xp)));
      this.root.querySelector('#xp-text').textContent=H.fmt(s.xp-base)+' / '+H.fmt(next-base)+' XP';
      const banner=this.root.querySelector('#level-banner');if(level>this.lastLevel){this.lastLevel=level;this.bannerUntil=this.game.time+4;banner.textContent=(s.stationLevel?'觀測站':'港務局')+' Lv'+level+(level%5===0?' · 五級里程碑！':level>=5?' · 永久效率 +4%':' · 新指令已解鎖');banner.hidden=false;}
      const landmark=s.events.filter(e=>e.kind==='landmark').at(-1);if(landmark&&landmark.id!==this.lastLandmark){this.lastLandmark=landmark.id;this.bannerUntil=this.game.time+5;banner.textContent=landmark.text;banner.hidden=false;}if(this.game.time>=this.bannerUntil)banner.hidden=true;
    }
    start(){this.root.classList.add('running');this.game.started=true;}
    help(){const e=this.root.querySelector('#help-panel');e.hidden=!e.hidden;}
    get helpOpen(){return !this.root.querySelector('#help-panel').hidden;}
    result(won,content){const e=this.root.querySelector('#result');e.hidden=false;e.innerHTML=`<div class="modal result"><div class="eyebrow">${won?(this.game.model.stationLevel?'存活完成':'合約完成'):'殖民地熄滅'}</div><h2>${content}</h2><div class="result-stats">${this.game.summary()}</div><button class="launch" data-action="restart">重新開始</button><button data-action="dismiss">檢視場景</button></div>`;}
  };
})(Harbor);
