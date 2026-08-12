/**
 * BALSONS ONE — Puppeteer E2E workflow test
 * Tests login, demo load, all modules, calculations, backup, permissions.
 */
const puppeteer = require('puppeteer-core');

const BASE = process.env.BALSONS_URL || 'http://127.0.0.1:8080/';
const CHROME = process.env.CHROME_PATH || '/usr/bin/google-chrome-stable';

async function waitAppReady(page) {
  await page.waitForFunction(() => window.Balsons && Balsons.State && Balsons.State.bootstrapped, { timeout: 15000 });
}

async function login(page, user = 'admin', pass = 'admin123') {
  await page.waitForSelector('#login-form', { timeout: 10000 });
  await page.$eval('#login-username', (el, v) => { el.value = v; }, user);
  await page.$eval('#login-password', (el, v) => { el.value = v; }, pass);
  await page.click('#login-form button[type="submit"]');
  await page.waitForSelector('#app-shell:not([hidden])', { timeout: 20000 });
  await page.waitForSelector('#app-view .page-title, #app-view .kpi-grid', { timeout: 20000 });
}

async function go(page, route) {
  await page.evaluate((r) => Balsons.Router.navigate(r), route);
  await page.waitForFunction((r) => Balsons.State.currentRoute === r, { timeout: 10000 }, route);
  await page.waitForSelector('#app-view .page-title, #app-view .empty-state', { timeout: 10000 });
}

async function main() {
  const results = [];
  const assert = (name, cond, detail = '') => {
    results.push({ name, pass: !!cond, detail });
    console.log(`${cond ? 'PASS' : 'FAIL'} — ${name}${detail ? ' :: ' + detail : ''}`);
  };

  const browser = await puppeteer.launch({
    executablePath: CHROME,
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-dev-shm-usage']
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(20000);

  const errors = [];
  page.on('pageerror', (e) => errors.push(String(e)));
  page.on('console', (msg) => {
    if (msg.type() === 'error') errors.push(msg.text());
  });

  try {
    const t0 = Date.now();
    await page.goto(BASE, { waitUntil: 'networkidle0' });
    await waitAppReady(page);
    const startupMs = Date.now() - t0;
    assert('Startup ≤ 3s', startupMs <= 3000, `${startupMs}ms`);

    await login(page);
    assert('Login success', true);

    // Wait for possible demo auto-load
    await new Promise((r) => setTimeout(r, 1000));

    const demoLoaded = await page.evaluate(async () => {
      const projects = await Balsons.Services.Projects.list();
      if (!projects.length && Balsons.Services.RBAC.can('admin', 'admin')) {
        await Balsons.Services.Demo.load();
      }
      return (await Balsons.Services.Projects.list()).length;
    });
    assert('Demo/projects loaded', demoLoaded > 0, `projects=${demoLoaded}`);

    // Dashboard
    const tDash = Date.now();
    await go(page, 'dashboard');
    assert('Dashboard render', await page.$('.kpi-grid') !== null);
    assert('Dashboard ≤ 2s', Date.now() - tDash <= 2000, `${Date.now() - tDash}ms`);

    const modules = [
      'leads', 'clients', 'projects', 'site', 'equipment', 'manpower',
      'expenses', 'commercial', 'finance', 'procurement', 'stores', 'logistics',
      'safety', 'documents', 'maintenance', 'reports', 'admin'
    ];
    for (const mod of modules) {
      const tNav = Date.now();
      await go(page, mod);
      const hasTitle = await page.$('#app-view .page-title');
      assert(`Module loads: ${mod}`, !!hasTitle, `${Date.now() - tNav}ms`);
    }

    // Full workflow calculations
    const metrics = await page.evaluate(async () => {
      const projects = await Balsons.Services.Projects.list();
      const p = projects.find((x) => x.projectId === 'PRJ-2026-0001') || projects[0];
      const m = await Balsons.Services.Projects.computeMetrics(p);
      return {
        projectId: p.projectId,
        costing: m.costing,
        commercial: m.commercial,
        health: m.health
      };
    });
    assert('Costing budget > 0', metrics.costing.budget > 0, String(metrics.costing.budget));
    assert('Costing has actual', metrics.costing.actual >= 0);
    assert('Costing has forecast', metrics.costing.forecast >= 0);
    assert('Costing variance defined', typeof metrics.costing.variance === 'number');
    assert('Profit/margin defined', typeof metrics.costing.profit === 'number' && typeof metrics.costing.margin === 'number');
    assert('Commercial chain', metrics.commercial.contractValue > 0 && metrics.commercial.billed >= 0);
    assert('Outstanding computed', typeof metrics.commercial.outstanding === 'number');
    assert('Health G/Y/R', ['GREEN', 'YELLOW', 'RED'].includes(metrics.health.health), metrics.health.health);
    assert('Health reasons visible', metrics.health.reasons.length > 0, metrics.health.reasons[0]);

    // Create linked records through workflow
    const workflow = await page.evaluate(async () => {
      const projectId = 'PRJ-2026-0001';
      const exp = await Balsons.Services.Entities.Expenses.create({
        projectId,
        category: 'Misc',
        description: 'E2E workflow expense',
        amount: 12345,
        date: Balsons.Utils.today(),
        status: 'Approved',
        isDemo: false
      });
      const att = await Balsons.Services.Entities.Attendance.create({
        employeeId: 'emp_demo_1',
        projectId,
        date: Balsons.Utils.today(),
        status: 'Present',
        hours: 8
      });
      const inv = await Balsons.Services.Entities.Invoices.create({
        projectId,
        clientId: 'cli_demo_1',
        invoiceNo: `INV-E2E-${Date.now()}`,
        amount: 50000,
        date: Balsons.Utils.today(),
        dueDate: Balsons.Utils.today(),
        status: 'Sent'
      });
      const pay = await Balsons.Services.Entities.Payments.create({
        projectId,
        invoiceId: inv.id,
        type: 'Receipt',
        amount: 25000,
        date: Balsons.Utils.today(),
        status: 'Cleared',
        mode: 'NEFT'
      });
      const doc = await Balsons.Services.Entities.Documents.create({
        projectId,
        name: 'E2E Test Document',
        category: 'Other',
        uploadedAt: Balsons.Utils.now()
      });
      await Balsons.Services.Projects.refreshHealth(projectId);
      const m = await Balsons.Services.Projects.computeMetrics(
        await Balsons.Services.Projects.getByProjectId(projectId)
      );
      return {
        expId: exp.id,
        attId: att.id,
        invId: inv.id,
        payId: pay.id,
        docId: doc.id,
        outstanding: m.commercial.outstanding,
        actual: m.costing.actual
      };
    });
    assert('Workflow expense created', !!workflow.expId);
    assert('Workflow attendance created', !!workflow.attId);
    assert('Workflow invoice+payment', !!workflow.invId && !!workflow.payId);
    assert('Workflow document created', !!workflow.docId);
    assert('Workflow updated actual cost', workflow.actual > 0, String(workflow.actual));

    // Excel export smoke
    const excelOk = await page.evaluate(() => typeof XLSX !== 'undefined' && typeof Balsons.Services.Excel.exportRows === 'function');
    assert('SheetJS available', excelOk);

    // Import preview path
    const importParse = await page.evaluate(() => {
      const wb = XLSX.utils.book_new();
      const ws = XLSX.utils.json_to_sheet([{ title: 'E2E Lead', clientName: 'Test Co', value: 1000, status: 'New' }]);
      XLSX.utils.book_append_sheet(wb, ws, 'Leads');
      const out = XLSX.write(wb, { type: 'array', bookType: 'xlsx' });
      const rows = Balsons.Services.Excel.parseWorkbook(out);
      return rows.length === 1 && rows[0].title === 'E2E Lead';
    });
    assert('Excel import parse', importParse);

    // Global search
    const tSearch = Date.now();
    const searchHits = await page.evaluate(async () => Balsons.Services.Search.global('Jamnagar'));
    assert('Search ≤ 2s', Date.now() - tSearch <= 2000);
    assert('Search finds project', searchHits.length > 0, String(searchHits.length));

    // Backup / restore validation
    const backup = await page.evaluate(async () => {
      const meta = await Balsons.Services.Backup.create('E2E Backup');
      const full = await Balsons.Services.Backup.get(meta.id);
      const validation = await Balsons.Services.Backup.validate(full);
      return { id: meta.id, valid: validation.valid, errors: validation.errors };
    });
    assert('Backup created', !!backup.id);
    assert('Backup checksum valid', backup.valid, (backup.errors || []).join(';'));

    // RBAC viewer cannot admin
    const rbac = await page.evaluate(async () => {
      await Balsons.Services.Auth.logout();
      await Balsons.Services.Auth.login('viewer', 'view123');
      const canAdmin = Balsons.Services.RBAC.can('admin', 'admin');
      const canDash = Balsons.Services.RBAC.can('dashboard', 'read');
      const canCreateProject = Balsons.Services.RBAC.can('projects', 'create');
      return { canAdmin, canDash, canCreateProject };
    });
    assert('Viewer can read dashboard', rbac.canDash);
    assert('Viewer cannot admin', !rbac.canAdmin);
    assert('Viewer cannot create projects', !rbac.canCreateProject);

    // Audit trail exists
    await page.evaluate(async () => {
      await Balsons.Services.Auth.logout();
      await Balsons.Services.Auth.login('admin', 'admin123');
    });
    const auditCount = await page.evaluate(async () => (await Balsons.Services.Audit.list({ limit: 500 })).length);
    assert('Audit trail entries', auditCount > 0, String(auditCount));

    // Built-in tests
    const builtIn = await page.evaluate(async () => Balsons.Tests.runAll());
    assert('Built-in test suite', builtIn.failed.length === 0, JSON.stringify(builtIn.failed));

    assert('No critical page errors', errors.filter((e) => !/favicon|Font|css2/i.test(e)).length === 0, errors.slice(0, 3).join(' | '));

  } catch (err) {
    assert('E2E runner', false, err.stack || err.message);
  } finally {
    await browser.close();
  }

  const failed = results.filter((r) => !r.pass);
  const summary = { total: results.length, passed: results.length - failed.length, failed };
  const fs = require('fs');
  fs.mkdirSync('/workspace/reports', { recursive: true });
  fs.writeFileSync('/workspace/reports/e2e-results.json', JSON.stringify({ summary, results }, null, 2));
  console.log('\nSUMMARY', summary);
  if (failed.length) process.exit(1);
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
