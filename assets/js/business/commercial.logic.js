/**
 * BALSONS ONE — Commercial Chain Logic
 * Contract → Execution → Billing → Collection → Outstanding
 */
(function (global) {
  'use strict';

  const CommercialLogic = {
    computeCommercialChain(project, related = {}) {
      const contracts = related.contracts || [];
      const contractValue = Balsons.Utils.sumBy(contracts, (c) => c.value) || Number(project.contractValue) || Number(project.budget) || 0;
      const executedValue = (() => {
        const progress = Number(project.progressPct) || 0;
        if (related.progress && related.progress.length) {
          return Balsons.Utils.sumBy(related.progress, (p) => p.earnedValue || 0);
        }
        return (contractValue * progress) / 100;
      })();

      const billed = Balsons.Utils.sumBy(related.invoices || related.raBills || [], (r) => Number(r.amount) || 0);
      const collected = Balsons.Utils.sumBy(
        (related.payments || []).filter((p) => p.type === 'Receipt' && p.status !== 'Cancelled'),
        (r) => Number(r.amount) || 0
      );
      const outstanding = Math.max(billed - collected, 0);
      const unbilled = Math.max(executedValue - billed, 0);

      return {
        contractValue: round2(contractValue),
        executedValue: round2(executedValue),
        billed: round2(billed),
        collected: round2(collected),
        outstanding: round2(outstanding),
        unbilled: round2(unbilled),
        billingPct: contractValue > 0 ? round2((billed / contractValue) * 100) : 0,
        collectionPct: billed > 0 ? round2((collected / billed) * 100) : 0,
        executionPct: contractValue > 0 ? round2((executedValue / contractValue) * 100) : 0
      };
    },

    nextBillNumber(existing = []) {
      const year = new Date().getFullYear();
      const seq = existing.length + 1;
      return `RA-${year}-${String(seq).padStart(4, '0')}`;
    },

    nextInvoiceNumber(existing = []) {
      const year = new Date().getFullYear();
      const seq = existing.length + 1;
      return `INV-${year}-${String(seq).padStart(4, '0')}`;
    },

    nextPONumber(existing = []) {
      const year = new Date().getFullYear();
      const seq = existing.length + 1;
      return `PO-${year}-${String(seq).padStart(4, '0')}`;
    },

    nextContractNumber(existing = []) {
      const year = new Date().getFullYear();
      const seq = existing.length + 1;
      return `CNT-${year}-${String(seq).padStart(4, '0')}`;
    }
  };

  function round2(n) {
    return Math.round((Number(n) || 0) * 100) / 100;
  }

  global.Balsons.Business = global.Balsons.Business || {};
  global.Balsons.Business.Commercial = CommercialLogic;
})(window);
