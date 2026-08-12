/**
 * BALSONS ONE — Hash Router
 */
(function (global) {
  'use strict';

  const routes = new Map();

  const Router = {
    register(name, handler) {
      routes.set(name, handler);
    },

    async navigate(name, params = {}) {
      const route = name || 'dashboard';
      Balsons.State.setRoute(route);
      window.location.hash = `#/${route}`;
      const handler = routes.get(route);
      const view = document.getElementById('app-view');
      if (!view) return;
      if (!handler) {
        view.innerHTML = `<div class="empty-state"><h2>Module not found</h2><p>${Balsons.Utils.escapeHtml(route)}</p></div>`;
        return;
      }
      const t0 = performance.now();
      view.classList.add('is-loading');
      try {
        await handler(view, params);
      } catch (err) {
        console.error(err);
        view.innerHTML = `<div class="empty-state"><h2>Error loading module</h2><p>${Balsons.Utils.escapeHtml(err.message)}</p></div>`;
        Balsons.UI.toast(err.message, 'danger');
      } finally {
        view.classList.remove('is-loading');
        const ms = Math.round(performance.now() - t0);
        Balsons.EventBus.emit('nav:perf', { route, ms });
      }
      Balsons.EventBus.emit('nav:done', route);
    },

    current() {
      const hash = window.location.hash.replace(/^#\/?/, '');
      return hash.split('?')[0] || 'dashboard';
    },

    start() {
      window.addEventListener('hashchange', () => {
        if (!Balsons.State.user) return;
        this.navigate(this.current());
      });
    }
  };

  global.Balsons.Router = Router;
})(window);
