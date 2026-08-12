/**
 * BALSONS ONE — Safety / Documents / Reports / Admin
 */
(function (global) {
  'use strict';

  async function renderSafety(view) {
    const tab = view.dataset.tab || 'incidents';
    const tabs = Balsons.UI.tabs([
      { id: 'jsa', label: 'JSA' },
      { id: 'incidents', label: 'Incidents' },
      { id: 'inspections', label: 'Inspections' }
    ], tab);
    const projects = await Balsons.Services.Projects.list();

    if (tab === 'jsa') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'safety',
        title: 'Job Safety Analysis',
        subtitle: 'JSA records by Project ID',
        service: Balsons.Services.Entities.JSAs,
        tabsHtml: tabs,
        searchFields: ['title', 'projectId', 'status'],
        columns: [
          { key: 'title', label: 'JSA' },
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'title', label: 'Title', required: true },
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'hazards', label: 'Hazards', type: 'textarea' },
          { name: 'controls', label: 'Controls', type: 'textarea' },
          { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Approved', 'Superseded'] }
        ],
        newDefaults: { date: Balsons.Utils.today(), status: 'Draft' }
      });
    } else if (tab === 'inspections') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'safety',
        title: 'Inspections',
        subtitle: 'Equipment and site safety inspections',
        service: Balsons.Services.Entities.Inspections,
        tabsHtml: tabs,
        searchFields: ['type', 'projectId', 'status', 'findings'],
        columns: [
          { key: 'type', label: 'Type' },
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'status', label: 'Result', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status === 'Passed' ? 'approved' : r.status)) },
          { key: 'findings', label: 'Findings' }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'type', label: 'Type', type: 'select', options: ['Crane', 'Trailer', 'Site Housekeeping', 'Fire', 'Electrical', 'Other'] },
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'status', label: 'Result', type: 'select', options: ['Passed', 'Failed', 'Conditional'] },
          { name: 'findings', label: 'Findings', type: 'textarea' }
        ],
        newDefaults: { date: Balsons.Utils.today(), status: 'Passed', type: 'Site Housekeeping' }
      });
    } else {
      await Balsons.UI.renderCrudModule(view, {
        module: 'safety',
        title: 'Safety',
        subtitle: 'Incidents affect Project Health automatically',
        service: Balsons.Services.Entities.Incidents,
        tabsHtml: tabs,
        searchFields: ['title', 'projectId', 'severity', 'status'],
        columns: [
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'title', label: 'Incident' },
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'severity', label: 'Severity', render: (r) => Balsons.UI.badge(r.severity, r.severity === 'Critical' || r.severity === 'High' ? 'danger' : r.severity === 'Medium' ? 'warn' : 'muted') },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'title', label: 'Title', required: true },
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'severity', label: 'Severity', type: 'select', options: ['Low', 'Medium', 'High', 'Critical'], required: true },
          { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Investigating', 'Closed'] },
          { name: 'description', label: 'Description', type: 'textarea' }
        ],
        newDefaults: { date: Balsons.Utils.today(), severity: 'Low', status: 'Open' },
        onAfterSave: async () => Balsons.Services.Projects.refreshAllHealth()
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await renderSafety(view);
      });
    });
  }

  async function renderDocuments(view) {
    const projects = await Balsons.Services.Projects.list();
    await Balsons.UI.renderCrudModule(view, {
      module: 'documents',
      title: 'Document Management',
      subtitle: 'Controlled documents linked to Project ID',
      service: Balsons.Services.Entities.Documents,
      searchFields: ['name', 'category', 'projectId', 'notes'],
      columns: [
        { key: 'name', label: 'Document' },
        { key: 'category', label: 'Category' },
        { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' },
        { key: 'uploadedAt', label: 'Uploaded', render: (r) => Balsons.Utils.formatDateTime(r.uploadedAt || r.createdAt) },
        { key: 'notes', label: 'Notes' }
      ],
      fields: async () => [
        { name: 'name', label: 'Document Name', required: true },
        { name: 'category', label: 'Category', type: 'select', options: ['Contract', 'Engineering', 'Method Statement', 'Commercial', 'Safety', 'HR', 'Other'] },
        { name: 'projectId', label: 'Project ID', type: 'select', options: [{ value: '', label: '— None —' }, ...projects.map((p) => ({ value: p.projectId, label: `${p.projectId} — ${p.name}` }))] },
        { name: 'notes', label: 'Notes', type: 'textarea' }
      ],
      newDefaults: { category: 'Other', uploadedAt: Balsons.Utils.now() }
    });
  }

  async function renderReports(view) {
    Balsons.Services.RBAC.assert('reports', 'read');
    const projects = await Balsons.Services.Projects.list();
    const selected = view.dataset.projectId || projects[0]?.projectId || '';

    let body = '<p class="muted">Select a project to generate profitability and commercial reports.</p>';
    if (selected) {
      const project = projects.find((p) => p.projectId === selected);
      const m = await Balsons.Services.Projects.computeMetrics(project);
      body = `
        <div class="kpi-grid">
          <div class="kpi-card"><div class="kpi-label">Budget</div><div class="kpi-value" style="font-size:24px">${Balsons.UI.money(m.costing.budget)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Committed</div><div class="kpi-value" style="font-size:24px">${Balsons.UI.money(m.costing.committed)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Actual</div><div class="kpi-value" style="font-size:24px">${Balsons.UI.money(m.costing.actual)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Forecast</div><div class="kpi-value" style="font-size:24px">${Balsons.UI.money(m.costing.forecast)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Variance</div><div class="kpi-value" style="font-size:24px">${Balsons.UI.money(m.costing.variance)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Profit</div><div class="kpi-value" style="font-size:24px">${Balsons.UI.money(m.costing.profit)}</div></div>
          <div class="kpi-card"><div class="kpi-label">Margin</div><div class="kpi-value" style="font-size:24px">${m.costing.margin}%</div></div>
          <div class="kpi-card"><div class="kpi-label">Outstanding</div><div class="kpi-value" style="font-size:24px">${Balsons.UI.money(m.costing.outstanding)}</div></div>
        </div>
        <div class="grid-2" style="margin-top:14px">
          <div class="panel">
            <h3 class="panel-title">Commercial Chain</h3>
            <ul class="list-compact">
              <li><span>Contract</span><strong>${Balsons.UI.money(m.commercial.contractValue)}</strong></li>
              <li><span>Execution</span><strong>${Balsons.UI.money(m.commercial.executedValue)}</strong></li>
              <li><span>Billing</span><strong>${Balsons.UI.money(m.commercial.billed)}</strong></li>
              <li><span>Collection</span><strong>${Balsons.UI.money(m.commercial.collected)}</strong></li>
              <li><span>Outstanding</span><strong>${Balsons.UI.money(m.commercial.outstanding)}</strong></li>
            </ul>
          </div>
          <div class="panel">
            <h3 class="panel-title">Health ${Balsons.Utils.healthBadge(m.health.health)}</h3>
            <ul class="health-reasons">${m.health.reasons.map((r) => `<li>${Balsons.Utils.escapeHtml(r)}</li>`).join('')}</ul>
            <canvas id="chart-report" height="160" style="margin-top:12px"></canvas>
          </div>
        </div>
      `;
    }

    view.innerHTML = `
      ${Balsons.UI.pageHeader({
        title: 'Reports & Analytics',
        subtitle: 'Filter → Report → Excel Export / Print',
        actions: `
          ${Balsons.Services.RBAC.can('reports', 'export') ? Balsons.UI.btn('Export Excel', { id: 'btn-export-report', cls: 'btn btn-ghost' }) : ''}
          ${Balsons.UI.btn('Print', { id: 'btn-print', cls: 'btn btn-primary' })}
        `
      })}
      <div class="toolbar">
        <label class="field" style="margin:0;min-width:280px">
          <span>Project</span>
          <select id="report-project" class="input">
            ${projects.map((p) => `<option value="${Balsons.Utils.escapeHtml(p.projectId)}" ${p.projectId === selected ? 'selected' : ''}>${Balsons.Utils.escapeHtml(p.projectId + ' — ' + p.name)}</option>`).join('')}
          </select>
        </label>
      </div>
      <div id="report-body">${body}</div>
    `;

    if (selected) {
      const project = projects.find((p) => p.projectId === selected);
      const m = await Balsons.Services.Projects.computeMetrics(project);
      Balsons.UI.chart('chart-report', {
        type: 'bar',
        data: {
          labels: ['Budget', 'Committed', 'Actual', 'Forecast', 'Billed', 'Collected'],
          datasets: [{
            label: selected,
            data: [m.costing.budget, m.costing.committed, m.costing.actual, m.costing.forecast, m.costing.billed, m.costing.collected],
            backgroundColor: ['#3d4f66', '#8b3a12', '#c45c26', '#1f6f6a', '#b8860b', '#1f7a4d']
          }]
        },
        options: { plugins: { legend: { display: false } } }
      });
    }

    document.getElementById('report-project')?.addEventListener('change', async (e) => {
      view.dataset.projectId = e.target.value;
      await renderReports(view);
    });
    document.getElementById('btn-print')?.addEventListener('click', () => window.print());
    document.getElementById('btn-export-report')?.addEventListener('click', async () => {
      const project = projects.find((p) => p.projectId === (view.dataset.projectId || selected));
      if (!project) return;
      const m = await Balsons.Services.Projects.computeMetrics(project);
      Balsons.Services.Excel.exportRows([{
        projectId: project.projectId,
        name: project.name,
        ...m.costing,
        health: m.health.health,
        healthReasons: m.health.reasons.join(' | ')
      }], `Project_Report_${project.projectId}`);
      Balsons.UI.toast('Report exported', 'ok');
    });
  }

  async function renderAdmin(view) {
    Balsons.Services.RBAC.assert('admin', 'read');
    const isAdmin = Balsons.Services.RBAC.can('admin', 'admin');
    const tab = view.dataset.tab || 'users';
    const tabs = Balsons.UI.tabs([
      { id: 'users', label: 'Users & RBAC' },
      { id: 'audit', label: 'Audit Trail' },
      { id: 'backup', label: 'Backup / Restore' },
      { id: 'demo', label: 'Demo Mode' }
    ], tab);

    if (tab === 'audit') {
      const logs = await Balsons.Services.Audit.list({ limit: 300 });
      view.innerHTML = `
        ${Balsons.UI.pageHeader({ title: 'Administration', subtitle: 'Users, audit, backup and configuration protection', actions: Balsons.Services.RBAC.can('admin', 'export') ? Balsons.UI.btn('Export Audit', { id: 'btn-export-audit', cls: 'btn btn-ghost' }) : '' })}
        ${tabs}
        ${Balsons.UI.toolbar({ placeholder: 'Filter audit…' })}
        <div id="audit-table"></div>
      `;
      const columns = [
        { key: 'timestamp', label: 'When', render: (r) => Balsons.Utils.formatDateTime(r.timestamp) },
        { key: 'username', label: 'User' },
        { key: 'module', label: 'Module' },
        { key: 'action', label: 'Action' },
        { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' },
        { key: 'detail', label: 'Detail' }
      ];
      const paint = (rows) => {
        document.getElementById('audit-table').innerHTML = Balsons.UI.table({ columns, rows });
      };
      paint(logs);
      document.getElementById('mod-search')?.addEventListener('input', Balsons.Utils.debounce((e) => {
        paint(Balsons.Utils.filterRows(logs, e.target.value, ['username', 'module', 'action', 'detail', 'projectId']));
      }, 180));
      document.getElementById('btn-export-audit')?.addEventListener('click', () => {
        Balsons.Services.Excel.exportRows(logs, `Audit_${Balsons.Utils.today()}`);
      });
    } else if (tab === 'backup') {
      if (!isAdmin) {
        view.innerHTML = `${Balsons.UI.pageHeader({ title: 'Administration', subtitle: 'Backup requires Admin' })}${tabs}<div class="empty-state"><p>Admin role required for backup/restore.</p></div>`;
      } else {
        const history = await Balsons.Services.Backup.list();
        view.innerHTML = `
          ${Balsons.UI.pageHeader({
            title: 'Backup & Restore',
            subtitle: 'Full backup of Data + Configuration + Users + Audit + App State',
            actions: `
              ${Balsons.UI.btn('Create Backup', { id: 'btn-backup', cls: 'btn btn-primary' })}
              ${Balsons.UI.btn('Restore from File', { id: 'btn-restore-file', cls: 'btn btn-ghost' })}
            `
          })}
          ${tabs}
          <input type="file" id="restore-file" accept=".json" hidden />
          <div class="panel" style="margin-bottom:14px">
            <p class="muted">Backups are validated with SHA-256 checksums. A safety snapshot is created automatically before restore.</p>
          </div>
          ${Balsons.UI.table({
            columns: [
              { key: 'label', label: 'Label' },
              { key: 'createdAt', label: 'Created', render: (r) => Balsons.Utils.formatDateTime(r.createdAt) },
              { key: 'createdBy', label: 'By' },
              { key: 'checksum', label: 'Checksum', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml((r.checksum || '').slice(0, 12))}…</span>` }
            ],
            rows: history,
            rowActions: (row) => `
              <button class="btn btn-ghost btn-xs" data-dl="${row.id}">Download</button>
              <button class="btn btn-ghost btn-xs" data-restore="${row.id}">Restore</button>
            `,
            empty: 'No backups yet'
          })}
        `;
        document.getElementById('btn-backup')?.addEventListener('click', async () => {
          try {
            const meta = await Balsons.Services.Backup.create(`Manual Backup ${Balsons.Utils.formatDateTime(Balsons.Utils.now())}`);
            Balsons.UI.toast(`Backup created (${meta.id})`, 'ok');
            await renderAdmin(view);
          } catch (err) {
            Balsons.UI.toast(err.message, 'danger');
          }
        });
        document.getElementById('btn-restore-file')?.addEventListener('click', () => document.getElementById('restore-file').click());
        document.getElementById('restore-file')?.addEventListener('change', async (e) => {
          const file = e.target.files?.[0];
          if (!file) return;
          if (!Balsons.UI.confirm('Restore will overwrite current data. Continue?')) return;
          try {
            await Balsons.Services.Backup.restoreFromFile(file);
            Balsons.UI.toast('Restore complete — reloading', 'ok');
            setTimeout(() => location.reload(), 800);
          } catch (err) {
            Balsons.UI.toast(err.message, 'danger');
          }
        });
        view.querySelectorAll('[data-dl]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            await Balsons.Services.Backup.download(btn.dataset.dl);
          });
        });
        view.querySelectorAll('[data-restore]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            if (!Balsons.UI.confirm('Restore this backup? Current data will be overwritten.')) return;
            try {
              await Balsons.Services.Backup.restore(null, { fromHistoryId: btn.dataset.restore });
              Balsons.UI.toast('Restore complete — reloading', 'ok');
              setTimeout(() => location.reload(), 800);
            } catch (err) {
              Balsons.UI.toast(err.message, 'danger');
            }
          });
        });
      }
    } else if (tab === 'demo') {
      const seeded = await Balsons.Services.Demo.isSeeded();
      view.innerHTML = `
        ${Balsons.UI.pageHeader({ title: 'Demo Mode', subtitle: 'Clearly separated sample dataset for walkthroughs' })}
        ${tabs}
        <div class="panel">
          <p><strong>Status:</strong> ${seeded || Balsons.State.demoMode ? Balsons.UI.badge('DEMO DATA LOADED', 'warn') : Balsons.UI.badge('LIVE / EMPTY', 'ok')}</p>
          <p class="muted">Demo mode loads realistic projects, clients, employees, equipment, expenses, vendors, bills, payments, tenders and site reports. It is flagged with <code>isDemo</code> and a settings key.</p>
          <div class="quick-actions" style="margin-top:14px">
            ${isAdmin ? Balsons.UI.btn('Load Demo Data', { id: 'btn-load-demo', cls: 'btn btn-primary' }) : ''}
            ${isAdmin ? Balsons.UI.btn('Clear Demo Data', { id: 'btn-clear-demo', cls: 'btn btn-ghost' }) : ''}
          </div>
        </div>
      `;
      document.getElementById('btn-load-demo')?.addEventListener('click', async () => {
        try {
          const res = await Balsons.Services.Demo.load();
          Balsons.Shell.updateDemoBanner();
          Balsons.UI.toast(res.skipped ? 'Demo already loaded' : 'Demo data loaded', 'ok');
        } catch (err) {
          Balsons.UI.toast(err.message, 'danger');
        }
      });
      document.getElementById('btn-clear-demo')?.addEventListener('click', async () => {
        if (!Balsons.UI.confirm('Clear all demo/business data? Users are preserved.')) return;
        await Balsons.Services.Demo.clear();
        Balsons.Shell.updateDemoBanner();
        Balsons.UI.toast('Demo data cleared', 'ok');
      });
    } else {
      const users = await Balsons.Repository.list('users');
      const roles = Balsons.State.roles || [];
      view.innerHTML = `
        ${Balsons.UI.pageHeader({
          title: 'Users & RBAC',
          subtitle: 'Role-based access — configuration protected',
          actions: isAdmin ? Balsons.UI.btn('+ Add User', { id: 'btn-add-user', cls: 'btn btn-primary' }) : ''
        })}
        ${tabs}
        <div class="grid-2">
          <div>
            ${Balsons.UI.table({
              columns: [
                { key: 'username', label: 'Username', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.username)}</span>` },
                { key: 'name', label: 'Name' },
                { key: 'role', label: 'Role', render: (r) => Balsons.Utils.escapeHtml(Balsons.Services.RBAC.roleName(r.role)) },
                { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
              ],
              rows: users.map((u) => Balsons.Services.Auth.toPublic(u)),
              rowActions: isAdmin ? (row) => `<button class="btn btn-ghost btn-xs" data-edit-user="${row.id}">Edit</button>` : null
            })}
          </div>
          <div class="panel">
            <h3 class="panel-title">Roles</h3>
            <ul class="list-compact">
              ${roles.map((r) => `<li><span><strong>${Balsons.Utils.escapeHtml(r.name)}</strong><br><span class="muted">${Balsons.Utils.escapeHtml(r.description)}</span></span><span class="mono">L${r.level}</span></li>`).join('')}
            </ul>
            <p class="muted" style="margin-top:12px">Permissions are loaded from <code>permissions.config.json</code> and enforced in services — not in HTML.</p>
          </div>
        </div>
      `;

      const openUserForm = (existing = null) => {
        const fields = [
          { name: 'username', label: 'Username', required: true, value: existing?.username || '' },
          { name: 'name', label: 'Full Name', required: true, value: existing?.name || '' },
          { name: 'email', label: 'Email', type: 'email', value: existing?.email || '' },
          { name: 'role', label: 'Role', type: 'select', required: true, value: existing?.role || 'viewer', options: roles.map((r) => ({ value: r.id, label: r.name })) },
          { name: 'status', label: 'Status', type: 'select', value: existing?.status || 'Active', options: ['Active', 'Inactive'] },
          { name: 'password', label: existing ? 'New Password (optional)' : 'Password', type: 'password', required: !existing }
        ];
        Balsons.UI.openModal(Balsons.UI.modal({
          title: existing ? 'Edit User' : 'New User',
          body: `<form id="entity-form" class="form-grid">${Balsons.UI.formFields(fields)}</form>`,
          footer: `<button class="btn btn-ghost" data-close-modal>Cancel</button><button class="btn btn-primary" id="btn-save">Save</button>`
        }));
        document.getElementById('btn-save').addEventListener('click', async () => {
          const data = Balsons.UI.readForm(document.getElementById('entity-form'));
          const password = data.password;
          delete data.password;
          try {
            if (existing) await Balsons.Services.Auth.updateUser(existing.id, data, password || null);
            else await Balsons.Services.Auth.createUser(data, password);
            Balsons.UI.closeModal();
            Balsons.UI.toast('User saved', 'ok');
            await renderAdmin(view);
          } catch (err) {
            Balsons.UI.toast(err.message, 'danger');
          }
        });
      };

      document.getElementById('btn-add-user')?.addEventListener('click', () => openUserForm());
      view.querySelectorAll('[data-edit-user]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const u = users.find((x) => x.id === btn.dataset.editUser);
          openUserForm(Balsons.Services.Auth.toPublic(u));
        });
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await renderAdmin(view);
      });
    });
  }

  Balsons.Router.register('safety', renderSafety);
  Balsons.Router.register('documents', renderDocuments);
  Balsons.Router.register('reports', renderReports);
  Balsons.Router.register('admin', renderAdmin);
})(window);
