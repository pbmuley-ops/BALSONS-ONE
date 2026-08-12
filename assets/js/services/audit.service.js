/**
 * BALSONS ONE — Audit Trail Service
 */
(function (global) {
  'use strict';

  const AuditService = {
    async log({ module, action, entityId = null, projectId = null, detail = '', meta = null }) {
      const user = Balsons.State.user;
      const entry = {
        id: Balsons.Utils.uid('aud'),
        timestamp: Balsons.Utils.now(),
        userId: user?.id || null,
        username: user?.username || 'system',
        role: user?.role || 'system',
        module: module || 'system',
        action: action || 'unknown',
        entityId,
        projectId,
        detail,
        meta,
        demoMode: !!Balsons.State.demoMode
      };
      await Balsons.Database.put('audit', entry);
      return entry;
    },

    async list({ module, projectId, userId, limit = 200 } = {}) {
      let rows = await Balsons.Repository.list('audit', { sortKey: 'timestamp', sortDir: 'desc' });
      if (module) rows = rows.filter((r) => r.module === module);
      if (projectId) rows = rows.filter((r) => r.projectId === projectId);
      if (userId) rows = rows.filter((r) => r.userId === userId);
      return rows.slice(0, limit);
    }
  };

  global.Balsons.Services = global.Balsons.Services || {};
  global.Balsons.Services.Audit = AuditService;
})(window);
