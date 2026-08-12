/**
 * BALSONS ONE — Project Service (Project ID spine)
 */
(function (global) {
  'use strict';

  const ProjectService = {
    async list() {
      return Balsons.Repository.list('projects', { sortKey: 'updatedAt', sortDir: 'desc' });
    },

    async get(id) {
      return Balsons.Repository.get('projects', id);
    },

    async getByProjectId(projectId) {
      const all = await this.list();
      return all.find((p) => p.projectId === projectId) || null;
    },

    async create(data) {
      const v = Balsons.Validator.validate(data, Balsons.Validator.schemas.project);
      if (!v.valid) throw new Error(Object.values(v.errors)[0]);

      const seq = await Balsons.Repository.nextSequence('projectSeq');
      const projectId = Balsons.Utils.projectId(seq);
      const record = await Balsons.Repository.create('projects', {
        ...data,
        projectId,
        progressPct: Number(data.progressPct) || 0,
        plannedProgressPct: Number(data.plannedProgressPct) || 0,
        budget: Number(data.budget) || 0,
        contractValue: Number(data.contractValue) || Number(data.budget) || 0,
        health: 'GREEN',
        healthReasons: ['New project'],
        status: data.status || 'Planning'
      }, { idPrefix: 'prj' });

      await Balsons.Services.Audit.log({
        module: 'projects',
        action: 'create',
        entityId: record.id,
        projectId,
        detail: `Created project ${projectId} — ${record.name}`
      });
      return record;
    },

    async update(id, patch) {
      const existing = await this.get(id);
      if (!existing) throw new Error('Project not found');
      const merged = { ...existing, ...patch, projectId: existing.projectId };
      const v = Balsons.Validator.validate(merged, Balsons.Validator.schemas.project);
      if (!v.valid) throw new Error(Object.values(v.errors)[0]);
      const record = await Balsons.Repository.update('projects', id, {
        ...patch,
        projectId: existing.projectId,
        budget: patch.budget != null ? Number(patch.budget) : existing.budget,
        progressPct: patch.progressPct != null ? Number(patch.progressPct) : existing.progressPct
      });
      await this.refreshHealth(record.projectId);
      await Balsons.Services.Audit.log({
        module: 'projects',
        action: 'update',
        entityId: id,
        projectId: record.projectId,
        detail: `Updated project ${record.projectId}`
      });
      return record;
    },

    async related(projectId) {
      const stores = [
        'contracts', 'boq', 'siteReports', 'progress', 'equipmentAllocations',
        'attendance', 'payroll', 'expenses', 'raBills', 'invoices', 'claims',
        'variations', 'payments', 'advances', 'cashBooks', 'rfqs', 'purchaseOrders',
        'grns', 'inventory', 'stockMovements', 'shipments', 'jsas', 'incidents',
        'inspections', 'documents', 'maintenanceJobs', 'employees', 'equipment'
      ];
      const related = {};
      await Promise.all(stores.map(async (store) => {
        related[store] = await Balsons.Repository.byProject(store, projectId);
      }));
      return related;
    },

    async computeMetrics(project) {
      const related = await this.related(project.projectId);
      const costing = Balsons.Business.Costing.computeProjectCosting(project, related);
      const commercial = Balsons.Business.Commercial.computeCommercialChain(project, related);
      const health = Balsons.Business.Health.evaluate(
        project,
        costing,
        commercial,
        related,
        Balsons.State.config.healthThresholds
      );
      return { costing, commercial, health, related };
    },

    async refreshHealth(projectId) {
      const project = await this.getByProjectId(projectId);
      if (!project) return null;
      const { costing, commercial, health } = await this.computeMetrics(project);
      return Balsons.Repository.update('projects', project.id, {
        health: health.health,
        healthReasons: health.reasons,
        progressPct: project.progressPct,
        costingSnapshot: costing,
        commercialSnapshot: commercial
      });
    },

    async refreshAllHealth() {
      const projects = await this.list();
      for (const p of projects) {
        await this.refreshHealth(p.projectId);
      }
    },

    async options() {
      const projects = await this.list();
      return projects.map((p) => ({
        value: p.projectId,
        label: `${p.projectId} — ${p.name}`,
        id: p.id
      }));
    }
  };

  global.Balsons.Services = global.Balsons.Services || {};
  global.Balsons.Services.Projects = ProjectService;
})(window);
