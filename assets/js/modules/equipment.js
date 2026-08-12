/**
 * BALSONS ONE — Equipment & Fleet + Maintenance
 */
(function (global) {
  'use strict';

  async function renderEquipment(view) {
    const tab = view.dataset.tab || 'assets';
    const tabs = Balsons.UI.tabs([
      { id: 'assets', label: 'Fleet Assets' },
      { id: 'allocations', label: 'Allocations' }
    ], tab);
    const projects = await Balsons.Services.Projects.list();
    const equipment = await Balsons.Services.Entities.Equipment.list();

    if (tab === 'allocations') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'equipment',
        title: 'Equipment Allocations',
        subtitle: 'Committed equipment cost by Project ID',
        service: Balsons.Services.Entities.EquipmentAllocations,
        tabsHtml: tabs,
        searchFields: ['projectId', 'status'],
        columns: [
          { key: 'equipmentId', label: 'Asset', render: (r) => {
            const e = equipment.find((x) => x.id === r.equipmentId);
            return Balsons.Utils.escapeHtml(e ? `${e.code} — ${e.name}` : r.equipmentId);
          }},
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'fromDate', label: 'From', render: (r) => Balsons.Utils.formatDate(r.fromDate) },
          { key: 'toDate', label: 'To', render: (r) => Balsons.Utils.formatDate(r.toDate) },
          { key: 'committedCost', label: 'Committed', render: (r) => Balsons.UI.money(r.committedCost) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          { name: 'equipmentId', label: 'Equipment', type: 'select', required: true, options: equipment.map((e) => ({ value: e.id, label: `${e.code} — ${e.name}` })) },
          Balsons.UI.projectSelect(projects),
          { name: 'fromDate', label: 'From', type: 'date' },
          { name: 'toDate', label: 'To', type: 'date' },
          { name: 'committedCost', label: 'Committed Cost', type: 'number', min: 0, step: '0.01' },
          { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Completed', 'Cancelled'] }
        ],
        newDefaults: { status: 'Active', committedCost: 0 },
        onAfterSave: async () => Balsons.Services.Projects.refreshAllHealth()
      });
    } else {
      await Balsons.UI.renderCrudModule(view, {
        module: 'equipment',
        title: 'Equipment & Fleet',
        subtitle: 'Cranes, trailers, gantries and support fleet',
        service: Balsons.Services.Entities.Equipment,
        tabsHtml: tabs,
        searchFields: ['code', 'name', 'category', 'status', 'projectId'],
        columns: [
          { key: 'code', label: 'Code', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.code)}</span>` },
          { key: 'name', label: 'Name' },
          { key: 'category', label: 'Category' },
          { key: 'capacity', label: 'Capacity' },
          { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: [
          { name: 'code', label: 'Asset Code', required: true },
          { name: 'name', label: 'Name', required: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Crane', 'Gantry', 'Trailer', 'Material Handling', 'Support', 'Other'], required: true },
          { name: 'capacity', label: 'Capacity' },
          { name: 'status', label: 'Status', type: 'select', options: ['Available', 'Allocated', 'Maintenance', 'Retired'] },
          { name: 'projectId', label: 'Assigned Project ID' }
        ],
        newDefaults: { status: 'Available' }
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await renderEquipment(view);
      });
    });
  }

  async function renderMaintenance(view) {
    const projects = await Balsons.Services.Projects.list();
    const equipment = await Balsons.Services.Entities.Equipment.list();
    await Balsons.UI.renderCrudModule(view, {
      module: 'maintenance',
      title: 'Maintenance',
      subtitle: 'Fleet maintenance jobs and inspections schedule',
      service: Balsons.Services.Entities.MaintenanceJobs,
      searchFields: ['title', 'status', 'projectId'],
      columns: [
        { key: 'title', label: 'Job' },
        { key: 'equipmentId', label: 'Asset', render: (r) => {
          const e = equipment.find((x) => x.id === r.equipmentId);
          return Balsons.Utils.escapeHtml(e ? e.code : r.equipmentId || '—');
        }},
        { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' },
        { key: 'dueDate', label: 'Due', render: (r) => Balsons.Utils.formatDate(r.dueDate) },
        { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
      ],
      fields: async () => [
        { name: 'title', label: 'Job Title', required: true },
        { name: 'equipmentId', label: 'Equipment', type: 'select', options: equipment.map((e) => ({ value: e.id, label: `${e.code} — ${e.name}` })) },
        { name: 'projectId', label: 'Project ID', type: 'select', options: [{ value: '', label: '— None —' }, ...projects.map((p) => ({ value: p.projectId, label: `${p.projectId} — ${p.name}` }))] },
        { name: 'dueDate', label: 'Due Date', type: 'date' },
        { name: 'status', label: 'Status', type: 'select', options: ['Open', 'In Progress', 'Completed', 'Cancelled'] },
        { name: 'notes', label: 'Notes', type: 'textarea' }
      ],
      newDefaults: { status: 'Open', dueDate: Balsons.Utils.today() }
    });
  }

  Balsons.Router.register('equipment', renderEquipment);
  Balsons.Router.register('maintenance', renderMaintenance);
})(window);
