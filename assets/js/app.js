/**
 * BALSONS ONE — Application Bootstrap
 * Architecture: UI → Services → Business Logic → Validation → Repository → IndexedDB
 */
(function () {
  'use strict';

  async function loadJson(path) {
    const res = await fetch(path);
    if (!res.ok) throw new Error(`Failed to load ${path}`);
    return res.json();
  }

  async function boot() {
    const t0 = performance.now();
    const bootEl = document.getElementById('app-view');

    try {
      const [appConfig, modulesConfig, rolesConfig, permissionsConfig, schemaConfig] = await Promise.all([
        loadJson('assets/js/config/app.config.json'),
        loadJson('assets/js/config/modules.config.json'),
        loadJson('assets/js/config/roles.config.json'),
        loadJson('assets/js/config/permissions.config.json'),
        loadJson('assets/js/config/schema.config.json')
      ]);

      Balsons.State.config = { ...appConfig, groups: modulesConfig.groups };
      Balsons.State.modules = modulesConfig.modules;
      Balsons.State._groupNames = modulesConfig.groups;
      Balsons.State.roles = rolesConfig.roles;
      Balsons.State.permissions = permissionsConfig.matrix;
      Balsons.State.schema = schemaConfig;

      const theme = localStorage.getItem(appConfig.themeKey) || 'light';
      Balsons.State.setTheme(theme);

      const demoFlag = localStorage.getItem(appConfig.demoModeKey);
      if (demoFlag === '1') Balsons.State.demoMode = true;

      await Balsons.Database.init(appConfig, schemaConfig);
      await Balsons.Services.Auth.ensureSeedUsers();

      Balsons.Shell.bindChrome();
      Balsons.Router.start();

      const sessionUser = await Balsons.Services.Auth.restoreSession();
      const startupMs = Math.round(performance.now() - t0);
      console.info(`[BALSONS ONE] Startup ${startupMs}ms (target ≤ ${appConfig.performance.startupMs}ms)`);

      if (sessionUser) {
        if (await Balsons.Services.Demo.isSeeded()) {
          Balsons.State.setDemoMode(true);
        }
        Balsons.Shell.showApp();
        await Balsons.Router.navigate(Balsons.Router.current() || 'dashboard');
      } else {
        Balsons.Shell.showLogin();
      }

      Balsons.State.bootstrapped = true;
      Balsons.EventBus.emit('app:ready', { startupMs });
    } catch (err) {
      console.error(err);
      document.body.innerHTML = `<div class="empty-state"><h2>Startup failed</h2><p>${Balsons.Utils ? Balsons.Utils.escapeHtml(err.message) : err.message}</p></div>`;
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})();
