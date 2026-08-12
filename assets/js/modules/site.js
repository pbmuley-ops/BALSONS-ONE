/**
 * BALSONS ONE — Site Operations / Daily Reports / Progress
 */
(function (global) {
  'use strict';

  async function render(view) {
    const tab = view.dataset.tab || 'reports';
    const tabs = Balsons.UI.tabs([
      { id: 'reports', label: 'Daily Reports' },
      { id: 'progress', label: 'Progress' }
    ], tab);
    const projects = await Balsons.Services.Projects.list();

    if (tab === 'progress') {
      const boq = await Balsons.Services.Entities.BOQ.list();
      await Balsons.UI.renderCrudModule(view, {
        module: 'site',
        title: 'Progress Entries',
        subtitle: 'Earned value against BOQ by Project ID',
        service: Balsons.Services.Entities.Progress,
        tabsHtml: tabs,
        searchFields: ['projectId', 'remarks'],
        columns: [
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'boqId', label: 'BOQ', render: (r) => {
            const b = boq.find((x) => x.id === r.boqId);
            return Balsons.Utils.escapeHtml(b ? `${b.itemCode} — ${b.description}` : r.boqId || '—');
          }},
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'qtyDone', label: 'Qty Done' },
          { key: 'earnedValue', label: 'Earned Value', render: (r) => Balsons.UI.money(r.earnedValue) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'boqId', label: 'BOQ Item', type: 'select', options: boq.map((b) => ({ value: b.id, label: `${b.projectId} · ${b.itemCode}` })) },
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'qtyDone', label: 'Qty Done', type: 'number', min: 0, step: '0.01' },
          { name: 'earnedValue', label: 'Earned Value', type: 'number', min: 0, step: '0.01' },
          { name: 'remarks', label: 'Remarks', type: 'textarea' }
        ],
        newDefaults: { date: Balsons.Utils.today(), qtyDone: 0, earnedValue: 0 },
        onAfterSave: async () => Balsons.Services.Projects.refreshAllHealth()
      });
    } else {
      await Balsons.UI.renderCrudModule(view, {
        module: 'site',
        title: 'Site Operations',
        subtitle: 'Daily site reports linked to Project ID',
        service: Balsons.Services.Entities.SiteReports,
        tabsHtml: tabs,
        searchFields: ['projectId', 'workDone', 'issues', 'status'],
        columns: [
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'manpowerCount', label: 'Manpower' },
          { key: 'equipmentCount', label: 'Equipment' },
          { key: 'progressPct', label: 'Progress %' },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'weather', label: 'Weather', type: 'select', options: ['Clear', 'Cloudy', 'Rain', 'Windy', 'Fog'] },
          { name: 'manpowerCount', label: 'Manpower Count', type: 'number', min: 0 },
          { name: 'equipmentCount', label: 'Equipment Count', type: 'number', min: 0 },
          { name: 'progressPct', label: 'Progress %', type: 'number', min: 0, max: 100 },
          { name: 'workDone', label: 'Work Done', type: 'textarea', required: true },
          { name: 'issues', label: 'Issues', type: 'textarea' },
          { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Submitted', 'Approved'] }
        ],
        newDefaults: {
          date: Balsons.Utils.today(),
          status: 'Submitted',
          weather: 'Clear',
          manpowerCount: 0,
          equipmentCount: 0,
          progressPct: 0,
          createdBy: Balsons.State.user?.username
        },
        onAfterSave: async () => {
          // Sync project progress from latest report if provided
        }
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await render(view);
      });
    });
  }

  Balsons.Router.register('site', render);
})(window);
