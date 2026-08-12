/**
 * BALSONS ONE — Generic Entity Service Factory
 * Keeps business rules out of HTML; modules call services.
 */
(function (global) {
  'use strict';

  function createEntityService(options) {
    const {
      store,
      module,
      schemaName,
      idPrefix,
      projectLinked = true,
      afterSave
    } = options;

    return {
      store,
      module,

      async list(filterFn) {
        Balsons.Services.RBAC.assert(module, 'read');
        return Balsons.Repository.list(store, {
          filter: filterFn,
          sortKey: 'updatedAt',
          sortDir: 'desc'
        });
      },

      async get(id) {
        Balsons.Services.RBAC.assert(module, 'read');
        return Balsons.Repository.get(store, id);
      },

      async create(data) {
        Balsons.Services.RBAC.assert(module, 'create');
        if (schemaName && Balsons.Validator.schemas[schemaName]) {
          const v = Balsons.Validator.validate(data, Balsons.Validator.schemas[schemaName]);
          if (!v.valid) throw new Error(Object.values(v.errors)[0]);
        }
        if (projectLinked && !data.projectId && options.requireProject) {
          throw new Error('Project ID is required');
        }
        const record = await Balsons.Repository.create(store, data, { idPrefix });
        await Balsons.Services.Audit.log({
          module,
          action: 'create',
          entityId: record.id,
          projectId: record.projectId || null,
          detail: `Created ${store} record`
        });
        if (record.projectId) await Balsons.Services.Projects.refreshHealth(record.projectId);
        if (typeof afterSave === 'function') await afterSave(record, 'create');
        return record;
      },

      async update(id, patch) {
        Balsons.Services.RBAC.assert(module, 'update');
        const existing = await Balsons.Repository.get(store, id);
        if (!existing) throw new Error('Record not found');
        const merged = { ...existing, ...patch };
        if (schemaName && Balsons.Validator.schemas[schemaName]) {
          const v = Balsons.Validator.validate(merged, Balsons.Validator.schemas[schemaName]);
          if (!v.valid) throw new Error(Object.values(v.errors)[0]);
        }
        if (projectLinked) merged.projectId = existing.projectId || patch.projectId;
        const record = await Balsons.Repository.update(store, id, patch);
        await Balsons.Services.Audit.log({
          module,
          action: 'update',
          entityId: id,
          projectId: record.projectId || null,
          detail: `Updated ${store} record`
        });
        if (record.projectId) await Balsons.Services.Projects.refreshHealth(record.projectId);
        if (typeof afterSave === 'function') await afterSave(record, 'update');
        return record;
      },

      async remove(id) {
        Balsons.Services.RBAC.assert(module, 'delete');
        const existing = await Balsons.Repository.get(store, id);
        await Balsons.Repository.remove(store, id);
        await Balsons.Services.Audit.log({
          module,
          action: 'delete',
          entityId: id,
          projectId: existing?.projectId || null,
          detail: `Deleted ${store} record`
        });
        if (existing?.projectId) await Balsons.Services.Projects.refreshHealth(existing.projectId);
        return true;
      }
    };
  }

  const Entities = {
    Leads: createEntityService({ store: 'leads', module: 'leads', schemaName: 'lead', idPrefix: 'led', projectLinked: false }),
    Tenders: createEntityService({ store: 'tenders', module: 'leads', schemaName: 'tender', idPrefix: 'tnd' }),
    Clients: createEntityService({ store: 'clients', module: 'clients', schemaName: 'client', idPrefix: 'cli', projectLinked: false }),
    Vendors: createEntityService({ store: 'vendors', module: 'clients', schemaName: 'client', idPrefix: 'ven', projectLinked: false }),
    Contracts: createEntityService({ store: 'contracts', module: 'projects', schemaName: 'contract', idPrefix: 'cnt', requireProject: true }),
    BOQ: createEntityService({ store: 'boq', module: 'projects', idPrefix: 'boq', requireProject: true }),
    SiteReports: createEntityService({ store: 'siteReports', module: 'site', schemaName: 'siteReport', idPrefix: 'sdr', requireProject: true }),
    Progress: createEntityService({ store: 'progress', module: 'site', idPrefix: 'prg', requireProject: true }),
    Equipment: createEntityService({ store: 'equipment', module: 'equipment', schemaName: 'equipment', idPrefix: 'eqp' }),
    EquipmentAllocations: createEntityService({ store: 'equipmentAllocations', module: 'equipment', idPrefix: 'eal', requireProject: true }),
    Employees: createEntityService({ store: 'employees', module: 'manpower', schemaName: 'employee', idPrefix: 'emp' }),
    Attendance: createEntityService({ store: 'attendance', module: 'manpower', schemaName: 'attendance', idPrefix: 'att', requireProject: true }),
    Payroll: createEntityService({ store: 'payroll', module: 'manpower', idPrefix: 'pay' }),
    Expenses: createEntityService({ store: 'expenses', module: 'expenses', schemaName: 'expense', idPrefix: 'exp', requireProject: true }),
    RABills: createEntityService({ store: 'raBills', module: 'commercial', idPrefix: 'rab', requireProject: true }),
    Invoices: createEntityService({ store: 'invoices', module: 'commercial', schemaName: 'invoice', idPrefix: 'inv', requireProject: true }),
    Claims: createEntityService({ store: 'claims', module: 'commercial', idPrefix: 'clm', requireProject: true }),
    Variations: createEntityService({ store: 'variations', module: 'commercial', idPrefix: 'var', requireProject: true }),
    Payments: createEntityService({ store: 'payments', module: 'finance', schemaName: 'payment', idPrefix: 'pmt' }),
    Advances: createEntityService({ store: 'advances', module: 'finance', idPrefix: 'adv' }),
    CashBooks: createEntityService({ store: 'cashBooks', module: 'finance', idPrefix: 'csh' }),
    RFQs: createEntityService({ store: 'rfqs', module: 'procurement', idPrefix: 'rfq', requireProject: true }),
    PurchaseOrders: createEntityService({ store: 'purchaseOrders', module: 'procurement', schemaName: 'purchaseOrder', idPrefix: 'po', requireProject: true }),
    GRNs: createEntityService({ store: 'grns', module: 'procurement', idPrefix: 'grn', requireProject: true }),
    Inventory: createEntityService({ store: 'inventory', module: 'stores', idPrefix: 'invt' }),
    StockMovements: createEntityService({ store: 'stockMovements', module: 'stores', idPrefix: 'stk', requireProject: true }),
    Shipments: createEntityService({ store: 'shipments', module: 'logistics', idPrefix: 'shp', requireProject: true }),
    JSAs: createEntityService({ store: 'jsas', module: 'safety', idPrefix: 'jsa', requireProject: true }),
    Incidents: createEntityService({ store: 'incidents', module: 'safety', schemaName: 'incident', idPrefix: 'inc', requireProject: true }),
    Inspections: createEntityService({ store: 'inspections', module: 'safety', idPrefix: 'isp', requireProject: true }),
    Documents: createEntityService({ store: 'documents', module: 'documents', idPrefix: 'doc' }),
    MaintenanceJobs: createEntityService({ store: 'maintenanceJobs', module: 'maintenance', idPrefix: 'mnt' })
  };

  global.Balsons.Services = global.Balsons.Services || {};
  global.Balsons.Services.Entities = Entities;
  global.Balsons.createEntityService = createEntityService;
})(window);
