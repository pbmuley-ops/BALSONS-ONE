/**
 * BALSONS ONE — Clients & Vendors
 */
(function (global) {
  'use strict';

  async function render(view) {
    const tab = view.dataset.tab || 'clients';
    const tabs = Balsons.UI.tabs([
      { id: 'clients', label: 'Clients' },
      { id: 'vendors', label: 'Vendors' }
    ], tab);

    if (tab === 'vendors') {
      await Balsons.UI.renderCrudModule(view, {
        module: 'clients',
        title: 'Vendors',
        subtitle: 'Supplier master for procurement and logistics',
        service: Balsons.Services.Entities.Vendors,
        tabsHtml: tabs,
        searchFields: ['name', 'category', 'city', 'gstin', 'status'],
        columns: [
          { key: 'name', label: 'Vendor' },
          { key: 'category', label: 'Category' },
          { key: 'city', label: 'City' },
          { key: 'gstin', label: 'GSTIN', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.gstin || '')}</span>` },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status || 'Active', Balsons.Utils.statusClass(r.status || 'Active')) }
        ],
        fields: [
          { name: 'name', label: 'Vendor Name', required: true },
          { name: 'category', label: 'Category', type: 'select', options: ['Transport', 'Fabrication', 'Spares', 'Rigging', 'Fuel', 'Labour', 'Other'] },
          { name: 'city', label: 'City' },
          { name: 'gstin', label: 'GSTIN' },
          { name: 'phone', label: 'Phone' },
          { name: 'email', label: 'Email', type: 'email' },
          { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] }
        ],
        newDefaults: { type: 'Vendor', status: 'Active' }
      });
    } else {
      await Balsons.UI.renderCrudModule(view, {
        module: 'clients',
        title: 'Clients',
        subtitle: 'Client master linked to projects, contracts and billing',
        service: Balsons.Services.Entities.Clients,
        tabsHtml: tabs,
        searchFields: ['name', 'city', 'gstin', 'contact', 'status'],
        columns: [
          { key: 'name', label: 'Client' },
          { key: 'city', label: 'City' },
          { key: 'contact', label: 'Contact' },
          { key: 'gstin', label: 'GSTIN', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.gstin || '')}</span>` },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status || 'Active', Balsons.Utils.statusClass(r.status || 'Active')) }
        ],
        fields: [
          { name: 'name', label: 'Client Name', required: true },
          { name: 'type', label: 'Type', type: 'select', options: ['Client', 'Both'] },
          { name: 'city', label: 'City' },
          { name: 'state', label: 'State' },
          { name: 'gstin', label: 'GSTIN' },
          { name: 'contact', label: 'Contact Person' },
          { name: 'phone', label: 'Phone' },
          { name: 'email', label: 'Email', type: 'email' },
          { name: 'status', label: 'Status', type: 'select', options: ['Active', 'Inactive'] }
        ],
        newDefaults: { type: 'Client', status: 'Active' }
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await render(view);
      });
    });
  }

  Balsons.Router.register('clients', render);
})(window);
