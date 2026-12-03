(function (H) {
  'use strict';
  H.ParticlePool = class {
    constructor(scene, {capacity = 420, seed = 907} = {}) {
      this.capacity = capacity; this.rng = new H.RNG(seed); this.cursor = 0; this.emitters = [];
      this.items = Array.from({length: capacity}, () => ({
        active: false, position: new THREE.Vector3(), velocity: new THREE.Vector3(),
        age: 0, life: 1, size: 0.05, gravity: -1, color: new THREE.Color(),
        midColor: new THREE.Color(), endColor: new THREE.Color()
      }));
      this.dummy = new THREE.Object3D(); this.color = new THREE.Color();
      this.mesh = new THREE.InstancedMesh(new THREE.OctahedronGeometry(1, 0), new THREE.MeshBasicMaterial({
        color: '#ffffff', blending: THREE.AdditiveBlending, transparent: true, depthWrite: false, toneMapped: false
      }), capacity);
      this.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      this.mesh.frustumCulled = false; this.mesh.name = 'seeded-particle-pool';
      for (let i = 0; i < capacity; i++) {
        this.dummy.scale.setScalar(0); this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix); this.mesh.setColorAt(i, new THREE.Color(0, 0, 0));
      }
      this.mesh.instanceColor.setUsage(THREE.DynamicDrawUsage); scene.add(this.mesh);
    }
    burst(position, count, options = {}) {
      for (let i = 0; i < count; i++) {
        const slot = this.cursor; this.cursor = (this.cursor + 1) % this.capacity;
        const item = this.items[slot], angle = this.rng.range(0, Math.PI * 2);
        const radius = this.rng.range(0, options.spread ?? 0.55);
        item.active = true; item.age = 0; item.life = this.rng.range(options.lifeMin ?? 1, options.lifeMax ?? 2.6);
        item.position.copy(position);
        item.position.x += this.rng.range(-0.08, 0.08); item.position.z += this.rng.range(-0.08, 0.08);
        item.velocity.set(Math.cos(angle) * radius, this.rng.range(options.speedMin ?? 1.6, options.speedMax ?? 3.6), Math.sin(angle) * radius);
        item.gravity = options.gravity ?? -1.4; item.size = this.rng.range(0.025, 0.085);
        item.color.set(options.color ?? '#66f9ff');
        item.midColor.set(options.midColor ?? '#9391ff'); item.endColor.set(options.endColor ?? '#ff75ca');
      }
    }
    continuous(position, rate, options = {}) {
      const emitter = {position: position.clone(), rate, options, credit: 0, enabled: true};
      this.emitters.push(emitter); return emitter;
    }
    update(dt, activity = 1) {
      for (const emitter of this.emitters) {
        if (!emitter.enabled) continue;
        emitter.credit += emitter.rate * activity * dt;
        const count = Math.floor(emitter.credit); emitter.credit -= count;
        this.burst(emitter.position, count, emitter.options);
      }
      for (let i = 0; i < this.capacity; i++) {
        const item = this.items[i];
        if (item.active) {
          item.age += dt;
          if (item.age >= item.life) item.active = false;
          else {
            item.velocity.y += item.gravity * dt; item.position.addScaledVector(item.velocity, dt);
            const progress = item.age / item.life;
            this.dummy.position.copy(item.position);
            this.dummy.rotation.set(item.age * 2, item.age, 0);
            this.dummy.scale.setScalar(item.size * Math.sin(Math.PI * Math.min(1, progress * 1.4)));
            if (progress < 0.5) this.color.copy(item.color).lerp(item.midColor, progress * 2);
            else this.color.copy(item.midColor).lerp(item.endColor, (progress - 0.5) * 2);
            this.color.multiplyScalar(2.8 * (1 - progress)); this.mesh.setColorAt(i, this.color);
          }
        }
        if (!item.active) this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix(); this.mesh.setMatrixAt(i, this.dummy.matrix);
      }
      this.mesh.instanceMatrix.needsUpdate = true; this.mesh.instanceColor.needsUpdate = true;
    }
    dispose() { this.mesh.removeFromParent(); this.mesh.geometry.dispose(); this.mesh.material.dispose(); }
  };
})(Harbor);
