/**
 * @fileoverview Reusable object pool to minimize GC pressure for particles.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class ObjectPool {
    /**
     * @param {Function} factory Creates a fresh inactive object
     * @param {number} initialSize Preallocated pool count
     */
    constructor(factory, initialSize) {
      this._factory = factory;
      this.active = [];
      this.free = [];
      for (let i = 0; i < initialSize; i++) {
        this.free.push(factory());
      }
    }

    acquire() {
      const item = this.free.length > 0 ? this.free.pop() : this._factory();
      this.active.push(item);
      return item;
    }

    releaseAt(index) {
      const last = this.active.length - 1;
      const item = this.active[index];
      if (index !== last) {
        this.active[index] = this.active[last];
      }
      this.active.pop();
      this.free.push(item);
    }

    clear() {
      while (this.active.length > 0) {
        this.free.push(this.active.pop());
      }
    }
  }

  NS.ObjectPool = ObjectPool;
})(window);
