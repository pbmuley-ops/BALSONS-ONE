/**
 * BALSONS ONE — Project Health Logic
 * Automatic GREEN / YELLOW / RED with visible reasons
 */
(function (global) {
  'use strict';

  const HealthLogic = {
    evaluate(project, costing, commercial, related = {}, thresholds = {}) {
      const t = {
        varianceYellowPct: 5,
        varianceRedPct: 15,
        progressLagYellowPct: 10,
        progressLagRedPct: 25,
        collectionLagYellowDays: 30,
        collectionLagRedDays: 60,
        ...thresholds
      };

      const reasons = [];
      let score = 0; // higher = worse

      const budget = costing?.budget || Number(project.budget) || 0;
      const variancePct = budget > 0 ? ((budget - (costing?.actual || 0)) / budget) * 100 : 0;
      // negative variancePct means over budget
      const overPct = -variancePct;

      if (overPct >= t.varianceRedPct) {
        score += 3;
        reasons.push(`Cost overrun ${overPct.toFixed(1)}% (threshold ${t.varianceRedPct}%)`);
      } else if (overPct >= t.varianceYellowPct) {
        score += 1;
        reasons.push(`Cost variance ${overPct.toFixed(1)}% above plan`);
      }

      const plannedProgress = Number(project.plannedProgressPct);
      const actualProgress = Number(project.progressPct) || 0;
      if (!Number.isNaN(plannedProgress) && plannedProgress > 0) {
        const lag = plannedProgress - actualProgress;
        if (lag >= t.progressLagRedPct) {
          score += 3;
          reasons.push(`Progress lag ${lag.toFixed(1)}% vs plan`);
        } else if (lag >= t.progressLagYellowPct) {
          score += 1;
          reasons.push(`Progress slightly behind by ${lag.toFixed(1)}%`);
        }
      }

      const outstanding = commercial?.outstanding || costing?.outstanding || 0;
      const billed = commercial?.billed || costing?.billed || 0;
      if (billed > 0 && outstanding / billed > 0.5) {
        score += 1;
        reasons.push(`Collection lag: ${((outstanding / billed) * 100).toFixed(0)}% outstanding`);
      }

      const criticalIncidents = (related.incidents || []).filter(
        (i) => i.severity === 'Critical' && i.status !== 'Closed'
      ).length;
      const highIncidents = (related.incidents || []).filter(
        (i) => i.severity === 'High' && i.status !== 'Closed'
      ).length;
      if (criticalIncidents > 0) {
        score += 3;
        reasons.push(`${criticalIncidents} open critical safety incident(s)`);
      } else if (highIncidents > 0) {
        score += 1;
        reasons.push(`${highIncidents} open high-severity safety incident(s)`);
      }

      if (project.status === 'On Hold') {
        score += 2;
        reasons.push('Project is On Hold');
      }
      if (project.status === 'Cancelled') {
        score += 3;
        reasons.push('Project Cancelled');
      }

      const overduePayments = (related.invoices || []).filter((inv) => {
        if (inv.status === 'Paid') return false;
        if (!inv.dueDate) return false;
        const days = (Date.now() - new Date(inv.dueDate).getTime()) / 86400000;
        return days > t.collectionLagRedDays;
      }).length;
      if (overduePayments > 0) {
        score += 2;
        reasons.push(`${overduePayments} invoice(s) overdue > ${t.collectionLagRedDays} days`);
      }

      let health = 'GREEN';
      if (score >= 3) health = 'RED';
      else if (score >= 1) health = 'YELLOW';

      if (!reasons.length) reasons.push('On track — cost, progress, safety and collections within thresholds');

      return { health, score, reasons };
    }
  };

  global.Balsons.Business = global.Balsons.Business || {};
  global.Balsons.Business.Health = HealthLogic;
})(window);
