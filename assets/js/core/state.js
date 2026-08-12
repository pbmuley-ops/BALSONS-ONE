/**
 * BALSONS ONE — Application State
 */
(function (global) {
  'use strict';

  const State = {
    user: null,
    config: {},
    modules: [],
    roles: [],
    permissions: {},
    schema: {},
    demoMode: false,
    theme: 'light',
    currentRoute: 'dashboard',
    currentProjectId: null,
    bootstrapped: false,
    charts: {},

    setUser(user) {
      this.user = user;
      Balsons.EventBus.emit('auth:change', user);
    },

    clearUser() {
      this.user = null;
      Balsons.EventBus.emit('auth:change', null);
    },

    setTheme(theme) {
      this.theme = theme === 'dark' ? 'dark' : 'light';
      document.documentElement.setAttribute('data-theme', this.theme);
      localStorage.setItem(this.config.themeKey || 'balsons_theme', this.theme);
      Balsons.EventBus.emit('theme:change', this.theme);
    },

    toggleTheme() {
      this.setTheme(this.theme === 'dark' ? 'light' : 'dark');
    },

    setDemoMode(on) {
      this.demoMode = !!on;
      localStorage.setItem(this.config.demoModeKey || 'balsons_demo_mode', this.demoMode ? '1' : '0');
      Balsons.EventBus.emit('demo:change', this.demoMode);
    },

    setRoute(route) {
      this.currentRoute = route;
      Balsons.EventBus.emit('route:change', route);
    },

    setCurrentProject(projectId) {
      this.currentProjectId = projectId;
      Balsons.EventBus.emit('project:change', projectId);
    }
  };

  global.Balsons = global.Balsons || {};
  global.Balsons.State = State;
})(window);
