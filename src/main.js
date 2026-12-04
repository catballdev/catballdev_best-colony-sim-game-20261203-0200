(function(H){
'use strict';
const canvas=document.querySelector('#world');
const fail=e=>{console.error(e);const d=document.createElement('div');d.className='error-screen';const p=document.createElement('div');p.textContent='場景無法啟動：'+e.message+'。請使用支援 WebGL2 的瀏覽器。';d.append(p);document.body.append(d);};
try{
 const world=H.createWorld(canvas),orbit=new H.DioramaCamera(canvas),sound=new H.Sound(),game=new H.Game(world,sound),ui=new H.GameUI(game);
 let paused=false,bloom=true,speed=1,finished=false;game.orbit=orbit;game.ui=ui;
 const step=dt=>{orbit.update(dt);if(paused||ui.helpOpen)return;for(let i=0;i<speed;i++)game.update(dt);ui.update(dt);if(game.model.ended&&!finished){finished=true;ui.result(game.model.won,game.model.result);}};
 const clock=new H.FixedClock(step);
 const resize=()=>{world.resize(orbit.camera);orbit.camera.clearViewOffset();orbit.camera.updateProjectionMatrix();orbit.update(0);};
 const start=()=>{if(game.started)return;sound.unlock();sound.play('build');game.start();ui.start();orbit.title=false;orbit.takeControl();orbit.goalDistance=game.distance||44;resize();ui.update(1);};
 const pause=()=>{paused=!paused;ui.root.querySelector('#pause').innerHTML=H.icon(paused?'play':'pause');ui.root.querySelector('#pause').setAttribute('aria-label',paused?'繼續':'暫停');ui.root.querySelector('#pause').title=paused?'繼續':'暫停';ui.root.querySelector('#pause-label').hidden=!paused;clock.resetFrame();};
 ui.onAction=(a,v)=>{if(a==='start')start();else if(a==='pause')pause();else if(a==='sound'){sound.unlock();sound.enabled=!sound.enabled;ui.root.querySelector('#sound').setAttribute('aria-label','音效：'+(sound.enabled?'開':'關'));ui.root.querySelector('#sound').title='音效：'+(sound.enabled?'開':'關');ui.root.querySelector('#sound').classList.toggle('active',!sound.enabled);}else if(a==='bloom'){bloom=!bloom;ui.root.querySelector('#bloom').setAttribute('aria-label','輝光：'+(bloom?'開':'關'));ui.root.querySelector('#bloom').title='輝光：'+(bloom?'開':'關');ui.root.querySelector('#bloom').classList.toggle('active',!bloom);}else if(a==='help')ui.help();else if(a==='restart')location.reload();else if(a==='dismiss')ui.root.querySelector('#result').hidden=true;else if(a==='speed'){speed=speed===1?2:1;ui.update(1);}else if(game.started&&!paused&&!game.model.ended){sound.unlock();game.handle(a,v);ui.update(1);}};
 addEventListener('resize',resize);addEventListener('keydown',e=>{if(e.repeat||e.target.closest('button,input,select'))return;if(e.code==='Enter')start();if(e.code==='Space'){e.preventDefault();pause();}if(e.code==='Escape')game.handle('cancel');});
 document.addEventListener('visibilitychange',()=>clock.resetFrame());canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();fail(new Error('WebGL 繪圖內容已遺失，請重新載入'));});
 resize();ui.update(1);H.app={world,orbit,game,ui,sound,clock,start,pause,get paused(){return paused;},get speed(){return speed;},stepTicks(n){for(let i=0;i<n;i++)step(1/60);}};
 function frame(t){clock.frame(t);if(bloom)world.bloom.render(world.scene,orbit.camera);else{world.renderer.setRenderTarget(null);world.renderer.render(world.scene,orbit.camera);}requestAnimationFrame(frame);}requestAnimationFrame(frame);
}catch(e){fail(e);}
})(Harbor);
