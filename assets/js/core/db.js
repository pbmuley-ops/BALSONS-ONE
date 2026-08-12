/**
 * BALSONS ONE — IndexedDB Layer (offline-first / local-first)
 */
(function (global) {
  'use strict';

  const { Utils } = global.Balsons;

  class Database {
    constructor() {
      this.db = null;
      this.name = 'BALSONS_ONE_DB';
      this.version = 1;
      this.schema = null;
    }

    async init(appConfig, schemaConfig) {
      this.name = appConfig.dbName || this.name;
      this.version = appConfig.dbVersion || this.version;
      this.schema = schemaConfig.stores;
      this.db = await this._open();
      return this;
    }

    _open() {
      return new Promise((resolve, reject) => {
        const req = indexedDB.open(this.name, this.version);
        req.onupgradeneeded = (e) => {
          const db = e.target.result;
          Object.entries(this.schema).forEach(([storeName, def]) => {
            if (!db.objectStoreNames.contains(storeName)) {
              const store = db.createObjectStore(storeName, { keyPath: def.keyPath });
              (def.indexes || []).forEach((idx) => {
                if (!store.indexNames.contains(idx)) {
                  store.createIndex(idx, idx, { unique: false });
                }
              });
            }
          });
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }

    _tx(storeNames, mode = 'readonly') {
      const names = Array.isArray(storeNames) ? storeNames : [storeNames];
      return this.db.transaction(names, mode);
    }

    async get(storeName, key) {
      return new Promise((resolve, reject) => {
        const tx = this._tx(storeName);
        const req = tx.objectStore(storeName).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    }

    async getAll(storeName) {
      return new Promise((resolve, reject) => {
        const tx = this._tx(storeName);
        const req = tx.objectStore(storeName).getAll();
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    }

    async put(storeName, record) {
      return new Promise((resolve, reject) => {
        const tx = this._tx(storeName, 'readwrite');
        const req = tx.objectStore(storeName).put(record);
        req.onsuccess = () => resolve(record);
        req.onerror = () => reject(req.error);
      });
    }

    async putMany(storeName, records) {
      return new Promise((resolve, reject) => {
        const tx = this._tx(storeName, 'readwrite');
        const store = tx.objectStore(storeName);
        records.forEach((r) => store.put(r));
        tx.oncomplete = () => resolve(records);
        tx.onerror = () => reject(tx.error);
      });
    }

    async add(storeName, record) {
      return new Promise((resolve, reject) => {
        const tx = this._tx(storeName, 'readwrite');
        const req = tx.objectStore(storeName).add(record);
        req.onsuccess = () => resolve(record);
        req.onerror = () => reject(req.error);
      });
    }

    async delete(storeName, key) {
      return new Promise((resolve, reject) => {
        const tx = this._tx(storeName, 'readwrite');
        const req = tx.objectStore(storeName).delete(key);
        req.onsuccess = () => resolve(true);
        req.onerror = () => reject(req.error);
      });
    }

    async clear(storeName) {
      return new Promise((resolve, reject) => {
        const tx = this._tx(storeName, 'readwrite');
        const req = tx.objectStore(storeName).clear();
        req.onsuccess = () => resolve(true);
        req.onerror = () => reject(req.error);
      });
    }

    async count(storeName) {
      return new Promise((resolve, reject) => {
        const tx = this._tx(storeName);
        const req = tx.objectStore(storeName).count();
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
    }

    async queryByIndex(storeName, indexName, value) {
      return new Promise((resolve, reject) => {
        const tx = this._tx(storeName);
        const idx = tx.objectStore(storeName).index(indexName);
        const req = idx.getAll(value);
        req.onsuccess = () => resolve(req.result || []);
        req.onerror = () => reject(req.error);
      });
    }

    async getByProject(storeName, projectId) {
      return this.queryByIndex(storeName, 'projectId', projectId);
    }

    async exportAll() {
      const data = {};
      for (const storeName of Object.keys(this.schema)) {
        data[storeName] = await this.getAll(storeName);
      }
      return data;
    }

    async importAll(data, { clearFirst = true } = {}) {
      const storeNames = Object.keys(this.schema);
      for (const storeName of storeNames) {
        if (!Object.prototype.hasOwnProperty.call(data, storeName)) continue;
        if (clearFirst) await this.clear(storeName);
        const rows = data[storeName] || [];
        if (rows.length) await this.putMany(storeName, rows);
      }
      return true;
    }

    async wipeBusinessData(preserveUsers = true) {
      const preserve = new Set(preserveUsers
        ? ['users', 'sessions', 'settings', 'appState', 'backups', 'audit']
        : ['settings']);
      for (const storeName of Object.keys(this.schema)) {
        if (!preserve.has(storeName)) await this.clear(storeName);
      }
    }

    storeNames() {
      return Object.keys(this.schema || {});
    }
  }

  global.Balsons = global.Balsons || {};
  global.Balsons.Database = new Database();
})(window);
