(function (H) {
  'use strict';
  H.UI = class {
    constructor() {
      this.root = document.createElement('div'); this.root.className = 'hud';
      this.root.innerHTML = `
        <header class="topbar">
          <a class="brand" href="#" aria-label="返回港口總覽"><span class="brand-mark"><i></i><i></i><i></i></span><span>NEON<span class="brand-light"> HARBOR</span><small>浮空港務局 ／ SECTOR 07</small></span></a>
          <nav class="topnav" aria-label="顯示控制"><span class="status"><i></i>核心連線正常</span><button class="quiet" id="quality" aria-pressed="true">輝光：開</button><button class="icon-button" id="pause" aria-label="暫停場景" title="暫停／繼續（空白鍵）">Ⅱ</button></nav>
        </header>
        <main class="intro" aria-labelledby="scene-title">
          <div class="eyebrow"><span></span> MINIATURE WORLD · 001</div>
          <h1 id="scene-title">NEON<br><span>MECHPORT</span><b>浮空霓虹機甲港</b></h1>
          <p class="subtitle">雲海之上，一座不眠的機械之城。</p>
          <p class="description">循著金色航道，喚醒港口的每一束光。<br>你的浮空世界，即將開始運轉。</p>
          <button class="launch" id="start"><span class="play">▶</span><span>啟動港口<small>ENTER THE HARBOR</small></span><span class="arrow">↗</span></button>
          <div class="build-note"><span>PHASE 01</span> 視覺核心測試 <i>／</i> 種子 4801</div>
        </main>
        <div class="live-badge glass" hidden><i></i><span>港口運作中</span><b>2.4×</b></div>
        <aside class="telemetry glass" aria-label="能源狀態">
          <div class="panel-heading"><span>港口能源</span><span class="micro">CORE / 01</span></div>
          <div class="energy-value"><strong id="energy">98.6</strong><span>%<small>輸出穩定</small></span><span class="sparkline">▁▂▂▃▂▄▅▄▆▅▇</span></div>
          <div class="meter"><span></span></div>
          <div class="panel-footer"><i></i> 反應爐在線 <span>+12.8 MW</span></div>
        </aside>
        <div class="location-tag"><span class="crosshair">＋</span><div><strong>天穹中央機庫</strong><small>SKYDOCK — ALT. 2,840 M</small></div><span class="location-line"></span></div>
        <section class="resource-bar glass" aria-label="港口資源">
          <div class="resource"><span class="resource-icon gold">◈</span><div><small>運輸貨流</small><strong id="cargo">1,284</strong><em>單位 / 分</em></div><span class="change">↗ 12.4%</span></div>
          <div class="resource"><span class="resource-icon cyan">⬡</span><div><small>核心能量</small><strong>8,640</strong><em>MWh</em></div><span class="mini-bars"><i></i><i></i><i></i><i></i><i></i></span></div>
          <div class="resource"><span class="resource-icon pink">⌘</span><div><small>港口設施</small><strong>07<span> / 07</span></strong><em>全部在線</em></div><span class="online-dot"></span></div>
          <button class="overview" id="overview"><span>◎</span> 港口總覽 <span>↗</span></button>
        </section>
        <footer class="footer"><span><b>◉</b> 浮空霓虹機甲港 · 視覺核心測試</span><span class="instructions">拖曳旋轉 <i>·</i> 滾輪縮放 <i>·</i> 空白鍵暫停</span><span>WEBGL 2 <i>／</i> <span id="clock">00:00</span></span></footer>
        <div class="toast glass" role="status" hidden></div>`;
      document.body.appendChild(this.root);
      this.startButton = this.root.querySelector('#start'); this.title = true; this.lastSecond = -1;
      this.startButton.addEventListener('click', () => { if (this.onStart) this.onStart(); });
      this.root.querySelector('#pause').addEventListener('click', () => this.onPause?.());
      this.root.querySelector('#quality').addEventListener('click', () => this.onQuality?.());
      const overview = (event) => { event.preventDefault(); this.onOverview?.(); };
      this.root.querySelector('#overview').addEventListener('click', overview);
      this.root.querySelector('.brand').addEventListener('click', overview);
    }
    start() {
      this.title = false; this.root.classList.add('running');
      this.root.querySelector('.live-badge').hidden = false;
      this.message('港口已啟動 · 貨流與噴泉進入高速運作');
    }
    overview() { this.title = true; this.root.classList.remove('running'); this.root.querySelector('.live-badge').hidden = true; }
    setPaused(paused) {
      const button = this.root.querySelector('#pause');
      button.textContent = paused ? '▶' : 'Ⅱ'; button.setAttribute('aria-label', paused ? '繼續場景' : '暫停場景');
      button.setAttribute('aria-pressed', String(paused));
      this.message(paused ? '場景已暫停' : '場景繼續運作');
    }
    setQuality(enabled) {
      const button = this.root.querySelector('#quality');
      button.textContent = '輝光：' + (enabled ? '開' : '關'); button.setAttribute('aria-pressed', String(enabled));
    }
    message(text) {
      const toast = this.root.querySelector('.toast'); toast.textContent = text; toast.hidden = false;
      this.toastRemaining = 3.5;
    }
    update(dt, time, activity) {
      if (this.toastRemaining > 0) {
        this.toastRemaining -= dt;
        if (this.toastRemaining <= 0) this.root.querySelector('.toast').hidden = true;
      }
      const seconds = Math.floor(time);
      if (seconds === this.lastSecond) return;
      this.lastSecond = seconds;
      this.root.querySelector('#clock').textContent = String(Math.floor(seconds / 60)).padStart(2, '0') + ':' + String(seconds % 60).padStart(2, '0');
      this.root.querySelector('#cargo').textContent = Math.floor(1284 * activity).toLocaleString('en-US');
      this.root.querySelector('#energy').textContent = (98.6 + Math.sin(time * 0.4) * 0.3).toFixed(1);
    }
  };
})(Harbor);
