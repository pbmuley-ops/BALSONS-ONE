/**
 * BALSONS ONE — Backup / Restore Service
 * Data + Configuration + Users + Audit + Application State
 */
(function (global) {
  'use strict';

  const BackupService = {
    async create(label = 'Manual Backup') {
      Balsons.Services.RBAC.assert('admin', 'admin');
      const data = await Balsons.Database.exportAll();
      const payload = {
        id: Balsons.Utils.uid('bak'),
        label,
        type: 'full',
        createdAt: Balsons.Utils.now(),
        createdBy: Balsons.State.user?.username || 'system',
        appVersion: Balsons.State.config.version,
        bedsVersion: Balsons.State.config.bedsVersion,
        demoMode: !!Balsons.State.demoMode,
        checksum: await this._checksum(data),
        counts: Object.fromEntries(
          Object.entries(data).map(([k, v]) => [k, (v || []).length])
        ),
        data,
        config: {
          app: Balsons.State.config,
          modules: Balsons.State.modules,
          roles: Balsons.State.roles,
          permissions: Balsons.State.permissions,
          schema: Balsons.State.schema
        },
        applicationState: {
          theme: Balsons.State.theme,
          demoMode: Balsons.State.demoMode,
          currentProjectId: Balsons.State.currentProjectId
        }
      };

      // Store metadata + data in backups store (may be large — OK for local-first)
      await Balsons.Database.put('backups', payload);

      // Retention
      const all = await Balsons.Repository.list('backups', { sortKey: 'createdAt', sortDir: 'desc' });
      const retention = Balsons.State.config.backupRetention || 20;
      for (const old of all.slice(retention)) {
        await Balsons.Database.delete('backups', old.id);
      }

      await Balsons.Services.Audit.log({
        module: 'admin',
        action: 'backup',
        entityId: payload.id,
        detail: `Created backup: ${label}`
      });

      return {
        id: payload.id,
        label: payload.label,
        createdAt: payload.createdAt,
        checksum: payload.checksum,
        counts: payload.counts
      };
    },

    async list() {
      const rows = await Balsons.Repository.list('backups', { sortKey: 'createdAt', sortDir: 'desc' });
      return rows.map((b) => ({
        id: b.id,
        label: b.label,
        type: b.type,
        createdAt: b.createdAt,
        createdBy: b.createdBy,
        checksum: b.checksum,
        counts: b.counts,
        appVersion: b.appVersion,
        demoMode: b.demoMode
      }));
    },

    async get(id) {
      return Balsons.Database.get('backups', id);
    },

    async download(id) {
      const bak = await this.get(id);
      if (!bak) throw new Error('Backup not found');
      const exportObj = {
        ...bak,
        exportedAt: Balsons.Utils.now()
      };
      Balsons.Utils.downloadJson(exportObj, `BALSONS_ONE_BACKUP_${bak.id}.json`);
      await Balsons.Services.Audit.log({
        module: 'admin',
        action: 'export',
        entityId: id,
        detail: `Downloaded backup ${bak.label}`
      });
    },

    async validate(payload) {
      const errors = [];
      if (!payload || typeof payload !== 'object') errors.push('Invalid backup file');
      if (!payload.data || typeof payload.data !== 'object') errors.push('Missing data section');
      if (!payload.checksum) errors.push('Missing checksum');
      if (payload.data) {
        const calc = await this._checksum(payload.data);
        if (payload.checksum && payload.checksum !== calc) {
          errors.push('Checksum mismatch — backup may be corrupted or altered');
        }
      }
      const requiredStores = ['users', 'projects', 'audit'];
      requiredStores.forEach((s) => {
        if (payload.data && !Array.isArray(payload.data[s])) {
          errors.push(`Missing or invalid store: ${s}`);
        }
      });
      return { valid: errors.length === 0, errors, checksumOk: !errors.some((e) => e.includes('Checksum')) };
    },

    async restore(payload, { fromHistoryId = null } = {}) {
      Balsons.Services.RBAC.assert('admin', 'admin');
      let bak = payload;
      if (fromHistoryId) bak = await this.get(fromHistoryId);
      if (!bak) throw new Error('Backup not found');

      const validation = await this.validate(bak);
      if (!validation.valid) throw new Error(validation.errors.join('; '));

      // Safety backup before restore
      await this.create('Pre-restore safety snapshot');

      await Balsons.Database.importAll(bak.data, { clearFirst: true });

      if (bak.applicationState) {
        if (bak.applicationState.theme) Balsons.State.setTheme(bak.applicationState.theme);
        if (typeof bak.applicationState.demoMode === 'boolean') {
          Balsons.State.setDemoMode(bak.applicationState.demoMode);
        }
      }

      await Balsons.Services.Audit.log({
        module: 'admin',
        action: 'restore',
        entityId: bak.id || null,
        detail: `Restored backup ${bak.label || bak.id}`
      });

      return true;
    },

    async restoreFromFile(file) {
      const text = await Balsons.Utils.readFileAsText(file);
      let payload;
      try {
        payload = JSON.parse(text);
      } catch {
        throw new Error('Backup file is not valid JSON');
      }
      const validation = await this.validate(payload);
      if (!validation.valid) throw new Error(validation.errors.join('; '));
      return this.restore(payload);
    },

    async _checksum(data) {
      const normalized = JSON.stringify(data);
      return Balsons.Utils.sha256(normalized);
    }
  };

  global.Balsons.Services = global.Balsons.Services || {};
  global.Balsons.Services.Backup = BackupService;
})(window);
