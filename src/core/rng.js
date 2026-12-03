(function (H) {
  'use strict';
  // All random streams, including cosmetic effects, use the same algorithm.
  H.mulberry32 = function (seed) {
    let state = seed >>> 0;
    return function () {
      state = (state + 0x6D2B79F5) >>> 0;
      let value = state;
      value = Math.imul(value ^ (value >>> 15), value | 1);
      value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
      return ((value ^ (value >>> 14)) >>> 0) / 4294967296;
    };
  };
  H.RNG = class {
    constructor(seed = 0x4E454F4E) { this.next = H.mulberry32(seed); }
    range(min, max) { return min + (max - min) * this.next(); }
    int(min, max) { return Math.floor(this.range(min, max + 1)); }
    pick(values) {
      if (!values.length) throw new RangeError('Cannot pick from an empty collection');
      return values[this.int(0, values.length - 1)];
    }
    shuffle(values) {
      const result = values.slice();
      for (let i = result.length - 1; i > 0; i--) {
        const j = this.int(0, i);
        [result[i], result[j]] = [result[j], result[i]];
      }
      return result;
    }
  };
  H.vendorRng = new H.RNG(0x54485245);
  H.FixedClock = class {
    constructor(update, step = 1 / 60) {
      this.update = update; this.step = step; this.tick = 0;
      this.accumulator = 0; this.previous = null;
    }
    frame(milliseconds) {
      if (this.previous === null) this.previous = milliseconds;
      const elapsed = Math.max(0, Math.min(0.25, (milliseconds - this.previous) / 1000));
      this.previous = milliseconds;
      this.accumulator += elapsed;
      while (this.accumulator + 1e-12 >= this.step) {
        this.update(this.step, this.tick++);
        this.accumulator -= this.step;
      }
      return Math.max(0, this.accumulator / this.step);
    }
    resetFrame() { this.previous = null; this.accumulator = 0; }
  };
})(globalThis.Harbor = globalThis.Harbor || {});
