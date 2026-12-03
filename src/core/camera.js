(function (H) {
  'use strict';
  H.DioramaCamera = class {
    constructor(canvas) {
      this.camera = new THREE.PerspectiveCamera(32, 1, 0.2, 220);
      this.target = new THREE.Vector3(0, 0.6, 0);
      this.goalTheta = 0.66; this.goalPhi = 1.02; this.goalDistance = 45;
      this.introDuration = 5.2; this.introElapsed = 0;
      this.introFrom = {theta: 1.02, phi: 1.17, distance: 60};
      this.theta = this.introFrom.theta; this.phi = this.introFrom.phi; this.distance = this.introFrom.distance;
      this.minDistance = 26; this.maxDistance = 66;
      this.title = true; this.dragging = false; this.canvas = canvas; this.listeners = [];
      const on = (name, callback, options) => {
        canvas.addEventListener(name, callback, options); this.listeners.push([name, callback, options]);
      };
      on('pointerdown', (event) => {
        if (event.button !== 0) return;
        this.takeControl();
        this.dragging = true; this.pointer = event.pointerId;
        this.x = event.clientX; this.y = event.clientY; canvas.setPointerCapture(event.pointerId);
      });
      on('pointermove', (event) => {
        if (!this.dragging || event.pointerId !== this.pointer) return;
        this.goalTheta -= (event.clientX - this.x) * 0.004;
        this.goalPhi = THREE.MathUtils.clamp(this.goalPhi - (event.clientY - this.y) * 0.003, 0.52, 1.38);
        this.x = event.clientX; this.y = event.clientY;
      });
      const release = () => { this.dragging = false; };
      on('pointerup', release); on('pointercancel', release); on('lostpointercapture', release);
      on('wheel', (event) => {
        event.preventDefault();
        this.takeControl();
        this.goalDistance = THREE.MathUtils.clamp(this.goalDistance * Math.exp(event.deltaY * 0.001), this.minDistance, this.maxDistance);
      }, {passive: false});
      this.update(0);
    }
    update(dt) {
      if (this.title && !this.dragging) this.goalTheta += dt * 0.025;
      const damping = 1 - Math.exp(-dt * 6);
      if (this.introElapsed < this.introDuration) {
        this.introElapsed = Math.min(this.introDuration, this.introElapsed + dt);
        const t = this.introElapsed / this.introDuration, ease = t * t * (3 - 2 * t);
        this.theta = THREE.MathUtils.lerp(this.introFrom.theta, this.goalTheta, ease);
        this.phi = THREE.MathUtils.lerp(this.introFrom.phi, this.goalPhi, ease);
        this.distance = THREE.MathUtils.lerp(this.introFrom.distance, this.goalDistance, ease);
      } else {
        this.theta += (this.goalTheta - this.theta) * damping;
        this.phi += (this.goalPhi - this.phi) * damping;
        this.distance += (this.goalDistance - this.distance) * damping;
      }
      const distance = this.distance * Math.max(1, 1 / (this.camera.aspect * 1.3));
      this.camera.position.set(
        this.target.x + Math.sin(this.theta) * Math.sin(this.phi) * distance,
        this.target.y + Math.cos(this.phi) * distance,
        this.target.z + Math.cos(this.theta) * Math.sin(this.phi) * distance
      );
      this.camera.lookAt(this.target);
    }
    takeControl() {
      if (this.introElapsed >= this.introDuration) return;
      this.introElapsed = this.introDuration;
      this.goalTheta = this.theta; this.goalPhi = this.phi; this.goalDistance = this.distance;
    }
    reset() { this.goalTheta = 0.66; this.goalPhi = 1.02; this.goalDistance = 45; this.title = true; }
    dispose() { for (const args of this.listeners) this.canvas.removeEventListener(...args); }
  };
})(Harbor);
