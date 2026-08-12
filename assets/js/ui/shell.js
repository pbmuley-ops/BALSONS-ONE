/**
 * BALSONS ONE — Application Shell (Login, Sidebar, Topbar)
 */
(function (global) {
  'use strict';

  const Shell = {
    showLogin() {
      document.getElementById('app-shell').hidden = true;
      document.getElementById('login-screen').hidden = false;
    },

    showApp() {
      document.getElementById('login-screen').hidden = true;
      document.getElementById('app-shell').hidden = false;
      this.renderSidebar();
      this.renderUser();
      this.updateDemoBanner();
      this.refreshNotifications();
    },

    renderSidebar() {
      const nav = document.getElementById('sidebar-nav');
      const modules = Balsons.Services.RBAC.accessibleModules();
      const groups = Balsons.State.config?.groups || Balsons.State.moduleGroups || {};
      // module groups from modules.config
      const grouped = {};
      modules.forEach((m) => {
        const g = m.group || 'core';
        (grouped[g] = grouped[g] || []).push(m);
      });

      const groupNames = (Balsons.State._groupNames) || {
        core: 'Core', commercial: 'Commercial', execution: 'Execution',
        resources: 'Resources', finance: 'Finance', supply: 'Supply Chain',
        compliance: 'Compliance', system: 'System'
      };

      nav.innerHTML = Object.entries(grouped).map(([g, items]) => `
        <div class="nav-group">
          <div class="nav-group-label">${Balsons.Utils.escapeHtml(groupNames[g] || g)}</div>
          ${items.map((m) => `
            <a href="#/${m.route}" class="nav-link ${Balsons.State.currentRoute === m.route ? 'active' : ''}" data-route="${m.route}">
              <span class="nav-icon" data-icon="${m.icon}"></span>
              <span>${Balsons.Utils.escapeHtml(m.name)}</span>
            </a>
          `).join('')}
        </div>
      `).join('');

      this.paintIcons();
    },

    highlightNav(route) {
      document.querySelectorAll('.nav-link').forEach((a) => {
        a.classList.toggle('active', a.dataset.route === route);
      });
    },

    renderUser() {
      const u = Balsons.State.user;
      const el = document.getElementById('user-chip');
      if (!u || !el) return;
      el.innerHTML = `
        <div class="user-avatar">${Balsons.Utils.escapeHtml((u.name || u.username).slice(0, 1).toUpperCase())}</div>
        <div class="user-meta">
          <strong>${Balsons.Utils.escapeHtml(u.name)}</strong>
          <span>${Balsons.Utils.escapeHtml(Balsons.Services.RBAC.roleName(u.role))}</span>
        </div>`;
    },

    updateDemoBanner() {
      const banner = document.getElementById('demo-banner');
      if (!banner) return;
      banner.hidden = !Balsons.State.demoMode;
    },

    async refreshNotifications() {
      const badge = document.getElementById('notif-count');
      try {
        const unread = await Balsons.Services.Notifications.listUnread();
        if (badge) {
          badge.textContent = unread.length ? String(unread.length) : '';
          badge.hidden = !unread.length;
        }
      } catch (_) {
        if (badge) badge.hidden = true;
      }
    },

    paintIcons() {
      const map = {
        gauge: '◈', target: '◎', building: '▣', briefcase: '❐', hardhat: '⚒',
        crane: '起重机', users: '☰', wallet: '₹', 'file-invoice': '▤', bank: '🏦',
        cart: '🛒', box: '▦', truck: '🚚', shield: '⛨', folder: '📁',
        wrench: '🔧', chart: '▦', settings: '⚙'
      };
      // Prefer simple geometric icons over emoji for industrial look
      const geo = {
        gauge: '◆', target: '◎', building: '▣', briefcase: '▢', hardhat: '▲',
        crane: '⛏', users: '☰', wallet: '₹', 'file-invoice': '▤', bank: '◈',
        cart: '⊕', box: '▦', truck: '⇨', shield: '⬡', folder: '📁',
        wrench: '⚒', chart: '▥', settings: '⚙'
      };
      document.querySelectorAll('.nav-icon').forEach((el) => {
        el.textContent = geo[el.dataset.icon] || '•';
      });
    },

    bindChrome() {
      document.getElementById('btn-theme')?.addEventListener('click', () => {
        Balsons.State.toggleTheme();
      });

      document.getElementById('btn-logout')?.addEventListener('click', async () => {
        await Balsons.Services.Auth.logout();
        this.showLogin();
      });

      document.getElementById('btn-sidebar-toggle')?.addEventListener('click', () => {
        document.getElementById('app-shell')?.classList.toggle('sidebar-collapsed');
      });

      document.getElementById('btn-mobile-nav')?.addEventListener('click', () => {
        document.getElementById('app-shell')?.classList.toggle('sidebar-open');
      });

      const search = document.getElementById('global-search');
      const results = document.getElementById('search-results');
      search?.addEventListener('input', Balsons.Utils.debounce(async (e) => {
        const q = e.target.value;
        if (!q.trim()) {
          results.hidden = true;
          results.innerHTML = '';
          return;
        }
        const hits = await Balsons.Services.Search.global(q);
        results.hidden = false;
        results.innerHTML = hits.length ? hits.map((h) => `
          <button type="button" class="search-item" data-route="${h.module}">
            <strong>${Balsons.Utils.escapeHtml(h.title)}</strong>
            <span>${Balsons.Utils.escapeHtml(h.module)} ${h.subtitle ? '· ' + Balsons.Utils.escapeHtml(h.subtitle) : ''}</span>
          </button>
        `).join('') : `<div class="search-empty">No results</div>`;
        results.querySelectorAll('.search-item').forEach((btn) => {
          btn.addEventListener('click', () => {
            results.hidden = true;
            search.value = '';
            Balsons.Router.navigate(btn.dataset.route);
          });
        });
      }, 200));

      document.addEventListener('click', (e) => {
        if (!e.target.closest('.global-search-wrap')) {
          if (results) results.hidden = true;
        }
      });

      document.getElementById('btn-notifications')?.addEventListener('click', async () => {
        const panel = document.getElementById('notif-panel');
        panel.hidden = !panel.hidden;
        if (!panel.hidden) {
          const items = await Balsons.Services.Notifications.listAll(30);
          panel.innerHTML = `
            <div class="notif-head">
              <strong>Notifications</strong>
              <button type="button" class="btn btn-ghost btn-xs" id="btn-notif-read">Mark all read</button>
            </div>
            ${items.length ? items.map((n) => `
              <div class="notif-item ${n.read ? '' : 'unread'}">
                <strong>${Balsons.Utils.escapeHtml(n.title)}</strong>
                <p>${Balsons.Utils.escapeHtml(n.body || '')}</p>
                <span>${Balsons.Utils.formatDateTime(n.createdAt)}</span>
              </div>
            `).join('') : '<div class="search-empty">No notifications</div>'}
          `;
          document.getElementById('btn-notif-read')?.addEventListener('click', async () => {
            await Balsons.Services.Notifications.markAllRead();
            await this.refreshNotifications();
            panel.hidden = true;
          });
        }
      });

      document.getElementById('login-form')?.addEventListener('submit', async (e) => {
        e.preventDefault();
        const username = document.getElementById('login-username').value;
        const password = document.getElementById('login-password').value;
        const errEl = document.getElementById('login-error');
        errEl.textContent = '';
        try {
          await Balsons.Services.Auth.login(username, password);
          this.showApp();
          // Auto-load demo if empty projects
          const projects = await Balsons.Repository.list('projects');
          if (!projects.length && Balsons.Services.RBAC.can('admin', 'admin')) {
            await Balsons.Services.Demo.load();
            this.updateDemoBanner();
            Balsons.UI.toast('Demo data loaded for first run', 'ok');
          } else if (await Balsons.Services.Demo.isSeeded()) {
            Balsons.State.setDemoMode(true);
            this.updateDemoBanner();
          }
          await Balsons.Router.navigate(Balsons.Router.current() || 'dashboard');
        } catch (err) {
          errEl.textContent = err.message;
        }
      });

      Balsons.EventBus.on('route:change', (route) => this.highlightNav(route));
      Balsons.EventBus.on('demo:change', () => this.updateDemoBanner());
      Balsons.EventBus.on('notify', () => this.refreshNotifications());
    }
  };

  global.Balsons.Shell = Shell;
})(window);
