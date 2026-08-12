/**
 * BALSONS ONE — Auth Service
 */
(function (global) {
  'use strict';

  const AuthService = {
    async ensureSeedUsers() {
      const users = await Balsons.Repository.list('users');
      if (users.length) return users;

      const seed = [
        { username: 'admin', name: 'System Administrator', role: 'admin', email: 'admin@balsons.local', password: 'admin123' },
        { username: 'director', name: 'Managing Director', role: 'director', email: 'md@balsons.local', password: 'director123' },
        { username: 'pm', name: 'Project Manager', role: 'project_manager', email: 'pm@balsons.local', password: 'pm123' },
        { username: 'commercial', name: 'Commercial Head', role: 'commercial', email: 'commercial@balsons.local', password: 'comm123' },
        { username: 'finance', name: 'Finance Controller', role: 'finance', email: 'finance@balsons.local', password: 'fin123' },
        { username: 'hr', name: 'HR Manager', role: 'hr', email: 'hr@balsons.local', password: 'hr123' },
        { username: 'site', name: 'Site Manager', role: 'site_manager', email: 'site@balsons.local', password: 'site123' },
        { username: 'store', name: 'Store & Purchase', role: 'store_purchase', email: 'store@balsons.local', password: 'store123' },
        { username: 'safety', name: 'Safety Officer', role: 'safety', email: 'safety@balsons.local', password: 'safe123' },
        { username: 'viewer', name: 'Read-Only Viewer', role: 'viewer', email: 'viewer@balsons.local', password: 'view123' },
        { username: 'auditor', name: 'Internal Auditor', role: 'auditor', email: 'auditor@balsons.local', password: 'audit123' }
      ];

      for (const u of seed) {
        const hash = await Balsons.Utils.sha256(`${u.username}:${u.password}`);
        await Balsons.Repository.create('users', {
          username: u.username,
          name: u.name,
          role: u.role,
          email: u.email,
          passwordHash: hash,
          status: 'Active',
          mustChangePassword: false,
          isSeed: true
        }, { idPrefix: 'usr' });
      }
      return Balsons.Repository.list('users');
    },

    async login(username, password) {
      const uname = String(username || '').trim().toLowerCase();
      if (!uname || !password) throw new Error('Username and password are required');

      const users = await Balsons.Repository.list('users');
      const user = users.find((u) => u.username.toLowerCase() === uname && u.status === 'Active');
      if (!user) throw new Error('Invalid credentials');

      const hash = await Balsons.Utils.sha256(`${user.username}:${password}`);
      if (hash !== user.passwordHash) throw new Error('Invalid credentials');

      const session = {
        id: Balsons.Utils.uid('ses'),
        userId: user.id,
        username: user.username,
        role: user.role,
        createdAt: Balsons.Utils.now(),
        expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000).toISOString()
      };
      await Balsons.Database.put('sessions', session);
      localStorage.setItem(Balsons.State.config.sessionKey || 'balsons_session', session.id);

      const safeUser = this.toPublic(user);
      Balsons.State.setUser(safeUser);
      await Balsons.Services.Audit.log({
        module: 'admin',
        action: 'login',
        entityId: user.id,
        detail: `User ${user.username} logged in`
      });
      return safeUser;
    },

    async logout() {
      const sid = localStorage.getItem(Balsons.State.config.sessionKey || 'balsons_session');
      if (sid) {
        try { await Balsons.Database.delete('sessions', sid); } catch (_) { /* ignore */ }
      }
      localStorage.removeItem(Balsons.State.config.sessionKey || 'balsons_session');
      if (Balsons.State.user) {
        await Balsons.Services.Audit.log({
          module: 'admin',
          action: 'logout',
          entityId: Balsons.State.user.id,
          detail: `User ${Balsons.State.user.username} logged out`
        });
      }
      Balsons.State.clearUser();
    },

    async restoreSession() {
      const sid = localStorage.getItem(Balsons.State.config.sessionKey || 'balsons_session');
      if (!sid) return null;
      const session = await Balsons.Database.get('sessions', sid);
      if (!session) return null;
      if (new Date(session.expiresAt).getTime() < Date.now()) {
        await Balsons.Database.delete('sessions', sid);
        localStorage.removeItem(Balsons.State.config.sessionKey || 'balsons_session');
        return null;
      }
      const user = await Balsons.Repository.get('users', session.userId);
      if (!user || user.status !== 'Active') return null;
      const safeUser = this.toPublic(user);
      Balsons.State.setUser(safeUser);
      return safeUser;
    },

    toPublic(user) {
      return {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        email: user.email,
        status: user.status
      };
    },

    async createUser(data, password) {
      if (!Balsons.Services.RBAC.can('admin', 'admin')) throw new Error('Admin access required');
      const v = Balsons.Validator.validate(data, Balsons.Validator.schemas.user);
      if (!v.valid) throw new Error(Object.values(v.errors)[0]);
      if (!password || password.length < 6) throw new Error('Password must be at least 6 characters');

      const users = await Balsons.Repository.list('users');
      if (users.some((u) => u.username.toLowerCase() === data.username.toLowerCase())) {
        throw new Error('Username already exists');
      }
      const hash = await Balsons.Utils.sha256(`${data.username}:${password}`);
      const record = await Balsons.Repository.create('users', {
        username: data.username,
        name: data.name,
        role: data.role,
        email: data.email || '',
        passwordHash: hash,
        status: data.status || 'Active'
      }, { idPrefix: 'usr' });
      await Balsons.Services.Audit.log({
        module: 'admin',
        action: 'create',
        entityId: record.id,
        detail: `Created user ${record.username} (${record.role})`
      });
      return this.toPublic(record);
    },

    async updateUser(id, patch, newPassword) {
      if (!Balsons.Services.RBAC.can('admin', 'admin') && Balsons.State.user?.id !== id) {
        throw new Error('Not permitted');
      }
      const existing = await Balsons.Repository.get('users', id);
      if (!existing) throw new Error('User not found');
      const update = { ...patch };
      delete update.passwordHash;
      if (newPassword) {
        update.passwordHash = await Balsons.Utils.sha256(`${existing.username}:${newPassword}`);
      }
      const record = await Balsons.Repository.update('users', id, update);
      await Balsons.Services.Audit.log({
        module: 'admin',
        action: 'update',
        entityId: id,
        detail: `Updated user ${record.username}`
      });
      return this.toPublic(record);
    },

    requireAuth() {
      if (!Balsons.State.user) throw new Error('Authentication required');
      return Balsons.State.user;
    }
  };

  global.Balsons.Services = global.Balsons.Services || {};
  global.Balsons.Services.Auth = AuthService;
})(window);
