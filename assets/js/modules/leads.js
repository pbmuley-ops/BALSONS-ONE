/**
 * BALSONS ONE — Business Development / Leads / Tenders
 */
(function (global) {
  'use strict';

  async function render(view) {
    const tab = (view.dataset.tab || 'leads');
    const tabs = Balsons.UI.tabs([
      { id: 'leads', label: 'Leads' },
      { id: 'tenders', label: 'Tenders' }
    ], tab);

    if (tab === 'tenders') {
      const leads = await Balsons.Services.Entities.Leads.list();
      await Balsons.UI.renderCrudModule(view, {
        module: 'leads',
        title: 'Tenders',
        subtitle: 'Bid tracking linked to leads and Project IDs',
        service: Balsons.Services.Entities.Tenders,
        tabsHtml: tabs,
        searchFields: ['title', 'status', 'projectId'],
        columns: [
          { key: 'title', label: 'Tender' },
          { key: 'leadId', label: 'Lead', render: (r) => {
            const l = leads.find((x) => x.id === r.leadId);
            return Balsons.Utils.escapeHtml(l?.title || r.leadId || '—');
          }},
          { key: 'dueDate', label: 'Due', render: (r) => Balsons.Utils.formatDate(r.dueDate) },
          { key: 'bidValue', label: 'Bid Value', render: (r) => Balsons.UI.money(r.bidValue) },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) },
          { key: 'projectId', label: 'Project ID', render: (r) => r.projectId ? `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` : '—' }
        ],
        fields: async () => [
          { name: 'title', label: 'Title', required: true },
          { name: 'leadId', label: 'Lead', type: 'select', options: leads.map((l) => ({ value: l.id, label: l.title })) },
          { name: 'dueDate', label: 'Due Date', type: 'date', required: true },
          { name: 'bidValue', label: 'Bid Value', type: 'number', min: 0, step: '0.01' },
          { name: 'status', label: 'Status', type: 'select', options: ['Draft', 'Submitted', 'Under Review', 'Awarded', 'Lost', 'Withdrawn'], required: true },
          { name: 'projectId', label: 'Project ID (if awarded)', type: 'text' }
        ],
        newDefaults: { status: 'Draft', bidValue: 0 }
      });
    } else {
      await Balsons.UI.renderCrudModule(view, {
        module: 'leads',
        title: 'Business Development',
        subtitle: 'Leads pipeline feeding tenders, clients and projects',
        service: Balsons.Services.Entities.Leads,
        tabsHtml: tabs,
        searchFields: ['title', 'clientName', 'status', 'location'],
        columns: [
          { key: 'title', label: 'Lead' },
          { key: 'clientName', label: 'Client' },
          { key: 'value', label: 'Value', render: (r) => Balsons.UI.money(r.value) },
          { key: 'probability', label: 'Win %', render: (r) => `${r.probability || 0}%` },
          { key: 'status', label: 'Status', render: (r) => Balsons.UI.badge(r.status, Balsons.Utils.statusClass(r.status)) },
          { key: 'location', label: 'Location' }
        ],
        fields: [
          { name: 'title', label: 'Lead Title', required: true },
          { name: 'clientName', label: 'Client Name', required: true },
          { name: 'value', label: 'Estimated Value', type: 'number', min: 0, step: '0.01' },
          { name: 'probability', label: 'Probability %', type: 'number', min: 0, max: 100 },
          { name: 'status', label: 'Status', type: 'select', options: ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'], required: true },
          { name: 'location', label: 'Location' },
          { name: 'notes', label: 'Notes', type: 'textarea' }
        ],
        newDefaults: { status: 'New', probability: 20, value: 0 }
      });
    }

    view.querySelectorAll('.tab').forEach((btn) => {
      btn.addEventListener('click', async () => {
        view.dataset.tab = btn.dataset.tab;
        await render(view);
      });
    });
  }

  Balsons.Router.register('leads', render);
})(window);
