/**
 * BALSONS ONE — Costing & Profitability Business Logic
 * Budget → Committed → Actual → Forecast → Variance → Profit → Margin
 */
(function (global) {
  'use strict';

  const CostingLogic = {
    /**
     * Compute full cost stack for a project from related records.
     */
    computeProjectCosting(project, related = {}) {
      const budget = Number(project.budget) || 0;
      const contractValue = Number(project.contractValue ?? related.contractValue ?? project.budget) || 0;

      const committedPO = Balsons.Utils.sumBy(related.purchaseOrders || [], (r) =>
        ['Approved', 'Ordered', 'Partially Received', 'Received', 'Closed'].includes(r.status) ? r.amount : 0
      );
      const committedAlloc = Balsons.Utils.sumBy(related.equipmentAllocations || [], (r) => r.committedCost || 0);
      const committedManpower = Balsons.Utils.sumBy(related.payroll || [], (r) => r.gross || 0);

      const actualExpenses = Balsons.Utils.sumBy(
        (related.expenses || []).filter((e) => e.status !== 'Rejected'),
        (r) => r.amount
      );
      const actualGRN = Balsons.Utils.sumBy(
        (related.grns || []).filter((g) => g.status === 'Received' || g.status === 'Accepted'),
        (r) => r.amount
      );
      const actualPayroll = Balsons.Utils.sumBy(
        (related.payroll || []).filter((p) => p.status === 'Paid' || p.status === 'Approved'),
        (r) => r.gross
      );

      const committed = committedPO + committedAlloc + Math.max(committedManpower - actualPayroll, 0);
      const actual = actualExpenses + actualGRN + actualPayroll;

      const progressPct = Number(project.progressPct) || 0;
      const remainingBudgetWork = Math.max(budget - actual, 0);
      const remainingPct = Math.max(100 - progressPct, 0);
      const forecast = progressPct > 0
        ? actual + (actual / Math.max(progressPct, 1)) * remainingPct
        : actual + remainingBudgetWork;

      const variance = budget - actual;
      const variancePct = budget > 0 ? (variance / budget) * 100 : 0;
      const billed = Balsons.Utils.sumBy(related.invoices || [], (r) => r.amount);
      const collected = Balsons.Utils.sumBy(
        (related.payments || []).filter((p) => p.type === 'Receipt' && p.status !== 'Cancelled'),
        (r) => r.amount
      );
      const profit = collected > 0 ? collected - actual : billed - actual;
      const margin = (collected > 0 ? collected : billed || contractValue) > 0
        ? (profit / (collected > 0 ? collected : billed || contractValue)) * 100
        : 0;

      return {
        budget,
        committed: round2(committed),
        actual: round2(actual),
        forecast: round2(forecast),
        variance: round2(variance),
        variancePct: round2(variancePct),
        profit: round2(profit),
        margin: round2(margin),
        contractValue: round2(contractValue),
        billed: round2(billed),
        collected: round2(collected),
        outstanding: round2(Math.max(billed - collected, 0)),
        progressPct: round2(progressPct)
      };
    },

    summarizePortfolio(projects, costingByProjectId) {
      const rows = projects.map((p) => costingByProjectId[p.projectId || p.id] || this.computeProjectCosting(p));
      return {
        budget: round2(Balsons.Utils.sumBy(rows, (r) => r.budget)),
        committed: round2(Balsons.Utils.sumBy(rows, (r) => r.committed)),
        actual: round2(Balsons.Utils.sumBy(rows, (r) => r.actual)),
        forecast: round2(Balsons.Utils.sumBy(rows, (r) => r.forecast)),
        variance: round2(Balsons.Utils.sumBy(rows, (r) => r.variance)),
        profit: round2(Balsons.Utils.sumBy(rows, (r) => r.profit)),
        billed: round2(Balsons.Utils.sumBy(rows, (r) => r.billed)),
        collected: round2(Balsons.Utils.sumBy(rows, (r) => r.collected)),
        outstanding: round2(Balsons.Utils.sumBy(rows, (r) => r.outstanding))
      };
    }
  };

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  global.Balsons = global.Balsons || {};
  global.Balsons.Business = global.Balsons.Business || {};
  global.Balsons.Business.Costing = CostingLogic;
})(window);
