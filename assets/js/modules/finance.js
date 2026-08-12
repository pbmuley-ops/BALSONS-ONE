/**
 * BALSONS ONE — Expenses / Commercial / Finance
 */
(function (global) {
  'use strict';

  async function renderExpenses(view) {
    const projects = await Balsons.Services.Projects.list();
    const rows = await Balsons.Services.Entities.Expenses.list();
    const total = Balsons.Utils.sumBy(rows.filter((r) => r.status !== 'Rejected'), (r) => r.amount);

    await Balsons.UI.renderCrudModule(view, {
      module: 'expenses',
      title: 'Project Expenses',
      subtitle: 'Cost control — expenses roll into Actual cost by Project ID',
      service: Balsons.Services.Entities.Expenses,
      extraHeader: Balsons.UI.kpi([{ label: 'Recorded Expenses', value: Balsons.UI.money(total), hint: `${rows.length} entries` }]),
      searchFields: ['projectId', 'category', 'description', 'status'],
      columns: [
        { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
        { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
        { key: 'category', label: 'Category' },
        { key: 'description', label: 'Description' },
        { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
        { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
      ],
      fields: async () => [
        Balsons.UI.projectSelect(projects),
        { name: 'category', label: 'Category', type: 'select', options: ['Fuel', 'Consumables', 'Camp', 'Travel', 'Subcontract', 'Equipment Hire', 'Misc'], required: true },
        { name: 'description', label: 'Description', required: true },
        { name: 'amount', label: 'Amount', type: 'number', min: 0.01, step: '0.01', required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Approved', 'Rejected'] }
      ],
      newDefaults: { date: Balsons.Utils.today(), status: 'Pending', amount: 0 },
      onAfterSave: async () => Balsons.Services.Projects.refreshAllHealth()
    });
  }

  async function renderCommercial(view) {
    const tab = view.dataset.tab || 'invoices';
    const tabs = Balsons.UI.tabs([
      { id: 'rabills', label: 'RA Bills' },
      { id: 'invoices', label: 'Invoices' },
      { id: 'claims', label: 'Claims' },
      { id: 'variations', label: 'Variations' }
    ], tab);
    const projects = await Balsons.Services.Projects.list();
    const clients = await Balsons.Services.Entities.Clients.list();

    if (tab === 'rabills') {
      const existing = await Balsons.Services.Entities.RABills.list();
      await Balsons.UI.renderCrudModule(view, {
        module: 'commercial',
        title: 'RA Bills',
        subtitle: 'Running account bills by Project ID',
        service: Balsons.Services.Entities.RABills,
        tabsHtml: tabs,
        searchFields: ['billNo', 'projectId', 'period', 'status'],
        columns: [
          { key: 'billNo', label: 'Bill No', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.billNo)}</span>` },
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'period', label: 'Period' },
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'billNo', label: 'Bill No', required: true },
          { name: 'period', label: 'Period (YYYY-MM)', required: true },
          { name: 'amount', label: 'Amount', type: 'number', min: 0, step: '0.01' },
          { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Submitted', 'Approved', 'Rejected'] }
        ],
        newDefaults: { status: 'Draft', amount: 0, billNo: Balsons.Business.Commercial.nextBillNumber(existing) }
      });
    } else if (tab === 'claims') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'commercial',
        title: 'Claims',
        subtitle: 'Commercial claims linked to projects',
        service: Balsons.Services.Entities.Claims,
        tabsHtml: tabs,
        searchFields: ['projectId', 'type', 'status', 'description'],
        columns: [
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'type', label: 'Type' },
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) },
          { key: 'description', label: 'Description' }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'type', label: 'Type', type: 'select', options: ['Idle Charges', 'Extra Work', 'Delay', 'Damage', 'Other'] },
          { name: 'amount', label: 'Amount', type: 'number', min: 0, step: '0.01' },
          { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Under Review', 'Approved', 'Rejected', 'Settled'] },
          { name: 'description', label: 'Description', type: 'textarea' }
        ],
        newDefaults: { status: 'Draft', amount: 0, type: 'Extra Work' }
      });
    } else if (tab === 'variations') {
      const contracts = await Balsons.Services.Entities.Contracts.list();
      await Balsons.UI.renderCrudModule(view, {
        module: 'commercial',
        title: 'Variations',
        subtitle: 'Contract variations impacting value and margin',
        service: Balsons.Services.Entities.Variations,
        tabsHtml: tabs,
        searchFields: ['title', 'projectId', 'status'],
        columns: [
          { key: 'title', label: 'Variation' },
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'contractId', label: 'Contract', type: 'select', options: contracts.map((c) => ({ value: c.id, label: c.contractNo })) },
          { name: 'title', label: 'Title', required: true },
          { name: 'amount', label: 'Amount', type: 'number', step: '0.01' },
          { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Submitted', 'Approved', 'Rejected'] }
        ],
        newDefaults: { status: 'Draft', amount: 0 }
      });
    } else {
      const existing = await Balsons.Services.Entities.Invoices.list();
      await Balsons.UI.renderCrudModule(view, {
        module: 'commercial',
        title: 'Commercial & Billing',
        subtitle: 'Invoices drive Billing → Collection → Outstanding',
        service: Balsons.Services.Entities.Invoices,
        tabsHtml: tabs,
        searchFields: ['invoiceNo', 'projectId', 'status'],
        columns: [
          { key: 'invoiceNo', label: 'Invoice', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.invoiceNo)}</span>` },
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'dueDate', label: 'Due', render: (r) => Balsons.Utils.formatDate(r.dueDate) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'clientId', label: 'Client', type: 'select', required: true, options: clients.map((c) => ({ value: c.id, label: c.name })) },
          { name: 'invoiceNo', label: 'Invoice No', required: true },
          { name: 'amount', label: 'Amount', type: 'number', min: 0.01, step: '0.01', required: true },
          { name: 'date', label: 'Invoice Date', type: 'date' },
          { name: 'dueDate', label: 'Due Date', type: 'date' },
          { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Sent', 'Partially Paid', 'Paid', 'Overdue', 'Cancelled'] }
        ],
        newDefaults: {
          status: 'Draft',
          date: Balsons.Utils.today(),
          invoiceNo: Balsons.Business.Commercial.nextInvoiceNumber(existing)
        },
        onAfterSave: async () => Balsons.Services.Projects.refreshAllHealth()
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await renderCommercial(view);
      });
    });
  }

  async function renderFinance(view) {
    const tab = view.dataset.tab || 'payments';
    const tabs = Balsons.UI.tabs([
      { id: 'payments', label: 'Payments' },
      { id: 'advances', label: 'Advances' },
      { id: 'cash', label: 'Cash Book' }
    ], tab);
    const projects = await Balsons.Services.Projects.list();
    const invoices = await Balsons.Services.Entities.Invoices.list();
    const employees = await Balsons.Services.Entities.Employees.list();

    if (tab === 'advances') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'finance',
        title: 'Advances',
        subtitle: 'Employee and mobilization advances',
        service: Balsons.Services.Entities.Advances,
        tabsHtml: tabs,
        searchFields: ['projectId', 'status', 'remarks'],
        columns: [
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' },
          { key: 'employeeId', label: 'Employee', render: (r) => {
            const e = employees.find((x) => x.id === r.employeeId);
            return Balsons.Utils.escapeHtml(e?.name || '—');
          }},
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          { name: 'projectId', label: 'Project ID', type: 'select', options: [{ value: '', label: '— None —' }, ...projects.map((p) => ({ value: p.projectId, label: p.projectId }))] },
          { name: 'employeeId', label: 'Employee', type: 'select', options: employees.map((e) => ({ value: e.id, label: e.name })) },
          { name: 'amount', label: 'Amount', type: 'number', min: 0.01, step: '0.01', required: true },
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Recovered', 'Written Off'] },
          { name: 'remarks', label: 'Remarks', type: 'textarea' }
        ],
        newDefaults: { date: Balsons.Utils.today(), status: 'Open' }
      });
    } else if (tab === 'cash') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'finance',
        title: 'Cash Book',
        subtitle: 'Site cash / imprest movements',
        service: Balsons.Services.Entities.CashBooks,
        tabsHtml: tabs,
        searchFields: ['projectId', 'description', 'type'],
        columns: [
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' },
          { key: 'type', label: 'Type', render: (r) => Balsons.UI.badge(r.type, r.type === 'In' ? 'ok' : 'warn') },
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
          { key: 'description', label: 'Description' }
        ],
        fields: async () => [
          { name: 'projectId', label: 'Project ID', type: 'select', options: projects.map((p) => ({ value: p.projectId, label: p.projectId })) },
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'type', label: 'Type', type: 'select', options: ['In', 'Out'], required: true },
          { name: 'amount', label: 'Amount', type: 'number', min: 0.01, step: '0.01', required: true },
          { name: 'description', label: 'Description', required: true }
        ],
        newDefaults: { date: Balsons.Utils.today(), type: 'Out' }
      });
    } else {
      const payments = await Balsons.Services.Entities.Payments.list();
      const receipts = Balsons.Utils.sumBy(payments.filter((p) => p.type === 'Receipt'), (p) => p.amount);
      const outs = Balsons.Utils.sumBy(payments.filter((p) => p.type === 'Payment'), (p) => p.amount);
      await Balsons.UI.renderCrudModule(view, {
        module: 'finance',
        title: 'Finance',
        subtitle: 'Cash, receivables and payments — collection updates Outstanding',
        service: Balsons.Services.Entities.Payments,
        tabsHtml: tabs,
        extraHeader: Balsons.UI.kpi([
          { label: 'Receipts', value: Balsons.UI.money(receipts), accent: 'var(--ok)' },
          { label: 'Payments Out', value: Balsons.UI.money(outs) },
          { label: 'Net', value: Balsons.UI.money(receipts - outs) }
        ]),
        searchFields: ['projectId', 'type', 'mode', 'status', 'remarks'],
        columns: [
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'type', label: 'Type', render: (r) => Balsons.UI.badge(r.type, r.type === 'Receipt' ? 'ok' : 'muted') },
          { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' },
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
          { key: 'mode', label: 'Mode' },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          { name: 'type', label: 'Type', type: 'select', options: ['Receipt', 'Payment', 'Advance'], required: true },
          { name: 'projectId', label: 'Project ID', type: 'select', options: [{ value: '', label: '— None —' }, ...projects.map((p) => ({ value: p.projectId, label: p.projectId }))] },
          { name: 'invoiceId', label: 'Invoice', type: 'select', options: [{ value: '', label: '— None —' }, ...invoices.map((i) => ({ value: i.id, label: i.invoiceNo }))] },
          { name: 'amount', label: 'Amount', type: 'number', min: 0.01, step: '0.01', required: true },
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'mode', label: 'Mode', type: 'select', options: ['NEFT', 'RTGS', 'Cheque', 'Cash', 'UPI'] },
          { name: 'status', label: 'Status', type: 'select', options: ['Pending', 'Cleared', 'Cancelled'] },
          { name: 'remarks', label: 'Remarks', type: 'textarea' }
        ],
        newDefaults: { date: Balsons.Utils.today(), type: 'Receipt', status: 'Cleared', mode: 'NEFT' },
        onAfterSave: async () => Balsons.Services.Projects.refreshAllHealth()
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await renderFinance(view);
      });
    });
  }

  Balsons.Router.register('expenses', renderExpenses);
  Balsons.Router.register('commercial', renderCommercial);
  Balsons.Router.register('finance', renderFinance);
})(window);
