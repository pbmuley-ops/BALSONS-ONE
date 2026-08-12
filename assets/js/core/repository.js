/**
 * BALSONS ONE — Repository Layer
 * Generic CRUD with timestamps + Project ID linkage awareness
 */
(function (global) {
  'use strict';

  const { Database, Utils } = global.Balsons;

  const Repository = {
    async list(store, { filter, sortKey, sortDir } = {}) {
      let rows = await Database.getAll(store);
      if (typeof filter === 'function') rows = rows.filter(filter);
      if (sortKey) rows = Utils.sortBy(rows, sortKey, sortDir || 'desc');
      return rows;
    },

    async get(store, id) {
      return Database.get(store, id);
    },

    async byProject(store, projectId) {
      if (!projectId) return [];
      try {
        return await Database.getByProject(store, projectId);
      } catch {
        const all = await Database.getAll(store);
        return all.filter((r) => r.projectId === projectId);
      }
    },

    async create(store, data, { idPrefix } = {}) {
      const now = Utils.now();
      const record = {
        ...data,
        id: data.id || Utils.uid(idPrefix || store.slice(0, 3)),
        createdAt: data.createdAt || now,
        updatedAt: now
      };
      await Database.put(store, record);
      return record;
    },

    async update(store, id, patch) {
      const existing = await Database.get(store, id);
      if (!existing) throw new Error(`Record not found in ${store}: ${id}`);
      const record = {
        ...existing,
        ...patch,
        id: existing.id,
        createdAt: existing.createdAt,
        updatedAt: Utils.now()
      };
      await Database.put(store, record);
      return record;
    },

    async upsert(store, record) {
      const now = Utils.now();
      const row = {
        ...record,
        id: record.id || Utils.uid(store.slice(0, 3)),
        createdAt: record.createdAt || now,
        updatedAt: now
      };
      await Database.put(store, row);
      return row;
    },

    async remove(store, id) {
      await Database.delete(store, id);
      return true;
    },

    async bulkCreate(store, rows, { idPrefix } = {}) {
      const now = Utils.now();
      const records = rows.map((data) => ({
        ...data,
        id: data.id || Utils.uid(idPrefix || store.slice(0, 3)),
        createdAt: data.createdAt || now,
        updatedAt: now
      }));
      await Database.putMany(store, records);
      return records;
    },

    async nextSequence(key) {
      const state = (await Database.get('appState', key)) || { key, value: 0 };
      state.value = (Number(state.value) || 0) + 1;
      await Database.put('appState', state);
      return state.value;
    },

    async getSetting(key, fallback = null) {
      const row = await Database.get('settings', key);
      return row ? row.value : fallback;
    },

    async setSetting(key, value) {
      await Database.put('settings', { key, value, updatedAt: Utils.now() });
      return value;
    }
  };

  global.Balsons.Repository = Repository;
})(window);
