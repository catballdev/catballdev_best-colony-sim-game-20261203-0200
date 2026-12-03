(function (H) {
  'use strict';
  const vertexShader = 'varying vec2 vUv; void main(){vUv=uv;gl_Position=vec4(position.xy,0.,1.);}';
  H.Bloom = class {
    constructor(renderer) {
      this.renderer = renderer; this.strength = 0.82;
      this.scene = new THREE.Scene();
      this.camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
      this.quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2));
      this.quad.frustumCulled = false; this.scene.add(this.quad);
      const targetType = renderer.extensions.has('EXT_color_buffer_float') ? THREE.HalfFloatType : THREE.UnsignedByteType;
      const target = () => new THREE.WebGLRenderTarget(1, 1, {
        type: targetType, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter,
        depthBuffer: false, stencilBuffer: false
      });
      this.source = target(); this.source.depthBuffer = true; this.source.samples = 4;
      this.bright = target(); this.ping = target(); this.pong = target();
      this.widePing = target(); this.wide = target();
      const shader = (uniforms, fragmentShader, toneMapped = false) => new THREE.ShaderMaterial({
        uniforms, vertexShader, fragmentShader, depthTest: false, depthWrite: false, toneMapped
      });
      this.extract = shader({tInput: {value: null}, threshold: {value: 0.82}}, `
        varying vec2 vUv; uniform sampler2D tInput; uniform float threshold;
        void main(){vec3 c=texture2D(tInput,vUv).rgb; float l=max(max(c.r,c.g),c.b);
          float knee=.45; float s=clamp(l-threshold+knee,0.,2.*knee);
          s=s*s/(4.*knee+.0001);float contribution=max(l-threshold,s)/max(l,.0001);
          gl_FragColor=vec4(c*contribution,1.);}`);
      this.blur = shader({tInput: {value: null}, direction: {value: new THREE.Vector2()}}, `
        varying vec2 vUv; uniform sampler2D tInput; uniform vec2 direction;
        void main(){vec3 c=texture2D(tInput,vUv).rgb*.227027;
          c+=texture2D(tInput,vUv+direction*1.384615).rgb*.316216;
          c+=texture2D(tInput,vUv-direction*1.384615).rgb*.316216;
          c+=texture2D(tInput,vUv+direction*3.230769).rgb*.070270;
          c+=texture2D(tInput,vUv-direction*3.230769).rgb*.070270;
          gl_FragColor=vec4(c,1.);}`);
      this.combine = shader({tScene: {value: null}, tBloom: {value: null}, tWide: {value: null}, strength: {value: this.strength}}, `
        varying vec2 vUv; uniform sampler2D tScene; uniform sampler2D tBloom; uniform sampler2D tWide; uniform float strength;
        void main(){vec3 glow=texture2D(tBloom,vUv).rgb*.65+texture2D(tWide,vUv).rgb*.35;
          vec3 color=texture2D(tScene,vUv).rgb+glow*strength;
          float edge=1.-smoothstep(.22,.92,distance(vUv,vec2(.55,.50)));
          gl_FragColor=vec4(color*(.80+.20*edge),1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`, true);
    }
    pass(material, target) {
      this.quad.material = material; this.renderer.setRenderTarget(target);
      this.renderer.render(this.scene, this.camera);
    }
    resize(width, height) {
      this.width = Math.max(1, Math.floor(width / 2)); this.height = Math.max(1, Math.floor(height / 2));
      this.source.setSize(width, height);
      for (const target of [this.bright, this.ping, this.pong]) target.setSize(this.width, this.height);
      this.wideWidth = Math.max(1, Math.floor(this.width / 2)); this.wideHeight = Math.max(1, Math.floor(this.height / 2));
      this.widePing.setSize(this.wideWidth, this.wideHeight); this.wide.setSize(this.wideWidth, this.wideHeight);
    }
    render(scene, camera) {
      const renderer = this.renderer;
      renderer.setRenderTarget(this.source); renderer.render(scene, camera);
      this.extract.uniforms.tInput.value = this.source.texture; this.pass(this.extract, this.bright);
      let input = this.bright;
      for (let i = 0; i < 3; i++) {
        this.blur.uniforms.tInput.value = input.texture;
        this.blur.uniforms.direction.value.set((1 + i) / this.width, 0); this.pass(this.blur, this.ping);
        this.blur.uniforms.tInput.value = this.ping.texture;
        this.blur.uniforms.direction.value.set(0, (1 + i) / this.height); this.pass(this.blur, this.pong);
        input = this.pong;
      }
      // A second, lower-resolution Gaussian lobe adds a broad halo without
      // flattening the crisp, narrow bloom around the miniature's light strips.
      this.blur.uniforms.tInput.value = this.pong.texture;
      this.blur.uniforms.direction.value.set(2.5 / this.wideWidth, 0); this.pass(this.blur, this.widePing);
      this.blur.uniforms.tInput.value = this.widePing.texture;
      this.blur.uniforms.direction.value.set(0, 2.5 / this.wideHeight); this.pass(this.blur, this.wide);
      this.combine.uniforms.tScene.value = this.source.texture;
      this.combine.uniforms.tBloom.value = this.pong.texture;
      this.combine.uniforms.tWide.value = this.wide.texture;
      this.combine.uniforms.strength.value = this.strength;
      this.pass(this.combine, null);
    }
    dispose() {
      for (const item of [this.source, this.bright, this.ping, this.pong, this.widePing, this.wide, this.extract, this.blur, this.combine, this.quad.geometry]) item.dispose();
    }
  };
  H.createWorld = function (canvas) {
    const context = canvas.getContext('webgl2', {alpha: false, antialias: false, powerPreference: 'high-performance'});
    if (!context) throw new Error('此場景需要支援 WebGL2 的瀏覽器與顯示卡。');
    const renderer = new THREE.WebGLRenderer({canvas, context, antialias: false});
    renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.12;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#100e25'); scene.fog = new THREE.FogExp2('#100e25', 0.012);
    scene.add(new THREE.HemisphereLight('#b1d2ff', '#25143e', 2.2));
    const sun = new THREE.DirectionalLight('#ffe5c2', 4.2);
    sun.position.set(-12, 24, 12); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.near = 4; sun.shadow.camera.far = 58;
    Object.assign(sun.shadow.camera, {left: -17, right: 17, top: 17, bottom: -17});
    sun.shadow.normalBias = 0.025; sun.shadow.bias = -0.00012;
    sun.shadow.camera.updateProjectionMatrix(); scene.add(sun);
    const cyan = new THREE.PointLight('#42e9ff', 100, 32, 2); cyan.position.set(4, 7, 4); scene.add(cyan);
    const pink = new THREE.PointLight('#fa39c7', 95, 30, 2); pink.position.set(-6, 4, -5); scene.add(pink);
    const bloom = new H.Bloom(renderer);
    const resize = (camera) => {
      const width = Math.max(1, innerWidth), height = Math.max(1, innerHeight);
      renderer.setSize(width, height, false);
      const size = renderer.getDrawingBufferSize(new THREE.Vector2()); bloom.resize(size.x, size.y);
      camera.aspect = width / height;
      camera.setViewOffset(width, height, width > 900 ? -width * 0.12 : 0, height * 0.015, width, height);
      camera.updateProjectionMatrix();
    };
    return {renderer, scene, bloom, resize, sun};
  };
})(Harbor);
