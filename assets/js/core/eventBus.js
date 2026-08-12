/**
 * BALSONS ONE — Event Bus
 * Decoupled pub/sub for UI ↔ Services communication (BEDS: no business logic in HTML)
 */
(function (global) {
  'use strict';

  const listeners = new Map();

  const EventBus = {
    on(event, handler) {
      if (!listeners.has(event)) listeners.set(event, new Set());
      listeners.get(event).add(handler);
      return () => this.off(event, handler);
    },
    once(event, handler) {
      const wrap = (payload) => {
        this.off(event, wrap);
        handler(payload);
      };
      return this.on(event, wrap);
    },
    off(event, handler) {
      const set = listeners.get(event);
      if (set) set.delete(handler);
    },
    emit(event, payload) {
      const set = listeners.get(event);
      if (!set) return;
      set.forEach((handler) => {
        try {
          handler(payload);
        } catch (err) {
          console.error(`[EventBus] handler error on ${event}`, err);
        }
      });
    },
    clear() {
      listeners.clear();
    }
  };

  global.Balsons = global.Balsons || {};
  global.Balsons.EventBus = EventBus;
})(window);
