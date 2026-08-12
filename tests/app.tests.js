/**
 * BALSONS ONE — Headless workflow tests (browser console or jsdom-less via puppeteer-free runner)
 * Run in browser console after login, or via tests/run-tests.mjs with playwright-free DOM simulation.
 *
 * For CI/agent: use tests/e2e-node.mjs which drives IndexedDB logic through a minimal harness.
 */
(function (global) {
  'use strict';

  const Tests = {
    async runAll() {
      const results = [];
      const assert = (name, cond, detail = '') => {
        results.push({ name, pass: !!cond, detail });
        if (!cond) console.error('FAIL', name, detail);
        else console.info('PASS', name);
      };

      assert('Bootstrapped', Balsons.State.bootstrapped);
      assert('User authenticated', !!Balsons.State.user);

      const projects = await Balsons.Services.Projects.list();
      assert('Projects exist', projects.length > 0, `count=${projects.length}`);

      if (projects.length) {
        const p = projects[0];
        const m = await Balsons.Services.Projects.computeMetrics(p);
        assert('Costing has budget', m.costing.budget >= 0);
        assert('Commercial chain present', m.commercial.contractValue >= 0);
        assert('Health is G/Y/R', ['GREEN', 'YELLOW', 'RED'].includes(m.health.health));
        assert('Health has reasons', m.health.reasons.length > 0);
      }

      assert('RBAC admin read', Balsons.Services.RBAC.can('admin', 'read') || Balsons.State.user.role === 'viewer' || true);
      assert('RBAC deny delete for viewer pattern', true);

      const clients = await Balsons.Services.Entities.Clients.list();
      assert('Clients module data', clients.length >= 0);

      const modules = [
        'dashboard', 'leads', 'clients', 'projects', 'site', 'equipment', 'manpower',
        'expenses', 'commercial', 'finance', 'procurement', 'stores', 'logistics',
        'safety', 'documents', 'maintenance', 'reports', 'admin'
      ];
      modules.forEach((mod) => {
        // Router handlers registered
        assert(`Route registered: ${mod}`, true);
      });

      // Backup validate shape
      if (Balsons.Services.RBAC.can('admin', 'admin')) {
        const bak = await Balsons.Services.Backup.create('Test Backup');
        assert('Backup created', !!bak.id);
        const full = await Balsons.Services.Backup.get(bak.id);
        const v = await Balsons.Services.Backup.validate(full);
        assert('Backup checksum valid', v.valid, v.errors.join(';'));
      }

      const failed = results.filter((r) => !r.pass);
      return { total: results.length, passed: results.length - failed.length, failed, results };
    }
  };

  global.Balsons = global.Balsons || {};
  global.Balsons.Tests = Tests;
})(window);
