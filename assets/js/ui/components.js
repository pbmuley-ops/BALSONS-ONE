/**
 * BALSONS ONE — UI Components & Helpers
 */
(function (global) {
  'use strict';

  const UI = {
    toast(message, type = 'info', ms = 3200) {
      const host = document.getElementById('toast-host');
      if (!host) return;
      const el = document.createElement('div');
      el.className = `toast toast-${type}`;
      el.textContent = message;
      host.appendChild(el);
      requestAnimationFrame(() => el.classList.add('show'));
      setTimeout(() => {
        el.classList.remove('show');
        setTimeout(() => el.remove(), 300);
      }, ms);
    },

    confirm(message) {
      return window.confirm(message);
    },

    kpi(items) {
      return `<div class="kpi-grid">${items.map((k) => `
        <div class="kpi-card" style="${k.accent ? `--kpi-accent:${k.accent}` : ''}">
          <div class="kpi-label">${Balsons.Utils.escapeHtml(k.label)}</div>
          <div class="kpi-value">${k.value}</div>
          ${k.hint ? `<div class="kpi-hint">${Balsons.Utils.escapeHtml(k.hint)}</div>` : ''}
        </div>`).join('')}</div>`;
    },

    pageHeader({ title, subtitle, actions = '' }) {
      return `
        <div class="page-header">
          <div>
            <h1 class="page-title">${Balsons.Utils.escapeHtml(title)}</h1>
            ${subtitle ? `<p class="page-subtitle">${subtitle}</p>` : ''}
          </div>
          <div class="page-actions">${actions}</div>
        </div>`;
    },

    toolbar({ searchId = 'mod-search', placeholder = 'Filter…', extra = '' } = {}) {
      return `
        <div class="toolbar">
          <div class="toolbar-left">
            <input type="search" id="${searchId}" class="input" placeholder="${Balsons.Utils.escapeHtml(placeholder)}" />
            ${extra}
          </div>
          <div class="toolbar-right" id="toolbar-actions"></div>
        </div>`;
    },

    table({ columns, rows, rowActions, empty = 'No records found' }) {
      if (!rows.length) {
        return `<div class="empty-state compact"><p>${Balsons.Utils.escapeHtml(empty)}</p></div>`;
      }
      const head = columns.map((c) => `<th>${Balsons.Utils.escapeHtml(c.label)}</th>`).join('') + (rowActions ? '<th></th>' : '');
      const body = rows.map((row) => {
        const cells = columns.map((c) => {
          const raw = typeof c.render === 'function' ? c.render(row) : row[c.key];
          return `<td>${raw == null || raw === '' ? '—' : raw}</td>`;
        }).join('');
        const actions = rowActions ? `<td class="row-actions">${rowActions(row)}</td>` : '';
        return `<tr data-id="${Balsons.Utils.escapeHtml(row.id)}">${cells}${actions}</tr>`;
      }).join('');
      return `<div class="table-wrap"><table class="data-table"><thead><tr>${head}</tr></thead><tbody>${body}</tbody></table></div>`;
    },

    badge(text, cls = 'muted') {
      return `<span class="badge badge-${cls}">${Balsons.Utils.escapeHtml(text)}</span>`;
    },

    tabs(items, activeId) {
      return `<div class="tabs">${items.map((t) => `
        <button type="button" class="tab ${t.id === activeId ? 'active' : ''}" data-tab="${t.id}">${Balsons.Utils.escapeHtml(t.label)}</button>
      `).join('')}</div>`;
    },

    modal({ id = 'app-modal', title, body, footer }) {
      return `
        <div class="modal-backdrop" id="${id}">
          <div class="modal-panel" role="dialog" aria-modal="true">
            <div class="modal-header">
              <h3>${Balsons.Utils.escapeHtml(title)}</h3>
              <button type="button" class="icon-btn" data-close-modal aria-label="Close">×</button>
            </div>
            <div class="modal-body">${body}</div>
            <div class="modal-footer">${footer || ''}</div>
          </div>
        </div>`;
    },

    openModal(html) {
      this.closeModal();
      const host = document.getElementById('modal-host');
      host.innerHTML = html;
      host.querySelectorAll('[data-close-modal]').forEach((btn) => {
        btn.addEventListener('click', () => this.closeModal());
      });
      host.querySelector('.modal-backdrop')?.addEventListener('click', (e) => {
        if (e.target.classList.contains('modal-backdrop')) this.closeModal();
      });
    },

    closeModal() {
      const host = document.getElementById('modal-host');
      if (host) host.innerHTML = '';
    },

    formFields(fields) {
      return fields.map((f) => {
        const id = `f_${f.name}`;
        const val = f.value != null ? Balsons.Utils.escapeHtml(f.value) : '';
        const req = f.required ? 'required' : '';
        let control = '';
        if (f.type === 'select') {
          control = `<select id="${id}" name="${f.name}" class="input" ${req}>
            <option value="">Select…</option>
            ${(f.options || []).map((o) => {
              const v = typeof o === 'object' ? o.value : o;
              const l = typeof o === 'object' ? o.label : o;
              const sel = String(v) === String(f.value) ? 'selected' : '';
              return `<option value="${Balsons.Utils.escapeHtml(v)}" ${sel}>${Balsons.Utils.escapeHtml(l)}</option>`;
            }).join('')}
          </select>`;
        } else if (f.type === 'textarea') {
          control = `<textarea id="${id}" name="${f.name}" class="input" rows="${f.rows || 3}" ${req}>${val}</textarea>`;
        } else {
          control = `<input id="${id}" name="${f.name}" type="${f.type || 'text'}" class="input" value="${val}" ${req} ${f.step ? `step="${f.step}"` : ''} ${f.min != null ? `min="${f.min}"` : ''} />`;
        }
        return `<label class="field"><span>${Balsons.Utils.escapeHtml(f.label)}${f.required ? ' *' : ''}</span>${control}</label>`;
      }).join('');
    },

    readForm(formEl) {
      const data = {};
      formEl.querySelectorAll('[name]').forEach((el) => {
        if (el.type === 'number') data[el.name] = el.value === '' ? null : Number(el.value);
        else data[el.name] = el.value;
      });
      return data;
    },

    btn(label, { id, cls = 'btn', attrs = '' } = {}) {
      return `<button type="button" class="${cls}" ${id ? `id="${id}"` : ''} ${attrs}>${label}</button>`;
    },

    canButtons(module) {
      const rbac = Balsons.Services.RBAC;
      return {
        create: rbac.can(module, 'create'),
        update: rbac.can(module, 'update'),
        delete: rbac.can(module, 'delete'),
        export: rbac.can(module, 'export'),
        import: rbac.can(module, 'import'),
        approve: rbac.can(module, 'approve')
      };
    },

    actionBtns(row, { canEdit, canDelete, extra = '' } = {}) {
      return `
        ${extra}
        ${canEdit ? `<button type="button" class="btn btn-ghost btn-xs" data-edit="${row.id}">Edit</button>` : ''}
        ${canDelete ? `<button type="button" class="btn btn-ghost btn-xs danger" data-del="${row.id}">Delete</button>` : ''}
      `;
    },

    destroyCharts() {
      Object.values(Balsons.State.charts || {}).forEach((c) => {
        try { c.destroy(); } catch (_) { /* ignore */ }
      });
      Balsons.State.charts = {};
    },

    chart(canvasId, config) {
      this.destroyCharts();
      const canvas = document.getElementById(canvasId);
      if (!canvas || typeof Chart === 'undefined') return null;
      const chart = new Chart(canvas, config);
      Balsons.State.charts[canvasId] = chart;
      return chart;
    },

    money(n) {
      return Balsons.Utils.formatMoney(n, Balsons.State.config.currencySymbol || '₹');
    },

    projectSelect(projects, selected, name = 'projectId') {
      return {
        name,
        label: 'Project',
        type: 'select',
        required: true,
        value: selected || '',
        options: projects.map((p) => ({ value: p.projectId, label: `${p.projectId} — ${p.name}` }))
      };
    },

    /**
     * Standard CRUD module renderer
     */
    async renderCrudModule(view, options) {
      const {
        module,
        title,
        subtitle,
        service,
        columns,
        fields,
        searchFields,
        mapExport,
        newDefaults = {},
        tabsHtml = '',
        extraHeader = '',
        beforeRender,
        onAfterSave,
        transform
      } = options;

      Balsons.Services.RBAC.assert(module, 'read');
      const perms = this.canButtons(module);
      let rows = await service.list();
      if (typeof beforeRender === 'function') {
        const maybe = await beforeRender(rows);
        if (maybe) rows = maybe;
      }

      const actions = [
        perms.export ? this.btn('Export Excel', { id: 'btn-export', cls: 'btn btn-ghost' }) : '',
        perms.import ? this.btn('Import Excel', { id: 'btn-import', cls: 'btn btn-ghost' }) : '',
        perms.create ? this.btn('+ Add', { id: 'btn-add', cls: 'btn btn-primary' }) : ''
      ].join('');

      view.innerHTML = `
        ${this.pageHeader({ title, subtitle, actions })}
        ${extraHeader}
        ${tabsHtml}
        ${this.toolbar({ placeholder: `Search ${title}…` })}
        <div id="crud-table"></div>
        <input type="file" id="import-file" accept=".xlsx,.xls,.csv" hidden />
      `;

      const renderTable = (filtered) => {
        document.getElementById('crud-table').innerHTML = this.table({
          columns,
          rows: filtered,
          rowActions: (row) => this.actionBtns(row, { canEdit: perms.update, canDelete: perms.delete })
        });
        bindRowActions();
      };

      const bindRowActions = () => {
        view.querySelectorAll('[data-edit]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            const row = rows.find((r) => r.id === btn.dataset.edit);
            if (row) openForm(row);
          });
        });
        view.querySelectorAll('[data-del]').forEach((btn) => {
          btn.addEventListener('click', async () => {
            if (!this.confirm('Delete this record?')) return;
            try {
              await service.remove(btn.dataset.del);
              this.toast('Deleted', 'ok');
              await Balsons.Router.navigate(module === 'leads' ? 'leads' : Balsons.State.currentRoute);
            } catch (err) {
              this.toast(err.message, 'danger');
            }
          });
        });
      };

      const openForm = async (existing = null) => {
        let fieldDefs = typeof fields === 'function' ? await fields(existing) : fields;
        if (existing) {
          fieldDefs = fieldDefs.map((f) => ({ ...f, value: existing[f.name] ?? f.value ?? '' }));
        } else {
          fieldDefs = fieldDefs.map((f) => ({ ...f, value: newDefaults[f.name] ?? f.value ?? '' }));
        }
        this.openModal(this.modal({
          title: existing ? `Edit ${title}` : `New ${title}`,
          body: `<form id="entity-form" class="form-grid">${this.formFields(fieldDefs)}</form>`,
          footer: `
            <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
            <button type="button" class="btn btn-primary" id="btn-save">Save</button>
          `
        }));
        document.getElementById('btn-save').addEventListener('click', async () => {
          const form = document.getElementById('entity-form');
          let data = this.readForm(form);
          if (typeof transform === 'function') data = transform(data, existing);
          try {
            if (existing) await service.update(existing.id, data);
            else await service.create({ ...newDefaults, ...data });
            if (typeof onAfterSave === 'function') await onAfterSave();
            this.closeModal();
            this.toast('Saved', 'ok');
            await Balsons.Router.navigate(Balsons.State.currentRoute);
          } catch (err) {
            this.toast(err.message, 'danger');
          }
        });
      };

      renderTable(rows);

      document.getElementById('mod-search')?.addEventListener('input', Balsons.Utils.debounce((e) => {
        const filtered = Balsons.Utils.filterRows(rows, e.target.value, searchFields || columns.map((c) => c.key).filter(Boolean));
        renderTable(filtered);
      }, 180));

      document.getElementById('btn-add')?.addEventListener('click', () => openForm(null));
      document.getElementById('btn-export')?.addEventListener('click', () => {
        const data = typeof mapExport === 'function' ? rows.map(mapExport) : rows;
        Balsons.Services.Excel.exportRows(data, `${title.replace(/\s+/g, '_')}_${Balsons.Utils.today()}`);
        this.toast('Excel exported', 'ok');
      });
      document.getElementById('btn-import')?.addEventListener('click', () => document.getElementById('import-file').click());
      document.getElementById('import-file')?.addEventListener('change', async (e) => {
        const file = e.target.files?.[0];
        if (!file) return;
        try {
          const parsed = await Balsons.Services.Excel.importFile(file);
          this.openModal(this.modal({
            title: 'Import Preview',
            body: `<p>${parsed.length} row(s) parsed. Review then commit.</p>
              <div class="table-wrap">${this.table({
                columns: Object.keys(parsed[0] || {}).slice(0, 6).map((k) => ({ key: k, label: k })),
                rows: parsed.slice(0, 20).map((r, i) => ({ ...r, id: String(i) }))
              })}</div>`,
            footer: `
              <button type="button" class="btn btn-ghost" data-close-modal>Cancel</button>
              <button type="button" class="btn btn-primary" id="btn-commit-import">Commit Import</button>
            `
          }));
          document.getElementById('btn-commit-import').addEventListener('click', async () => {
            try {
              await Balsons.Services.Excel.commit(service.store, parsed);
              this.closeModal();
              this.toast(`Imported ${parsed.length} rows`, 'ok');
              await Balsons.Router.navigate(Balsons.State.currentRoute);
            } catch (err) {
              this.toast(err.message, 'danger');
            }
          });
        } catch (err) {
          this.toast(err.message, 'danger');
        }
      });
    }
  };

  global.Balsons.UI = UI;
})(window);
