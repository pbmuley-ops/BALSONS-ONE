/**
 * BALSONS ONE — Executive Dashboard
 */
(function (global) {
  'use strict';

  async function render(view) {
    Balsons.Services.RBAC.assert('dashboard', 'read');
    const projects = await Balsons.Services.Projects.list();
    const metricsMap = {};
    for (const p of projects) {
      metricsMap[p.projectId] = await Balsons.Services.Projects.computeMetrics(p);
    }
    const portfolio = Balsons.Business.Costing.summarizePortfolio(
      projects,
      Object.fromEntries(Object.entries(metricsMap).map(([k, v]) => [k, v.costing]))
    );

    const healthCounts = { GREEN: 0, YELLOW: 0, RED: 0 };
    projects.forEach((p) => {
      const h = metricsMap[p.projectId]?.health?.health || p.health || 'GREEN';
      healthCounts[h] = (healthCounts[h] || 0) + 1;
    });

    const leads = await Balsons.Services.Entities.Leads.list();
    const invoices = await Balsons.Services.Entities.Invoices.list();
    const incidents = await Balsons.Services.Entities.Incidents.list();
    const openIncidents = incidents.filter((i) => i.status !== 'Closed');
    const pipeline = Balsons.Utils.sumBy(leads.filter((l) => !['Won', 'Lost'].includes(l.status)), (l) => l.value);

    const money = (n) => Balsons.UI.money(n);

    view.innerHTML = `
      ${Balsons.UI.pageHeader({
        title: 'Executive Dashboard',
        subtitle: 'Live portfolio health across execution, commercial and finance',
        actions: `
          ${Balsons.UI.btn('Refresh Health', { id: 'btn-refresh-health', cls: 'btn btn-ghost' })}
          ${Balsons.UI.btn('Print', { id: 'btn-print', cls: 'btn btn-ghost' })}
        `
      })}
      ${Balsons.UI.kpi([
        { label: 'Active Projects', value: projects.filter((p) => p.status === 'Active').length, hint: `${projects.length} total` },
        { label: 'Contract Value', value: money(portfolio.billed ? Balsons.Utils.sumBy(projects, (p) => p.contractValue || p.budget) : Balsons.Utils.sumBy(projects, (p) => p.contractValue || 0)), accent: 'var(--accent)' },
        { label: 'Actual Cost', value: money(portfolio.actual) },
        { label: 'Outstanding', value: money(portfolio.outstanding), accent: 'var(--warn)', hint: 'Billed − Collected' },
        { label: 'Profit', value: money(portfolio.profit), accent: portfolio.profit >= 0 ? 'var(--ok)' : 'var(--danger)' },
        { label: 'Lead Pipeline', value: money(pipeline) }
      ])}
      <div class="grid-2 stack-gap">
        <div class="stack">
          <div class="chart-card">
            <h3 class="panel-title">Budget vs Actual vs Forecast</h3>
            <canvas id="chart-cost" height="140"></canvas>
          </div>
          <div class="panel">
            <h3 class="panel-title">Project Health</h3>
            <div class="kpi-grid">
              <div class="kpi-card" style="--kpi-accent:var(--ok)"><div class="kpi-label">Green</div><div class="kpi-value">${healthCounts.GREEN || 0}</div></div>
              <div class="kpi-card" style="--kpi-accent:var(--warn)"><div class="kpi-label">Yellow</div><div class="kpi-value">${healthCounts.YELLOW || 0}</div></div>
              <div class="kpi-card" style="--kpi-accent:var(--danger)"><div class="kpi-label">Red</div><div class="kpi-value">${healthCounts.RED || 0}</div></div>
            </div>
            <div class="table-wrap" style="box-shadow:none;border:0">
              ${Balsons.UI.table({
                columns: [
                  { key: 'projectId', label: 'Project', render: (r) => `<span class="mono">${Balsons.Utils.escapeHtml(r.projectId)}</span>` },
                  { key: 'name', label: 'Name' },
                  { key: 'progressPct', label: 'Progress', render: (r) => `${r.progressPct || 0}%` },
                  { key: 'health', label: 'Health', render: (r) => {
                    const h = metricsMap[r.projectId]?.health?.health || r.health;
                    return Balsons.Utils.healthBadge(h);
                  }},
                  { key: 'reason', label: 'Why', render: (r) => {
                    const reasons = metricsMap[r.projectId]?.health?.reasons || r.healthReasons || [];
                    return Balsons.Utils.escapeHtml((reasons[0] || '—').slice(0, 80));
                  }}
                ],
                rows: projects,
                empty: 'No projects yet — load demo data from Administration'
              })}
            </div>
          </div>
        </div>
        <div class="stack">
          <div class="chart-card">
            <h3 class="panel-title">Commercial Chain</h3>
            <canvas id="chart-commercial" height="140"></canvas>
          </div>
          <div class="panel">
            <h3 class="panel-title">Quick Actions</h3>
            <div class="quick-actions">
              <button class="btn btn-primary" data-go="site">Daily Report</button>
              <button class="btn btn-ghost" data-go="expenses">Log Expense</button>
              <button class="btn btn-ghost" data-go="commercial">RA / Invoice</button>
              <button class="btn btn-ghost" data-go="procurement">New PO</button>
              <button class="btn btn-ghost" data-go="safety">Safety Log</button>
              <button class="btn btn-ghost" data-go="reports">Reports</button>
            </div>
          </div>
          <div class="panel">
            <h3 class="panel-title">Alerts</h3>
            <ul class="list-compact">
              <li><span>Open safety incidents</span><strong>${openIncidents.length}</strong></li>
              <li><span>Invoices awaiting collection</span><strong>${invoices.filter((i) => i.status !== 'Paid').length}</strong></li>
              <li><span>Leads in negotiation</span><strong>${leads.filter((l) => l.status === 'Negotiation').length}</strong></li>
              <li><span>Demo mode</span><strong>${Balsons.State.demoMode ? 'ON' : 'OFF'}</strong></li>
            </ul>
          </div>
          <div class="panel">
            <h3 class="panel-title">Contract → Collection</h3>
            ${projects.slice(0, 3).map((p) => {
              const c = metricsMap[p.projectId]?.commercial;
              if (!c) return '';
              return `<div style="margin-bottom:12px">
                <div style="display:flex;justify-content:space-between;gap:8px">
                  <strong class="mono">${Balsons.Utils.escapeHtml(p.projectId)}</strong>
                  ${Balsons.Utils.healthBadge(metricsMap[p.projectId]?.health?.health)}
                </div>
                <div class="muted" style="font-size:12px;margin-top:4px">
                  Contract ${money(c.contractValue)} · Exec ${money(c.executedValue)} · Billed ${money(c.billed)} · Collected ${money(c.collected)} · Out ${money(c.outstanding)}
                </div>
              </div>`;
            }).join('') || '<p class="muted">No project metrics</p>'}
          </div>
        </div>
      </div>
    `;

    const labels = projects.map((p) => p.projectId);
    const budget = projects.map((p) => metricsMap[p.projectId]?.costing.budget || 0);
    const actual = projects.map((p) => metricsMap[p.projectId]?.costing.actual || 0);
    const forecast = projects.map((p) => metricsMap[p.projectId]?.costing.forecast || 0);

    Balsons.UI.chart('chart-cost', {
      type: 'bar',
      data: {
        labels,
        datasets: [
          { label: 'Budget', data: budget, backgroundColor: 'rgba(61,79,102,0.7)' },
          { label: 'Actual', data: actual, backgroundColor: 'rgba(196,92,38,0.8)' },
          { label: 'Forecast', data: forecast, backgroundColor: 'rgba(31,111,106,0.7)' }
        ]
      },
      options: {
        responsive: true,
        plugins: { legend: { position: 'bottom' } },
        scales: { y: { ticks: { callback: (v) => (v / 1e5).toFixed(1) + 'L' } } }
      }
    });

    // Re-get chart helper destroyed previous — need dual charts. Use manual Chart instances.
    const commercialTotals = {
      contract: Balsons.Utils.sumBy(projects, (p) => metricsMap[p.projectId]?.commercial.contractValue || 0),
      executed: Balsons.Utils.sumBy(projects, (p) => metricsMap[p.projectId]?.commercial.executedValue || 0),
      billed: Balsons.Utils.sumBy(projects, (p) => metricsMap[p.projectId]?.commercial.billed || 0),
      collected: Balsons.Utils.sumBy(projects, (p) => metricsMap[p.projectId]?.commercial.collected || 0)
    };
    const c2 = document.getElementById('chart-commercial');
    if (c2 && typeof Chart !== 'undefined') {
      if (Balsons.State.charts.chartCommercial) {
        try { Balsons.State.charts.chartCommercial.destroy(); } catch (_) {}
      }
      Balsons.State.charts.chartCommercial = new Chart(c2, {
        type: 'doughnut',
        data: {
          labels: ['Contract', 'Executed', 'Billed', 'Collected'],
          datasets: [{
            data: [commercialTotals.contract, commercialTotals.executed, commercialTotals.billed, commercialTotals.collected],
            backgroundColor: ['#3d4f66', '#1f6f6a', '#c45c26', '#1f7a4d']
          }]
        },
        options: { plugins: { legend: { position: 'bottom' } } }
      });
    }

    document.getElementById('btn-refresh-health')?.addEventListener('click', async () => {
      await Balsons.Services.Projects.refreshAllHealth();
      Balsons.UI.toast('Project health recalculated', 'ok');
      await Balsons.Router.navigate('dashboard');
    });
    document.getElementById('btn-print')?.addEventListener('click', () => window.print());
    view.querySelectorAll('[data-go]').forEach((btn) => {
      btn.addEventListener('click', () => Balsons.Router.navigate(btn.dataset.go));
    });
  }

  Balsons.Router.register('dashboard', render);
})(window);
