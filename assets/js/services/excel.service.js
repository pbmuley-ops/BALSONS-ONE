/**
 * BALSONS ONE — Excel Import/Export Service (SheetJS)
 * Import → Validate → Preview → Commit
 * Application → Filter → Report → Excel Export
 */
(function (global) {
  'use strict';

  const ExcelService = {
    parseWorkbook(arrayBuffer) {
      if (typeof XLSX === 'undefined') throw new Error('SheetJS library not loaded');
      const wb = XLSX.read(arrayBuffer, { type: 'array' });
      const sheet = wb.Sheets[wb.SheetNames[0]];
      return XLSX.utils.sheet_to_json(sheet, { defval: '' });
    },

    async importFile(file) {
      const buf = await Balsons.Utils.readFileAsArrayBuffer(file);
      return this.parseWorkbook(buf);
    },

    validateRows(rows, schemaName) {
      const schema = Balsons.Validator.schemas[schemaName];
      if (!schema) return { validRows: rows, errors: [] };
      const validRows = [];
      const errors = [];
      rows.forEach((row, i) => {
        const result = Balsons.Validator.validate(row, schema);
        if (result.valid) validRows.push(row);
        else errors.push({ row: i + 2, errors: result.errors, data: row });
      });
      return { validRows, errors };
    },

    async commit(store, rows, { idPrefix, mapRow } = {}) {
      Balsons.Services.RBAC.assert(this._moduleForStore(store), 'import');
      const mapped = rows.map((r) => (typeof mapRow === 'function' ? mapRow(r) : r));
      const created = await Balsons.Repository.bulkCreate(store, mapped, { idPrefix });
      await Balsons.Services.Audit.log({
        module: this._moduleForStore(store),
        action: 'import',
        detail: `Imported ${created.length} row(s) into ${store}`
      });
      return created;
    },

    exportRows(rows, filename, sheetName = 'Data') {
      if (typeof XLSX === 'undefined') throw new Error('SheetJS library not loaded');
      const ws = XLSX.utils.json_to_sheet(rows || []);
      const wb = XLSX.utils.book_new();
      XLSX.utils.book_append_sheet(wb, ws, sheetName.slice(0, 31));
      const out = XLSX.write(wb, { bookType: 'xlsx', type: 'array' });
      const blob = new Blob([out], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' });
      Balsons.Utils.downloadBlob(blob, filename.endsWith('.xlsx') ? filename : `${filename}.xlsx`);
      Balsons.Services.Audit.log({
        module: 'reports',
        action: 'export',
        detail: `Exported Excel: ${filename}`
      });
    },

    _moduleForStore(store) {
      const map = {
        leads: 'leads', tenders: 'leads', clients: 'clients', vendors: 'clients',
        projects: 'projects', contracts: 'projects', boq: 'projects',
        siteReports: 'site', progress: 'site',
        equipment: 'equipment', equipmentAllocations: 'equipment',
        employees: 'manpower', attendance: 'manpower', payroll: 'manpower',
        expenses: 'expenses', raBills: 'commercial', invoices: 'commercial',
        claims: 'commercial', variations: 'commercial',
        payments: 'finance', advances: 'finance', cashBooks: 'finance',
        rfqs: 'procurement', purchaseOrders: 'procurement', grns: 'procurement',
        inventory: 'stores', stockMovements: 'stores',
        shipments: 'logistics', jsas: 'safety', incidents: 'safety',
        inspections: 'safety', documents: 'documents', maintenanceJobs: 'maintenance',
        users: 'admin', audit: 'admin'
      };
      return map[store] || 'reports';
    }
  };

  global.Balsons.Services = global.Balsons.Services || {};
  global.Balsons.Services.Excel = ExcelService;
})(window);
