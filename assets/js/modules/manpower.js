/**
 * BALSONS ONE — Manpower / HR / Attendance / Payroll
 */
(function (global) {
  'use strict';

  async function render(view) {
    const tab = view.dataset.tab || 'employees';
    const tabs = Balsons.UI.tabs([
      { id: 'employees', label: 'Employees' },
      { id: 'attendance', label: 'Attendance' },
      { id: 'payroll', label: 'Payroll' }
    ], tab);
    const projects = await Balsons.Services.Projects.list();
    const employees = await Balsons.Services.Entities.Employees.list();

    if (tab === 'attendance') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'manpower',
        title: 'Attendance',
        subtitle: 'Daily attendance by employee and Project ID',
        service: Balsons.Services.Entities.Attendance,
        tabsHtml: tabs,
        searchFields: ['projectId', 'status', 'employeeId'],
        columns: [
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'employeeId', label: 'Employee', render: (r) => {
            const e = employees.find((x) => x.id === r.employeeId);
            return Balsons.Utils.escapeHtml(e ? `${e.empCode} — ${e.name}` : r.employeeId);
          }},
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) },
          { key: 'hours', label: 'Hours' }
        ],
        fields: async () => [
          { name: 'employeeId', label: 'Employee', type: 'select', required: true, options: employees.map((e) => ({ value: e.id, label: `${e.empCode} — ${e.name}` })) },
          Balsons.UI.projectSelect(projects),
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'status', label: 'Status', type: 'select', options: ['Present', 'Absent', 'Half Day', 'Leave', 'Holiday'], required: true },
          { name: 'hours', label: 'Hours', type: 'number', min: 0, max: 24, step: '0.5' }
        ],
        newDefaults: { date: Balsons.Utils.today(), status: 'Present', hours: 8 }
      });
    } else if (tab === 'payroll') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'manpower',
        title: 'Payroll',
        subtitle: 'Payroll postings feed actual cost by Project ID',
        service: Balsons.Services.Entities.Payroll,
        tabsHtml: tabs,
        searchFields: ['period', 'projectId', 'status'],
        columns: [
          { key: 'period', label: 'Period' },
          { key: 'employeeId', label: 'Employee', render: (r) => {
            const e = employees.find((x) => x.id === r.employeeId);
            return Balsons.Utils.escapeHtml(e ? e.name : r.employeeId);
          }},
          { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' },
          { key: 'gross', label: 'Gross', render: (r) => Balsons.UI.money(r.gross) },
          { key: 'net', label: 'Net', render: (r) => Balsons.UI.money(r.net) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          { name: 'employeeId', label: 'Employee', type: 'select', required: true, options: employees.map((e) => ({ value: e.id, label: `${e.empCode} — ${e.name}` })) },
          { name: 'projectId', label: 'Project ID', type: 'select', options: [{ value: '', label: '— None —' }, ...projects.map((p) => ({ value: p.projectId, label: p.projectId }))] },
          { name: 'period', label: 'Period (YYYY-MM)', required: true },
          { name: 'days', label: 'Days', type: 'number', min: 0 },
          { name: 'gross', label: 'Gross', type: 'number', min: 0, step: '0.01' },
          { name: 'deductions', label: 'Deductions', type: 'number', min: 0, step: '0.01' },
          { name: 'net', label: 'Net', type: 'number', min: 0, step: '0.01' },
          { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Approved', 'Paid'] }
        ],
        newDefaults: { status: 'Draft', days: 0, gross: 0, deductions: 0, net: 0 },
        onAfterSave: async () => Balsons.Services.Projects.refreshAllHealth()
      });
    } else {
      await Balsons.UI.renderCrudModule(view, {
        module: 'manpower',
        title: 'Manpower & HR',
        subtitle: 'Employee master with project assignment',
        service: Balsons.Services.Entities.Employees,
        tabsHtml: tabs,
        searchFields: ['name', 'empCode', 'department', 'designation', 'projectId'],
        columns: [
          { key: 'empCode', label: 'Code', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.empCode)}</span>` },
          { key: 'name', label: 'Name' },
          { key: 'department', label: 'Department' },
          { key: 'designation', label: 'Designation' },
          { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status || 'Active', Balsons.Utils.statusClass(r.status || 'Active')) }
        ],
        fields: async () => [
          { name: 'empCode', label: 'Employee Code', required: true },
          { name: 'name', label: 'Full Name', required: true },
          { name: 'department', label: 'Department', type: 'select', options: ['Operations', 'Transport', 'Safety', 'HR', 'Stores', 'Finance', 'Commercial', 'Admin'], required: true },
          { name: 'designation', label: 'Designation', required: true },
          { name: 'projectId', label: 'Project ID', type: 'select', options: [{ value: '', label: '— Unassigned —' }, ...projects.map((p) => ({ value: p.projectId, label: `${p.projectId} — ${p.name}` }))] },
          { name: 'dailyRate', label: 'Daily Rate', type: 'number', min: 0, step: '0.01' },
          { name: 'phone', label: 'Phone' },
          { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] }
        ],
        newDefaults: { status: 'Active', dailyRate: 0 }
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await render(view);
      });
    });
  }

  Balsons.Router.register('manpower', render);
})(window);
