/**
 * BALSONS ONE — Demo Mode Service
 * Realistic demo data clearly separated from real operational data.
 */
(function (global) {
  'use strict';

  const DemoService = {
    FLAG: 'demoSeeded',

    async isSeeded() {
      return !!(await Balsons.Repository.getSetting(this.FLAG));
    },

    async load() {
      Balsons.Services.RBAC.assert('admin', 'admin');
      const already = await this.isSeeded();
      if (already) {
        Balsons.State.setDemoMode(true);
        return { skipped: true };
      }
      await this._seed();
      await Balsons.Repository.setSetting(this.FLAG, true);
      await Balsons.Repository.setSetting('dataMode', 'demo');
      Balsons.State.setDemoMode(true);
      await Balsons.Services.Projects.refreshAllHealth();
      await Balsons.Services.Audit.log({
        module: 'admin',
        action: 'demo_load',
        detail: 'Loaded BALSONS ONE demo dataset'
      });
      await Balsons.Services.Notifications.push({
        title: 'Demo Mode Active',
        body: 'Realistic sample data loaded. Use Admin → Clear Demo to remove.',
        module: 'admin',
        level: 'info'
      });
      return { skipped: false };
    },

    async clear() {
      Balsons.Services.RBAC.assert('admin', 'admin');
      await Balsons.Database.wipeBusinessData(true);
      await Balsons.Repository.setSetting(this.FLAG, false);
      await Balsons.Repository.setSetting('dataMode', 'live');
      Balsons.State.setDemoMode(false);
      await Balsons.Services.Audit.log({
        module: 'admin',
        action: 'demo_clear',
        detail: 'Cleared demo data; live mode restored'
      });
      return true;
    },

    async _seed() {
      const U = Balsons.Utils;
      const R = Balsons.Repository;

      // Clients
      const clients = [
        { id: 'cli_demo_1', name: 'Reliance Industries Ltd', type: 'Client', city: 'Jamnagar', state: 'Gujarat', gstin: '24AABCR1718E1Z2', contact: 'Ravi Mehta', phone: '9876500001', email: 'ravi.mehta@ril.example', status: 'Active', isDemo: true },
        { id: 'cli_demo_2', name: 'NTPC Limited', type: 'Client', city: 'Noida', state: 'UP', gstin: '09AABCN2419P1Z3', contact: 'Suresh Nair', phone: '9876500002', email: 'suresh.nair@ntpc.example', status: 'Active', isDemo: true },
        { id: 'cli_demo_3', name: 'Larsen & Toubro', type: 'Client', city: 'Mumbai', state: 'Maharashtra', gstin: '27AAACL0140P1Z1', contact: 'Anita Desai', phone: '9876500003', email: 'anita.desai@lnt.example', status: 'Active', isDemo: true },
        { id: 'cli_demo_4', name: 'Adani Ports', type: 'Client', city: 'Mundra', state: 'Gujarat', gstin: '24AABCA1234A1Z5', contact: 'Karan Shah', phone: '9876500004', email: 'karan.shah@adani.example', status: 'Active', isDemo: true }
      ];
      await R.bulkCreate('clients', clients.map((c) => ({ ...c, createdAt: U.now(), updatedAt: U.now() })));

      const vendors = [
        { id: 'ven_demo_1', name: 'Bharat Trailer Services', type: 'Vendor', category: 'Transport', city: 'Ahmedabad', gstin: '24AABBT1111B1Z8', status: 'Active', isDemo: true },
        { id: 'ven_demo_2', name: 'SteelFab India', type: 'Vendor', category: 'Fabrication', city: 'Pune', gstin: '27AABCS2222C1Z9', status: 'Active', isDemo: true },
        { id: 'ven_demo_3', name: 'Hydraulix Spares Co', type: 'Vendor', category: 'Spares', city: 'Chennai', gstin: '33AABCH3333D1Z0', status: 'Active', isDemo: true },
        { id: 'ven_demo_4', name: 'SafeLift Rigging', type: 'Vendor', category: 'Rigging', city: 'Vadodara', gstin: '24AABSR4444E1Z1', status: 'Active', isDemo: true }
      ];
      await R.bulkCreate('vendors', vendors.map((v) => ({ ...v, createdAt: U.now(), updatedAt: U.now() })));

      // Leads & Tenders
      const leads = [
        { id: 'led_demo_1', title: 'ODC Reactor Move — Jamnagar', clientName: 'Reliance Industries Ltd', clientId: 'cli_demo_1', value: 18500000, status: 'Won', ownerId: 'commercial', probability: 100, source: 'Jamnagar', notes: 'Awarded — linked to PRJ-2026-0001', isDemo: true },
        { id: 'led_demo_2', title: 'Turbine Stator Shift — NTPC', clientName: 'NTPC Limited', clientId: 'cli_demo_2', value: 9200000, status: 'Negotiation', ownerId: 'commercial', probability: 70, source: 'Sipat', notes: 'Technical bid under review', isDemo: true },
        { id: 'led_demo_3', title: 'Jetty Crane Erection — Mundra', clientName: 'Adani Ports', clientId: 'cli_demo_4', value: 15400000, status: 'Proposal', ownerId: 'commercial', probability: 55, source: 'Mundra', isDemo: true },
        { id: 'led_demo_4', title: 'Transformer Haulage Package', clientName: 'Larsen & Toubro', clientId: 'cli_demo_3', value: 6100000, status: 'Qualified', ownerId: 'commercial', probability: 40, source: 'Hazira', isDemo: true }
      ];
      await R.bulkCreate('leads', leads.map((l) => ({ ...l, createdAt: U.now(), updatedAt: U.now() })));

      const tenders = [
        { id: 'tnd_demo_1', leadId: 'led_demo_1', title: 'RIL Reactor ODC Tender', dueDate: '2025-11-15', bidValue: 18500000, status: 'Awarded', projectId: 'PRJ-2026-0001', isDemo: true },
        { id: 'tnd_demo_2', leadId: 'led_demo_2', title: 'NTPC Stator Relocation', dueDate: '2026-03-20', bidValue: 9200000, status: 'Under Review', projectId: null, isDemo: true },
        { id: 'tnd_demo_3', leadId: 'led_demo_3', title: 'Mundra Crane Erection Bid', dueDate: '2026-04-10', bidValue: 15400000, status: 'Submitted', projectId: null, isDemo: true }
      ];
      await R.bulkCreate('tenders', tenders.map((t) => ({ ...t, createdAt: U.now(), updatedAt: U.now() })));

      // Projects
      await R.setSetting('projectSeq', 3);
      const projects = [
        {
          id: 'prj_demo_1', projectId: 'PRJ-2026-0001', name: 'Jamnagar Reactor ODC Move',
          clientId: 'cli_demo_1', clientName: 'Reliance Industries Ltd', location: 'Jamnagar, Gujarat',
          status: 'Active', budget: 16000000, contractValue: 18500000, progressPct: 62, plannedProgressPct: 65,
          startDate: '2026-01-10', endDate: '2026-06-30', pmId: 'pm', health: 'GREEN', isDemo: true
        },
        {
          id: 'prj_demo_2', projectId: 'PRJ-2026-0002', name: 'Sipat Turbine Hall Shift',
          clientId: 'cli_demo_2', clientName: 'NTPC Limited', location: 'Sipat, Chhattisgarh',
          status: 'Active', budget: 7800000, contractValue: 8500000, progressPct: 28, plannedProgressPct: 40,
          startDate: '2026-02-01', endDate: '2026-08-15', pmId: 'pm', health: 'YELLOW', isDemo: true
        },
        {
          id: 'prj_demo_3', projectId: 'PRJ-2026-0003', name: 'Hazira Transformer Haul',
          clientId: 'cli_demo_3', clientName: 'Larsen & Toubro', location: 'Hazira, Gujarat',
          status: 'Planning', budget: 5200000, contractValue: 5800000, progressPct: 8, plannedProgressPct: 10,
          startDate: '2026-03-01', endDate: '2026-07-31', pmId: 'pm', health: 'GREEN', isDemo: true
        }
      ];
      await R.bulkCreate('projects', projects.map((p) => ({ ...p, createdAt: U.now(), updatedAt: U.now() })));

      const contracts = [
        { id: 'cnt_demo_1', projectId: 'PRJ-2026-0001', clientId: 'cli_demo_1', contractNo: 'CNT-2026-0001', value: 18500000, startDate: '2026-01-10', endDate: '2026-06-30', status: 'Active', retentionPct: 5, isDemo: true },
        { id: 'cnt_demo_2', projectId: 'PRJ-2026-0002', clientId: 'cli_demo_2', contractNo: 'CNT-2026-0002', value: 8500000, startDate: '2026-02-01', endDate: '2026-08-15', status: 'Active', retentionPct: 5, isDemo: true },
        { id: 'cnt_demo_3', projectId: 'PRJ-2026-0003', clientId: 'cli_demo_3', contractNo: 'CNT-2026-0003', value: 5800000, startDate: '2026-03-01', endDate: '2026-07-31', status: 'Draft', retentionPct: 5, isDemo: true }
      ];
      await R.bulkCreate('contracts', contracts.map((c) => ({ ...c, createdAt: U.now(), updatedAt: U.now() })));

      const boq = [
        { id: 'boq_demo_1', projectId: 'PRJ-2026-0001', contractId: 'cnt_demo_1', itemCode: 'HL-01', description: 'Hydraulic Gantry Lift Package', qty: 1, unit: 'LS', rate: 4500000, amount: 4500000, isDemo: true },
        { id: 'boq_demo_2', projectId: 'PRJ-2026-0001', contractId: 'cnt_demo_1', itemCode: 'TR-01', description: 'ODC Trailer Convoy 20-axle', qty: 2, unit: 'Trip', rate: 2800000, amount: 5600000, isDemo: true },
        { id: 'boq_demo_3', projectId: 'PRJ-2026-0001', contractId: 'cnt_demo_1', itemCode: 'RG-01', description: 'Rigging & Lashing', qty: 1, unit: 'LS', rate: 2200000, amount: 2200000, isDemo: true },
        { id: 'boq_demo_4', projectId: 'PRJ-2026-0001', contractId: 'cnt_demo_1', itemCode: 'EN-01', description: 'Engineering & Route Survey', qty: 1, unit: 'LS', rate: 1200000, amount: 1200000, isDemo: true },
        { id: 'boq_demo_5', projectId: 'PRJ-2026-0002', contractId: 'cnt_demo_2', itemCode: 'HL-02', description: 'Stator Lift & Skid', qty: 1, unit: 'LS', rate: 3800000, amount: 3800000, isDemo: true },
        { id: 'boq_demo_6', projectId: 'PRJ-2026-0002', contractId: 'cnt_demo_2', itemCode: 'TR-02', description: 'Multi-axle Transport', qty: 1, unit: 'LS', rate: 2500000, amount: 2500000, isDemo: true }
      ];
      await R.bulkCreate('boq', boq.map((b) => ({ ...b, createdAt: U.now(), updatedAt: U.now() })));

      // Equipment
      const equipment = [
        { id: 'eqp_demo_1', code: 'CRN-500', name: '500T Crawler Crane', category: 'Crane', status: 'Allocated', capacity: '500T', projectId: 'PRJ-2026-0001', isDemo: true },
        { id: 'eqp_demo_2', code: 'HYD-GAN-01', name: 'Hydraulic Gantry 800T', category: 'Gantry', status: 'Allocated', capacity: '800T', projectId: 'PRJ-2026-0001', isDemo: true },
        { id: 'eqp_demo_3', code: 'TRL-20AX', name: '20-Axle Modular Trailer', category: 'Trailer', status: 'Allocated', capacity: '400T', projectId: 'PRJ-2026-0001', isDemo: true },
        { id: 'eqp_demo_4', code: 'CRN-250', name: '250T Mobile Crane', category: 'Crane', status: 'Available', capacity: '250T', projectId: null, isDemo: true },
        { id: 'eqp_demo_5', code: 'TRL-12AX', name: '12-Axle Trailer', category: 'Trailer', status: 'Allocated', capacity: '200T', projectId: 'PRJ-2026-0002', isDemo: true },
        { id: 'eqp_demo_6', code: 'FORK-10', name: '10T Forklift', category: 'Material Handling', status: 'Maintenance', capacity: '10T', projectId: null, isDemo: true }
      ];
      await R.bulkCreate('equipment', equipment.map((e) => ({ ...e, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('equipmentAllocations', [
        { id: 'eal_demo_1', equipmentId: 'eqp_demo_1', projectId: 'PRJ-2026-0001', fromDate: '2026-01-10', toDate: '2026-06-30', status: 'Active', committedCost: 1800000, isDemo: true },
        { id: 'eal_demo_2', equipmentId: 'eqp_demo_2', projectId: 'PRJ-2026-0001', fromDate: '2026-01-15', toDate: '2026-05-31', status: 'Active', committedCost: 2200000, isDemo: true },
        { id: 'eal_demo_3', equipmentId: 'eqp_demo_5', projectId: 'PRJ-2026-0002', fromDate: '2026-02-01', toDate: '2026-07-31', status: 'Active', committedCost: 900000, isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Employees
      const employees = [
        { id: 'emp_demo_1', empCode: 'E1001', name: 'Rajesh Kumar', department: 'Operations', designation: 'Site Engineer', projectId: 'PRJ-2026-0001', status: 'Active', dailyRate: 3500, isDemo: true },
        { id: 'emp_demo_2', empCode: 'E1002', name: 'Imran Sheikh', department: 'Operations', designation: 'Crane Operator', projectId: 'PRJ-2026-0001', status: 'Active', dailyRate: 4200, isDemo: true },
        { id: 'emp_demo_3', empCode: 'E1003', name: 'Sanjay Patil', department: 'Transport', designation: 'Trailer Operator', projectId: 'PRJ-2026-0001', status: 'Active', dailyRate: 3800, isDemo: true },
        { id: 'emp_demo_4', empCode: 'E1004', name: 'Deepak Yadav', department: 'Safety', designation: 'Safety Supervisor', projectId: 'PRJ-2026-0001', status: 'Active', dailyRate: 3200, isDemo: true },
        { id: 'emp_demo_5', empCode: 'E1005', name: 'Vikram Singh', department: 'Operations', designation: 'Rigger Foreman', projectId: 'PRJ-2026-0002', status: 'Active', dailyRate: 3000, isDemo: true },
        { id: 'emp_demo_6', empCode: 'E1006', name: 'Priya Nair', department: 'HR', designation: 'HR Executive', projectId: null, status: 'Active', dailyRate: 2800, isDemo: true },
        { id: 'emp_demo_7', empCode: 'E1007', name: 'Amit Joshi', department: 'Stores', designation: 'Store Keeper', projectId: 'PRJ-2026-0001', status: 'Active', dailyRate: 2500, isDemo: true },
        { id: 'emp_demo_8', empCode: 'E1008', name: 'Mohammed Ali', department: 'Operations', designation: 'Supervisor', projectId: 'PRJ-2026-0002', status: 'Active', dailyRate: 3100, isDemo: true }
      ];
      await R.bulkCreate('employees', employees.map((e) => ({ ...e, createdAt: U.now(), updatedAt: U.now() })));

      const today = U.today();
      const attendance = [];
      employees.filter((e) => e.projectId).forEach((e, i) => {
        attendance.push({
          id: `att_demo_${i + 1}`, employeeId: e.id, projectId: e.projectId, date: today,
          status: i % 7 === 0 ? 'Leave' : 'Present', hours: i % 7 === 0 ? 0 : 8, isDemo: true,
          createdAt: U.now(), updatedAt: U.now()
        });
      });
      await R.bulkCreate('attendance', attendance);

      await R.bulkCreate('payroll', [
        { id: 'pay_demo_1', employeeId: 'emp_demo_1', projectId: 'PRJ-2026-0001', period: '2026-02', days: 24, gross: 84000, deductions: 4000, net: 80000, status: 'Paid', isDemo: true },
        { id: 'pay_demo_2', employeeId: 'emp_demo_2', projectId: 'PRJ-2026-0001', period: '2026-02', days: 26, gross: 109200, deductions: 5200, net: 104000, status: 'Paid', isDemo: true },
        { id: 'pay_demo_3', employeeId: 'emp_demo_5', projectId: 'PRJ-2026-0002', period: '2026-02', days: 22, gross: 66000, deductions: 3000, net: 63000, status: 'Approved', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Site reports & progress
      await R.bulkCreate('siteReports', [
        { id: 'sdr_demo_1', projectId: 'PRJ-2026-0001', date: '2026-03-01', weather: 'Clear', manpowerCount: 28, equipmentCount: 4, progressPct: 58, workDone: 'Completed axle configuration and trial lift', issues: 'None', status: 'Submitted', createdBy: 'site', isDemo: true },
        { id: 'sdr_demo_2', projectId: 'PRJ-2026-0001', date: '2026-03-05', weather: 'Windy', manpowerCount: 30, equipmentCount: 5, progressPct: 62, workDone: 'Reactor lifted onto SPMT; convoy ready', issues: 'Wind delay 2 hrs', status: 'Approved', createdBy: 'site', isDemo: true },
        { id: 'sdr_demo_3', projectId: 'PRJ-2026-0002', date: '2026-03-04', weather: 'Clear', manpowerCount: 18, equipmentCount: 2, progressPct: 28, workDone: 'Foundation skid pads installed', issues: 'Client drawing revision pending', status: 'Submitted', createdBy: 'site', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('progress', [
        { id: 'prg_demo_1', projectId: 'PRJ-2026-0001', boqId: 'boq_demo_1', date: '2026-03-05', qtyDone: 0.7, earnedValue: 3150000, remarks: 'Gantry package 70%', isDemo: true },
        { id: 'prg_demo_2', projectId: 'PRJ-2026-0001', boqId: 'boq_demo_2', date: '2026-03-05', qtyDone: 1, earnedValue: 2800000, remarks: 'First convoy complete', isDemo: true },
        { id: 'prg_demo_3', projectId: 'PRJ-2026-0002', boqId: 'boq_demo_5', date: '2026-03-04', qtyDone: 0.3, earnedValue: 1140000, remarks: 'Lift prep ongoing', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Expenses
      await R.bulkCreate('expenses', [
        { id: 'exp_demo_1', projectId: 'PRJ-2026-0001', category: 'Fuel', description: 'HSD for SPMT convoy', amount: 420000, date: '2026-02-20', status: 'Approved', isDemo: true },
        { id: 'exp_demo_2', projectId: 'PRJ-2026-0001', category: 'Consumables', description: 'Wire ropes & shackles', amount: 185000, date: '2026-02-22', status: 'Approved', isDemo: true },
        { id: 'exp_demo_3', projectId: 'PRJ-2026-0001', category: 'Camp', description: 'Site camp boarding', amount: 96000, date: '2026-02-28', status: 'Approved', isDemo: true },
        { id: 'exp_demo_4', projectId: 'PRJ-2026-0002', category: 'Travel', description: 'Mobilization travel', amount: 78000, date: '2026-02-10', status: 'Approved', isDemo: true },
        { id: 'exp_demo_5', projectId: 'PRJ-2026-0002', category: 'Fuel', description: 'Crane diesel', amount: 145000, date: '2026-02-25', status: 'Pending', isDemo: true },
        { id: 'exp_demo_6', projectId: 'PRJ-2026-0001', category: 'Subcontract', description: 'Local labour gang', amount: 310000, date: '2026-03-01', status: 'Approved', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Procurement
      await R.bulkCreate('rfqs', [
        { id: 'rfq_demo_1', projectId: 'PRJ-2026-0001', vendorId: 'ven_demo_3', title: 'Hydraulic power pack spares', status: 'Quoted', amount: 250000, isDemo: true },
        { id: 'rfq_demo_2', projectId: 'PRJ-2026-0002', vendorId: 'ven_demo_4', title: 'Lifting beams & spreaders', status: 'Open', amount: 480000, isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('purchaseOrders', [
        { id: 'po_demo_1', projectId: 'PRJ-2026-0001', vendorId: 'ven_demo_3', poNo: 'PO-2026-0001', amount: 245000, status: 'Received', date: '2026-02-05', isDemo: true },
        { id: 'po_demo_2', projectId: 'PRJ-2026-0001', vendorId: 'ven_demo_4', poNo: 'PO-2026-0002', amount: 560000, status: 'Ordered', date: '2026-02-18', isDemo: true },
        { id: 'po_demo_3', projectId: 'PRJ-2026-0002', vendorId: 'ven_demo_2', poNo: 'PO-2026-0003', amount: 390000, status: 'Approved', date: '2026-02-22', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('grns', [
        { id: 'grn_demo_1', projectId: 'PRJ-2026-0001', poId: 'po_demo_1', grnNo: 'GRN-2026-0001', amount: 245000, status: 'Accepted', date: '2026-02-12', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Stores
      await R.bulkCreate('inventory', [
        { id: 'invt_demo_1', sku: 'WR-36', name: 'Wire Rope 36mm', category: 'Rigging', qty: 12, unit: 'Drum', warehouse: 'Jamnagar Yard', projectId: 'PRJ-2026-0001', reorderLevel: 4, isDemo: true },
        { id: 'invt_demo_2', sku: 'SH-50', name: 'Shackle 50T', category: 'Rigging', qty: 18, unit: 'Nos', warehouse: 'Jamnagar Yard', projectId: 'PRJ-2026-0001', reorderLevel: 6, isDemo: true },
        { id: 'invt_demo_3', sku: 'HSD-01', name: 'Diesel Stock', category: 'Fuel', qty: 4200, unit: 'Ltr', warehouse: 'Site Tank', projectId: 'PRJ-2026-0001', reorderLevel: 1000, isDemo: true },
        { id: 'invt_demo_4', sku: 'PPE-KIT', name: 'PPE Kit', category: 'Safety', qty: 40, unit: 'Set', warehouse: 'Central Store', projectId: null, reorderLevel: 15, isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('stockMovements', [
        { id: 'stk_demo_1', sku: 'WR-36', projectId: 'PRJ-2026-0001', type: 'Issue', qty: 2, date: '2026-02-15', remarks: 'Issued to rigging team', isDemo: true },
        { id: 'stk_demo_2', sku: 'HSD-01', projectId: 'PRJ-2026-0001', type: 'Issue', qty: 800, date: '2026-02-20', remarks: 'Convoy fuel', isDemo: true },
        { id: 'stk_demo_3', sku: 'SH-50', projectId: 'PRJ-2026-0001', type: 'Receipt', qty: 6, date: '2026-02-12', remarks: 'GRN-2026-0001', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Logistics
      await R.bulkCreate('shipments', [
        { id: 'shp_demo_1', projectId: 'PRJ-2026-0001', vehicleNo: 'GJ-01-ODC-7788', route: 'Fabrication Yard → Refinery Pad', cargo: 'Reactor R-401', status: 'In Transit', date: '2026-03-05', odC: true, escort: true, isDemo: true },
        { id: 'shp_demo_2', projectId: 'PRJ-2026-0002', vehicleNo: 'CG-04-TR-2211', route: 'Warehouse → Turbine Hall', cargo: 'Stator packing frames', status: 'Delivered', date: '2026-02-28', odC: false, escort: false, isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Commercial
      await R.bulkCreate('raBills', [
        { id: 'rab_demo_1', projectId: 'PRJ-2026-0001', billNo: 'RA-2026-0001', period: '2026-01', amount: 3200000, status: 'Approved', isDemo: true },
        { id: 'rab_demo_2', projectId: 'PRJ-2026-0001', billNo: 'RA-2026-0002', period: '2026-02', amount: 4100000, status: 'Submitted', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('invoices', [
        { id: 'inv_demo_1', projectId: 'PRJ-2026-0001', clientId: 'cli_demo_1', invoiceNo: 'INV-2026-0001', amount: 3200000, status: 'Paid', date: '2026-02-01', dueDate: '2026-03-02', isDemo: true },
        { id: 'inv_demo_2', projectId: 'PRJ-2026-0001', clientId: 'cli_demo_1', invoiceNo: 'INV-2026-0002', amount: 4100000, status: 'Sent', date: '2026-03-01', dueDate: '2026-03-31', isDemo: true },
        { id: 'inv_demo_3', projectId: 'PRJ-2026-0002', clientId: 'cli_demo_2', invoiceNo: 'INV-2026-0003', amount: 1500000, status: 'Sent', date: '2026-03-02', dueDate: '2026-04-01', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('claims', [
        { id: 'clm_demo_1', projectId: 'PRJ-2026-0001', type: 'Idle Charges', amount: 450000, status: 'Under Review', description: 'Client hold during route clearance', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('variations', [
        { id: 'var_demo_1', projectId: 'PRJ-2026-0001', contractId: 'cnt_demo_1', title: 'Additional route survey & police escort', amount: 380000, status: 'Approved', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Finance
      await R.bulkCreate('payments', [
        { id: 'pmt_demo_1', projectId: 'PRJ-2026-0001', invoiceId: 'inv_demo_1', type: 'Receipt', amount: 3200000, date: '2026-02-20', status: 'Cleared', mode: 'NEFT', isDemo: true },
        { id: 'pmt_demo_2', projectId: 'PRJ-2026-0001', invoiceId: null, type: 'Payment', amount: 245000, date: '2026-02-14', status: 'Cleared', mode: 'NEFT', remarks: 'PO-2026-0001 vendor payment', isDemo: true },
        { id: 'pmt_demo_3', projectId: 'PRJ-2026-0002', invoiceId: null, type: 'Advance', amount: 500000, date: '2026-02-05', status: 'Cleared', mode: 'RTGS', remarks: 'Mobilization advance received', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('advances', [
        { id: 'adv_demo_1', projectId: 'PRJ-2026-0001', employeeId: 'emp_demo_2', amount: 15000, status: 'Open', date: '2026-02-10', remarks: 'Site advance', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('cashBooks', [
        { id: 'csh_demo_1', projectId: 'PRJ-2026-0001', date: '2026-03-01', type: 'Out', amount: 25000, description: 'Petty site expenses', isDemo: true },
        { id: 'csh_demo_2', projectId: 'PRJ-2026-0001', date: '2026-03-02', type: 'In', amount: 50000, description: 'Imprest replenishment', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Safety
      await R.bulkCreate('jsas', [
        { id: 'jsa_demo_1', projectId: 'PRJ-2026-0001', title: 'Reactor Lift JSA', date: '2026-03-04', status: 'Approved', hazards: 'Load shift, wind, pinch points', controls: 'Tag lines, exclusion zone, anemometer', isDemo: true },
        { id: 'jsa_demo_2', projectId: 'PRJ-2026-0002', title: 'Skid pad installation JSA', date: '2026-03-01', status: 'Approved', hazards: 'Manual handling', controls: 'PPE, team lift', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('incidents', [
        { id: 'inc_demo_1', projectId: 'PRJ-2026-0002', title: 'Near miss — tag line snag', severity: 'Medium', date: '2026-02-27', status: 'Closed', description: 'Tag line caught on scaffold; no injury', isDemo: true },
        { id: 'inc_demo_2', projectId: 'PRJ-2026-0001', title: 'Minor PPE non-compliance', severity: 'Low', date: '2026-03-02', status: 'Open', description: 'Worker without gloves in laydown', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await R.bulkCreate('inspections', [
        { id: 'isp_demo_1', projectId: 'PRJ-2026-0001', type: 'Crane', date: '2026-03-03', status: 'Passed', findings: 'All certifications valid', isDemo: true },
        { id: 'isp_demo_2', projectId: 'PRJ-2026-0001', type: 'Site Housekeeping', date: '2026-03-05', status: 'Passed', findings: 'Laydown orderly', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Documents
      await R.bulkCreate('documents', [
        { id: 'doc_demo_1', projectId: 'PRJ-2026-0001', name: 'Contract CNT-2026-0001.pdf', category: 'Contract', uploadedAt: U.now(), notes: 'Executed contract copy', isDemo: true },
        { id: 'doc_demo_2', projectId: 'PRJ-2026-0001', name: 'Route Survey Report', category: 'Engineering', uploadedAt: U.now(), notes: 'Police & PWD clearances attached', isDemo: true },
        { id: 'doc_demo_3', projectId: 'PRJ-2026-0001', name: 'Method Statement — Reactor Lift', category: 'Method Statement', uploadedAt: U.now(), isDemo: true },
        { id: 'doc_demo_4', projectId: 'PRJ-2026-0002', name: 'NTPC LOA', category: 'Commercial', uploadedAt: U.now(), isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      // Maintenance
      await R.bulkCreate('maintenanceJobs', [
        { id: 'mnt_demo_1', equipmentId: 'eqp_demo_6', projectId: null, title: 'Forklift hydraulic leak repair', status: 'In Progress', dueDate: '2026-03-10', isDemo: true },
        { id: 'mnt_demo_2', equipmentId: 'eqp_demo_1', projectId: 'PRJ-2026-0001', title: '500T crane weekly inspection', status: 'Completed', dueDate: '2026-03-05', isDemo: true }
      ].map((r) => ({ ...r, createdAt: U.now(), updatedAt: U.now() })));

      await Balsons.Services.Notifications.push({
        title: 'RA Bill Submitted',
        body: 'RA-2026-0002 for PRJ-2026-0001 awaiting approval',
        module: 'commercial',
        level: 'warn'
      });
      await Balsons.Services.Notifications.push({
        title: 'Shipment In Transit',
        body: 'ODC convoy GJ-01-ODC-7788 en route to Refinery Pad',
        module: 'logistics',
        level: 'info'
      });
    }
  };

  global.Balsons.Services = global.Balsons.Services || {};
  global.Balsons.Services.Demo = DemoService;
})(window);
