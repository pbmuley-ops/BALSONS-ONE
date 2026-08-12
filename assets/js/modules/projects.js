/**
 * BALSONS ONE — Projects / Contracts / BOQ
 */
(function (global) {
  'use strict';

  async function render(view) {
    Balsons.Services.RBAC.assert('projects', 'read');
    const tab = view.dataset.tab || 'projects';
    const tabs = Balsons.UI.tabs([
      { id: 'projects', label: 'Projects' },
      { id: 'contracts', label: 'Contracts' },
      { id: 'boq', label: 'BOQ' }
    ], tab);

    const clients = await Balsons.Services.Entities.Clients.list();
    const projects = await Balsons.Services.Projects.list();

    if (tab === 'contracts') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'projects',
        title: 'Contracts',
        subtitle: 'Contract values drive commercial chain and profitability',
        service: Balsons.Services.Entities.Contracts,
        tabsHtml: tabs,
        searchFields: ['contractNo', 'projectId', 'status'],
        columns: [
          { key: 'contractNo', label: 'Contract No', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.contractNo)}</span>` },
          { key: 'projectId', label: 'Project ID', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'value', label: 'Value', render: (r) => Balsons.UI.money(r.value) },
          { key: 'startDate', label: 'Start', render: (r) => Balsons.Utils.formatDate(r.startDate) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'clientId', label: 'Client', type: 'select', required: true, options: clients.map((c) => ({ value: c.id, label: c.name })) },
          { name: 'contractNo', label: 'Contract No', required: true },
          { name: 'value', label: 'Contract Value', type: 'number', min: 0, step: '0.01', required: true },
          { name: 'startDate', label: 'Start Date', type: 'date', required: true },
          { name: 'endDate', label: 'End Date', type: 'date' },
          { name: 'retentionPct', label: 'Retention %', type: 'number', min: 0, max: 20 },
          { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Active', 'Completed', 'Cancelled'] }
        ],
        newDefaults: {
          status: 'Draft',
          retentionPct: 5,
          contractNo: Balsons.Business.Commercial.nextContractNumber(await Balsons.Services.Entities.Contracts.list())
        },
        onAfterSave: async () => Balsons.Services.Projects.refreshAllHealth()
      });
    } else if (tab === 'boq') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'projects',
        title: 'Bill of Quantities',
        subtitle: 'BOQ items linked to Project ID and contracts',
        service: Balsons.Services.Entities.BOQ,
        tabsHtml: tabs,
        searchFields: ['itemCode', 'description', 'projectId'],
        columns: [
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'itemCode', label: 'Code' },
          { key: 'description', label: 'Description' },
          { key: 'qty', label: 'Qty' },
          { key: 'rate', label: 'Rate', render: (r) => Balsons.UI.money(r.rate) },
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount ?? (r.qty * r.rate)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'itemCode', label: 'Item Code', required: true },
          { name: 'description', label: 'Description', required: true },
          { name: 'qty', label: 'Qty', type: 'number', min: 0, step: '0.01' },
          { name: 'unit', label: 'Unit' },
          { name: 'rate', label: 'Rate', type: 'number', min: 0, step: '0.01' }
        ],
        newDefaults: { qty: 1, rate: 0, unit: 'LS' },
        transform: (data) => ({
          ...data,
          qty: Number(data.qty) || 0,
          rate: Number(data.rate) || 0,
          amount: (Number(data.qty) || 0) * (Number(data.rate) || 0)
        })
      });
    } else {
      const perms = Balsons.UI.canButtons('projects');
      // Enrich health
      for (const p of projects) {
        if (!p.healthReasons) {
          const m = await Balsons.Services.Projects.computeMetrics(p);
          p.health = m.health.health;
          p.healthReasons = m.health.reasons;
          p._costing = m.costing;
        }
      }

      view.innerHTML = `
        ${Balsons.UI.pageHeader({
          title: 'Projects & Contracts',
          subtitle: 'One Project ID connects execution, cost, billing and documents',
          actions: `
            ${perms.export ? Balsons.UI.btn('Export', { id: 'btn-export', cls: 'btn btn-ghost' }) : ''}
            ${perms.create ? Balsons.UI.btn('+ New Project', { id: 'btn-add', cls: 'btn btn-primary' }) : ''}
          `
        })}
        ${tabs}
        ${Balsons.UI.toolbar({ placeholder: 'Search projects…' })}
        <div id="proj-table"></div>
      `;

      const columns = [
        { key: 'projectId', label: 'Project ID', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
        { key: 'name', label: 'Name' },
        { key: 'clientName', label: 'Client' },
        { key: 'budget', label: 'Budget', render: (r) => Balsons.UI.money(r.budget) },
        { key: 'progressPct', label: 'Progress', render: (r) => `${r.progressPct || 0}%` },
        { key: 'health', label: 'Health', render: (r) => Balsons.Utils.healthBadge(r.health) },
        { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
      ];

      const paint = (rows) => {
        document.getElementById('proj-table').innerHTML = Balsons.UI.table({
          columns,
          rows,
          rowActions: (row) => `
            <button class="btn btn-ghost btn-xs" data-view="${row.id}">Details</button>
            ${Balsons.UI.actionBtns(row, { canEdit: perms.update, canDelete: perms.delete })}
          `
        });
        view.querySelectorAll('[data-view]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const p = projects.find((x) => x.id === btn.dataset.view);
            const m = await Balsons.Services.Projects.computeMetrics(p);
            Balsons.UI.openModal(Balsons.UI.modal({
              title: `${p.projectId} — ${p.name}`,
              body: `
                <div class="kpi-grid">
                  <div class="kpi-card"><div class="kpi-label">Budget</div><div class="kpi-value" style="font-size:22px">${Balsons.UI.money(m.costing.budget)}</div></div>
                  <div class="kpi-card"><div class="kpi-label">Committed</div><div class="kpi-value" style="font-size:22px">${Balsons.UI.money(m.costing.committed)}</div></div>
                  <div class="kpi-card"><div class="kpi-label">Actual</div><div class="kpi-value" style="font-size:22px">${Balsons.UI.money(m.costing.actual)}</div></div>
                  <div class="kpi-card"><div class="kpi-label">Forecast</div><div class="kpi-value" style="font-size:22px">${Balsons.UI.money(m.costing.forecast)}</div></div>
                  <div class="kpi-card"><div class="kpi-label">Variance</div><div class="kpi-value" style="font-size:22px">${Balsons.UI.money(m.costing.variance)}</div></div>
                  <div class="kpi-card"><div class="kpi-label">Profit / Margin</div><div class="kpi-value" style="font-size:22px">${Balsons.UI.money(m.costing.profit)} · ${m.costing.margin}%</div></div>
                </div>
                <p><strong>Health:</strong> ${Balsons.Utils.healthBadge(m.health.health)}</p>
                <ul class="health-reasons">${m.health.reasons.map((r) => `<li>${Balsons.Utils.escapeHtml(r)}</li>`).join('')}</ul>
                <p class="muted" style="margin-top:12px">Commercial: Contract ${Balsons.UI.money(m.commercial.contractValue)} → Execution ${Balsons.UI.money(m.commercial.executedValue)} → Billing ${Balsons.UI.money(m.commercial.billed)} → Collection ${Balsons.UI.money(m.commercial.collected)} → Outstanding ${Balsons.UI.money(m.commercial.outstanding)}</p>
              `,
              footer: `<button class="btn btn-primary" data-close-modal>Close</button>`
            }));
          });
        });
        view.querySelectorAll('[data-edit]').forEach((btn) => {
          btn.addEventListener('click', () => openForm(projects.find((p) => p.id === btn.dataset.edit)));
        });
        view.querySelectorAll('[data-del]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            if (!Balsons.UI.confirm('Delete project?')) return;
            await Balsons.Repository.remove('projects', btn.dataset.del);
            Balsons.UI.toast('Deleted', 'ok');
            await render(view);
          });
        });
      };

      const openForm = (existing = null) => {
        const fields = [
          { name: 'name', label: 'Project Name', required: true, value: existing?.name || '' },
          { name: 'clientId', label: 'Client', type: 'select', required: true, value: existing?.clientId || '', options: clients.map((c) => ({ value: c.id, label: c.name })) },
          { name: 'location', label: 'Location', value: existing?.location || '' },
          { name: 'budget', label: 'Budget', type: 'number', min: 0, step: '0.01', value: existing?.budget ?? 0 },
          { name: 'contractValue', label: 'Contract Value', type: 'number', min: 0, step: '0.01', value: existing?.contractValue ?? 0 },
          { name: 'progressPct', label: 'Progress %', type: 'number', min: 0, max: 100, value: existing?.progressPct ?? 0 },
          { name: 'plannedProgressPct', label: 'Planned Progress %', type: 'number', min: 0, max: 100, value: existing?.plannedProgressPct ?? 0 },
          { name: 'startDate', label: 'Start Date', type: 'date', value: existing?.startDate || '' },
          { name: 'endDate', label: 'End Date', type: 'date', value: existing?.endDate || '' },
          { name: 'status', label: 'Status', type: 'select', value: existing?.status || 'Planning', options: ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'] }
        ];
        Balsons.UI.openModal(Balsons.UI.modal({
          title: existing ? 'Edit Project' : 'New Project',
          body: `<form id="entity-form" class="form-grid">${Balsons.UI.formFields(fields)}</form>`,
          footer: `<button class="btn btn-ghost" data-close-modal>Cancel</button><button class="btn btn-primary" id="btn-save">Save</button>`
        }));
        document.getElementById('btn-save').addEventListener('click', async () => {
          const data = Balsons.UI.readForm(document.getElementById('entity-form'));
          const client = clients.find((c) => c.id === data.clientId);
          data.clientName = client?.name || '';
          try {
            if (existing) await Balsons.Services.Projects.update(existing.id, data);
            else await Balsons.Services.Projects.create(data);
            Balsons.UI.closeModal();
            Balsons.UI.toast('Project saved', 'ok');
            await render(view);
          } catch (err) {
            Balsons.UI.toast(err.message, 'danger');
          }
        });
      };

      paint(projects);
      document.getElementById('mod-search')?.addEventListener('input', Balsons.Utils.debounce((e) => {
        paint(Balsons.Utils.filterRows(projects, e.target.value, ['projectId', 'name', 'clientName', 'status', 'location']));
      }, 180));
      document.getElementById('btn-add')?.addEventListener('click', () => openForm());
      document.getElementById('btn-export')?.addEventListener('click', () => {
        Balsons.Services.Excel.exportRows(projects, `Projects_${Balsons.Utils.today()}`);
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await render(view);
      });
    });
  }

  Balsons.Router.register('projects', render);
})(window);
