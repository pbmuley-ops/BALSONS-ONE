/**
 * BALSONS ONE — Utilities
 */
(function (global) {
  'use strict';

  const Utils = {
    uid(prefix = 'id') {
      const t = Date.now().toString(36);
      const r = Math.random().toString(36).slice(2, 10);
      return `${prefix}_${t}_${r}`;
    },

    projectId(seq) {
      const y = new Date().getFullYear();
      return `PRJ-${y}-${String(seq).padStart(4, '0')}`;
    },

    now() {
      return new Date().toISOString();
    },

    today() {
      return new Date().toISOString().slice(0, 10);
    },

    formatDate(value) {
      if (!value) return '—';
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return String(value);
      return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
    },

    formatDateTime(value) {
      if (!value) return '—';
      const d = new Date(value);
      if (Number.isNaN(d.getTime())) return String(value);
      return d.toLocaleString('en-IN', {
        day: '2-digit', month: 'short', year: 'numeric',
        hour: '2-digit', minute: '2-digit'
      });
    },

    formatMoney(amount, symbol = '₹') {
      const n = Number(amount) || 0;
      return `${symbol}${n.toLocaleString('en-IN', { maximumFractionDigits: 2 })}`;
    },

    formatPct(value, digits = 1) {
      const n = Number(value) || 0;
      return `${n.toFixed(digits)}%`;
    },

    clamp(n, min, max) {
      return Math.min(max, Math.max(min, n));
    },

    deepClone(obj) {
      return JSON.parse(JSON.stringify(obj));
    },

    debounce(fn, wait = 250) {
      let t;
      return function (...args) {
        clearTimeout(t);
        t = setTimeout(() => fn.apply(this, args), wait);
      };
    },

    escapeHtml(str) {
      return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    downloadBlob(blob, filename) {
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    },

    downloadJson(data, filename) {
      const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
      this.downloadBlob(blob, filename);
    },

    readFileAsText(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsText(file);
      });
    },

    readFileAsArrayBuffer(file) {
      return new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = reject;
        reader.readAsArrayBuffer(file);
      });
    },

    async sha256(text) {
      const enc = new TextEncoder().encode(String(text));
      const buf = await crypto.subtle.digest('SHA-256', enc);
      return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, '0')).join('');
    },

    sumBy(arr, keyFn) {
      return (arr || []).reduce((s, item) => s + (Number(keyFn(item)) || 0), 0);
    },

    groupBy(arr, keyFn) {
      return (arr || []).reduce((acc, item) => {
        const k = keyFn(item);
        (acc[k] = acc[k] || []).push(item);
        return acc;
      }, {});
    },

    unique(arr) {
      return [...new Set(arr)];
    },

    sortBy(arr, key, dir = 'asc') {
      const m = dir === 'desc' ? -1 : 1;
      return [...(arr || [])].sort((a, b) => {
        const av = a[key]; const bv = b[key];
        if (av == null && bv == null) return 0;
        if (av == null) return 1;
        if (bv == null) return -1;
        if (typeof av === 'number' && typeof bv === 'number') return (av - bv) * m;
        return String(av).localeCompare(String(bv), 'en', { numeric: true }) * m;
      });
    },

    filterRows(rows, query, fields) {
      const q = String(query || '').trim().toLowerCase();
      if (!q) return rows;
      return (rows || []).filter((row) =>
        fields.some((f) => String(row[f] ?? '').toLowerCase().includes(q))
      );
    },

    statusClass(status) {
      const s = String(status || '').toLowerCase();
      if (['active', 'approved', 'paid', 'completed', 'green', 'open', 'awarded', 'received'].includes(s)) return 'ok';
      if (['pending', 'draft', 'in-progress', 'yellow', 'submitted', 'partial'].includes(s)) return 'warn';
      if (['rejected', 'cancelled', 'overdue', 'red', 'critical', 'closed-loss'].includes(s)) return 'danger';
      return 'muted';
    },

    healthBadge(health) {
      const h = String(health || 'UNKNOWN').toUpperCase();
      const cls = h === 'GREEN' ? 'ok' : h === 'YELLOW' ? 'warn' : h === 'RED' ? 'danger' : 'muted';
      return `<span class="badge badge-${cls}">${h}</span>`;
    },

    parseNumber(v) {
      if (v == null || v === '') return 0;
      if (typeof v === 'number') return v;
      return Number(String(v).replace(/,/g, '')) || 0;
    },

    yesNo(v) {
      return v ? 'Yes' : 'No';
    }
  };

  global.Balsons = global.Balsons || {};
  global.Balsons.Utils = Utils;
})(window);
