/**
 * BALSONS ONE — Procurement / Stores / Logistics
 */
(function (global) {
  'use strict';

  async function renderProcurement(view) {
    const tab = view.dataset.tab || 'po';
    const tabs = Balsons.UI.tabs([
      { id: 'rfq', label: 'RFQs' },
      { id: 'po', label: 'Purchase Orders' },
      { id: 'grn', label: 'GRN' }
    ], tab);
    const projects = await Balsons.Services.Projects.list();
    const vendors = await Balsons.Services.Entities.Vendors.list();
    const pos = await Balsons.Services.Entities.PurchaseOrders.list();

    if (tab === 'rfq') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'procurement',
        title: 'RFQs',
        subtitle: 'Request for quotation linked to Project ID',
        service: Balsons.Services.Entities.RFQs,
        tabsHtml: tabs,
        searchFields: ['title', 'projectId', 'status'],
        columns: [
          { key: 'title', label: 'RFQ' },
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'vendorId', label: 'Vendor', render: (r) => {
            const v = vendors.find((x) => x.id === r.vendorId);
            return Balsons.Utils.escapeHtml(v?.name || '—');
          }},
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'title', label: 'Title', required: true },
          { name: 'vendorId', label: 'Vendor', type: 'select', options: vendors.map((v) => ({ value: v.id, label: v.name })) },
          { name: 'amount', label: 'Est. Amount', type: 'number', min: 0, step: '0.01' },
          { name: 'status', label: 'Status', type: 'select', options: ['Open', 'Quoted', 'Closed', 'Cancelled'] }
        ],
        newDefaults: { status: 'Open', amount: 0 }
      });
    } else if (tab === 'grn') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'procurement',
        title: 'Goods Receipt Notes',
        subtitle: 'GRN amounts feed Actual cost',
        service: Balsons.Services.Entities.GRNs,
        tabsHtml: tabs,
        searchFields: ['grnNo', 'projectId', 'status'],
        columns: [
          { key: 'grnNo', label: 'GRN', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.grnNo)}</span>` },
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'poId', label: 'PO', render: (r) => {
            const p = pos.find((x) => x.id === r.poId);
            return Balsons.Utils.escapeHtml(p?.poNo || '—');
          }},
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'poId', label: 'Purchase Order', type: 'select', options: pos.map((p) => ({ value: p.id, label: p.poNo })) },
          { name: 'grnNo', label: 'GRN No', required: true },
          { name: 'amount', label: 'Amount', type: 'number', min: 0, step: '0.01' },
          { name: 'date', label: 'Date', type: 'date' },
          { name: 'status', label: 'Status', type: 'select', options: ['Received', 'Accepted', 'Rejected'] }
        ],
        newDefaults: {
          date: Balsons.Utils.today(),
          status: 'Received',
          grnNo: `GRN-${new Date().getFullYear()}-${String((await Balsons.Services.Entities.GRNs.list()).length + 1).padStart(4, '0')}`
        },
        onAfterSave: async () => Balsons.Services.Projects.refreshAllHealth()
      });
    } else {
      await Balsons.UI.renderCrudModule(view, {
        module: 'procurement',
        title: 'Procurement',
        subtitle: 'Purchase orders — committed cost by Project ID',
        service: Balsons.Services.Entities.PurchaseOrders,
        tabsHtml: tabs,
        searchFields: ['poNo', 'projectId', 'status'],
        columns: [
          { key: 'poNo', label: 'PO No', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.poNo)}</span>` },
          { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
          { key: 'vendorId', label: 'Vendor', render: (r) => {
            const v = vendors.find((x) => x.id === r.vendorId);
            return Balsons.Utils.escapeHtml(v?.name || '—');
          }},
          { key: 'amount', label: 'Amount', render: (r) => Balsons.UI.money(r.amount) },
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
        ],
        fields: async () => [
          Balsons.UI.projectSelect(projects),
          { name: 'vendorId', label: 'Vendor', type: 'select', required: true, options: vendors.map((v) => ({ value: v.id, label: v.name })) },
          { name: 'poNo', label: 'PO No', required: true },
          { name: 'amount', label: 'Amount', type: 'number', min: 0, step: '0.01' },
          { name: 'date', label: 'Date', type: 'date' },
          { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Approved', 'Ordered', 'Partially Received', 'Received', 'Closed', 'Cancelled'] }
        ],
        newDefaults: {
          date: Balsons.Utils.today(),
          status: 'Draft',
          amount: 0,
          poNo: Balsons.Business.Commercial.nextPONumber(pos)
        },
        onAfterSave: async () => Balsons.Services.Projects.refreshAllHealth()
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await renderProcurement(view);
      });
    });
  }

  async function renderStores(view) {
    const tab = view.dataset.tab || 'inventory';
    const tabs = Balsons.UI.tabs([
      { id: 'inventory', label: 'Inventory' },
      { id: 'movements', label: 'Stock Movements' }
    ], tab);
    const projects = await Balsons.Services.Projects.list();
    const inventory = await Balsons.Services.Entities.Inventory.list();

    if (tab === 'movements') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'stores',
        title: 'Stock Movements',
        subtitle: 'Issues and receipts against Project ID',
        service: Balsons.Services.Entities.StockMovements,
        tabsHtml: tabs,
        searchFields: ['sku', 'projectId', 'type', 'remarks'],
        columns: [
          { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
          { key: 'sku', label: 'SKU', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.sku)}</span>` },
          { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' },
          { key: 'type', label: 'Type', render: (r) => Balsons.UI.badge(r.type, r.type === 'Receipt' ? 'ok' : 'warn') },
          { key: 'qty', label: 'Qty' },
          { key: 'remarks', label: 'Remarks' }
        ],
        fields: async () => [
          { name: 'sku', label: 'SKU', type: 'select', options: inventory.map((i) => ({ value: i.sku, label: `${i.sku} — ${i.name}` })), required: true },
          { name: 'projectId', label: 'Project ID', type: 'select', options: projects.map((p) => ({ value: p.projectId, label: p.projectId })) },
          { name: 'type', label: 'Type', type: 'select', options: ['Issue', 'Receipt', 'Transfer', 'Adjustment'], required: true },
          { name: 'qty', label: 'Qty', type: 'number', min: 0.01, step: '0.01', required: true },
          { name: 'date', label: 'Date', type: 'date', required: true },
          { name: 'remarks', label: 'Remarks', type: 'textarea' }
        ],
        newDefaults: { date: Balsons.Utils.today(), type: 'Issue', qty: 1 }
      });
    } else {
      await Balsons.UI.renderCrudModule(view, {
        module: 'stores',
        title: 'Stores & Inventory',
        subtitle: 'Warehouse stock with reorder levels',
        service: Balsons.Services.Entities.Inventory,
        tabsHtml: tabs,
        searchFields: ['sku', 'name', 'category', 'warehouse', 'projectId'],
        columns: [
          { key: 'sku', label: 'SKU', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.sku)}</span>` },
          { key: 'name', label: 'Item' },
          { key: 'category', label: 'Category' },
          { key: 'qty', label: 'Qty', render: (r) => {
            const low = Number(r.qty) <= Number(r.reorderLevel || 0);
            return `${r.qty} ${Balsons.Utils.escapeHtml(r.unit || '')}${low ? ' ' + Balsons.UI.badge('LOW', 'danger') : ''}`;
          }},
          { key: 'warehouse', label: 'Warehouse' },
          { key: 'projectId', label: 'Project', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' }
        ],
        fields: [
          { name: 'sku', label: 'SKU', required: true },
          { name: 'name', label: 'Name', required: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Rigging', 'Fuel', 'Safety', 'Spares', 'Consumables', 'Other'] },
          { name: 'qty', label: 'Qty', type: 'number', min: 0, step: '0.01' },
          { name: 'unit', label: 'Unit' },
          { name: 'warehouse', label: 'Warehouse' },
          { name: 'reorderLevel', label: 'Reorder Level', type: 'number', min: 0 },
          { name: 'projectId', label: 'Project ID' }
        ],
        newDefaults: { qty: 0, reorderLevel: 0, unit: 'Nos' }
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await renderStores(view);
      });
    });
  }

  async function renderLogistics(view) {
    const projects = await Balsons.Services.Projects.list();
    await Balsons.UI.renderCrudModule(view, {
      module: 'logistics',
      title: 'Transport & ODC Logistics',
      subtitle: 'Shipments, escorts and ODC convoy tracking',
      service: Balsons.Services.Entities.Shipments,
      searchFields: ['vehicleNo', 'projectId', 'route', 'cargo', 'status'],
      columns: [
        { key: 'date', label: 'Date', render: (r) => Balsons.Utils.formatDate(r.date) },
        { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
        { key: 'vehicleNo', label: 'Vehicle', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.vehicleNo)}</span>` },
        { key: 'cargo', label: 'Cargo' },
        { key: 'route', label: 'Route' },
        { key: 'odC', label: 'ODC', render: (r) => r.odC ? Balsons.UI.badge('ODC', 'warn') : '—' },
        { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) }
      ],
      fields: async () => [
        Balsons.UI.projectSelect(projects),
        { name: 'vehicleNo', label: 'Vehicle No', required: true },
        { name: 'cargo', label: 'Cargo', required: true },
        { name: 'route', label: 'Route', required: true },
        { name: 'date', label: 'Date', type: 'date', required: true },
        { name: 'status', label: 'Status', type: 'select', options: ['Planned', 'In Transit', 'Delivered', 'Delayed', 'Cancelled'] },
        { name: 'odC', label: 'ODC Move', type: 'select', options: [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }] },
        { name: 'escort', label: 'Escort', type: 'select', options: [{ value: 'true', label: 'Yes' }, { value: 'false', label: 'No' }] }
      ],
      newDefaults: { date: Balsons.Utils.today(), status: 'Planned', odC: 'false', escort: 'false' },
      transform: (data) => ({
        ...data,
        odC: data.odC === true || data.odC === 'true',
        escort: data.escort === true || data.escort === 'true'
      })
    });
  }

  Balsons.Router.register('procurement', renderProcurement);
  Balsons.Router.register('stores', renderStores);
  Balsons.Router.register('logistics', renderLogistics);
})(window);
