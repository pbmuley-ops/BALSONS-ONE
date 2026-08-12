/**
 * BALSONS ONE — Notification & Search Services
 */
(function (global) {
  'use strict';

  const NotificationService = {
    async push({ title, body, module = 'dashboard', userId = null, level = 'info' }) {
      const row = await Balsons.Repository.create('notifications', {
        title,
        body,
        module,
        userId: userId || Balsons.State.user?.id || null,
        level,
        read: false,
        createdAt: Balsons.Utils.now()
      }, { idPrefix: 'ntf' });
      Balsons.EventBus.emit('notify', row);
      return row;
    },

    async listUnread() {
      const all = await Balsons.Repository.list('notifications', { sortKey: 'createdAt', sortDir: 'desc' });
      const uid = Balsons.State.user?.id;
      return all.filter((n) => !n.read && (!n.userId || n.userId === uid)).slice(0, 50);
    },

    async listAll(limit = 100) {
      const all = await Balsons.Repository.list('notifications', { sortKey: 'createdAt', sortDir: 'desc' });
      return all.slice(0, limit);
    },

    async markRead(id) {
      return Balsons.Repository.update('notifications', id, { read: true });
    },

    async markAllRead() {
      const unread = await this.listUnread();
      for (const n of unread) await this.markRead(n.id);
    }
  };

  const SearchService = {
    async global(query) {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return [];
      const results = [];

      const pushMatches = (module, rows, fields, titleFn) => {
        rows.forEach((row) => {
          const hay = fields.map((f) => String(row[f] ?? '').toLowerCase()).join(' ');
          if (hay.includes(q)) {
            results.push({
              module,
              id: row.id,
              projectId: row.projectId || null,
              title: titleFn(row),
              subtitle: row.projectId ? `Project ${row.projectId}` : (row.status || '')
            });
          }
        });
      };

      const [projects, clients, leads, employees, equipment, invoices, pos, docs] = await Promise.all([
        Balsons.Repository.list('projects'),
        Balsons.Repository.list('clients'),
        Balsons.Repository.list('leads'),
        Balsons.Repository.list('employees'),
        Balsons.Repository.list('equipment'),
        Balsons.Repository.list('invoices'),
        Balsons.Repository.list('purchaseOrders'),
        Balsons.Repository.list('documents')
      ]);

      pushMatches('projects', projects, ['name', 'projectId', 'location', 'status'], (r) => `${r.projectId} — ${r.name}`);
      pushMatches('clients', clients, ['name', 'gstin', 'city', 'type'], (r) => r.name);
      pushMatches('leads', leads, ['title', 'clientName', 'status'], (r) => r.title);
      pushMatches('manpower', employees, ['name', 'empCode', 'department'], (r) => `${r.empCode} — ${r.name}`);
      pushMatches('equipment', equipment, ['name', 'code', 'category'], (r) => `${r.code} — ${r.name}`);
      pushMatches('commercial', invoices, ['invoiceNo', 'projectId', 'status'], (r) => r.invoiceNo);
      pushMatches('procurement', pos, ['poNo', 'projectId', 'status'], (r) => r.poNo);
      pushMatches('documents', docs, ['name', 'category', 'projectId'], (r) => r.name);

      return results.slice(0, 40);
    }
  };

  global.Balsons.Services = global.Balsons.Services || {};
  global.Balsons.Services.Notifications = NotificationService;
  global.Balsons.Services.Search = SearchService;
})(window);
