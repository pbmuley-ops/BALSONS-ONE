/**
 * BALSONS ONE — RBAC Service
 */
(function (global) {
  'use strict';

  const RBACService = {
    can(moduleId, action = 'read') {
      const user = Balsons.State.user;
      if (!user) return false;
      const matrix = Balsons.State.permissions || {};
      const rolePerms = matrix[user.role];
      if (!rolePerms) return false;
      if (rolePerms['*'] && rolePerms['*'].includes(action)) return true;
      if (rolePerms['*'] && rolePerms['*'].includes('admin')) return true;
      const mod = rolePerms[moduleId] || [];
      return mod.includes(action) || mod.includes('admin');
    },

    canAny(moduleId, actions = []) {
      return actions.some((a) => this.can(moduleId, a));
    },

    assert(moduleId, action = 'read') {
      if (!this.can(moduleId, action)) {
        throw new Error(`Permission denied: ${action} on ${moduleId}`);
      }
    },

    accessibleModules() {
      return (Balsons.State.modules || []).filter((m) => this.can(m.id, 'read'));
    },

    roleName(roleId) {
      const role = (Balsons.State.roles || []).find((r) => r.id === roleId);
      return role ? role.name : roleId;
    }
  };

  global.Balsons.Services = global.Balsons.Services || {};
  global.Balsons.Services.RBAC = RBACService;
})(window);
