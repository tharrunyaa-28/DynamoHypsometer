/**
 * @fileoverview Lightweight publish/subscribe EventBus for decoupled modules.
 */
(function (global) {
  "use strict";

  const NS = (global.DynamoHypsometer = global.DynamoHypsometer || {});

  class EventBus {
    constructor() {
      /** @type {Map<string, Set<Function>>} */
      this._listeners = new Map();
    }

    /**
     * Subscribe to an event.
     * @param {string} event
     * @param {Function} handler
     * @returns {Function} Unsubscribe function
     */
    on(event, handler) {
      if (!this._listeners.has(event)) {
        this._listeners.set(event, new Set());
      }
      this._listeners.get(event).add(handler);
      return () => this.off(event, handler);
    }

    /**
     * Unsubscribe from an event.
     * @param {string} event
     * @param {Function} handler
     */
    off(event, handler) {
      const set = this._listeners.get(event);
      if (set) {
        set.delete(handler);
      }
    }

    /**
     * Emit an event with an optional payload.
     * @param {string} event
     * @param {*} payload
     */
    emit(event, payload) {
      const set = this._listeners.get(event);
      if (!set) return;
      for (const handler of set) {
        handler(payload);
      }
    }

    clear() {
      this._listeners.clear();
    }
  }

  NS.EventBus = EventBus;
})(window);
