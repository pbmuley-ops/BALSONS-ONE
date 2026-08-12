/**
 * BALSONS ONE — Validation Layer
 * No hardcoded business rules in UI — all validation lives here / business logic.
 */
(function (global) {
  'use strict';

  const Validator = {
    required(value, label = 'Field') {
      if (value == null || String(value).trim() === '') {
        return `${label} is required`;
      }
      return null;
    },

    email(value, label = 'Email') {
      if (!value) return null;
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value))) {
        return `${label} is invalid`;
      }
      return null;
    },

    number(value, label = 'Value', { min = null, max = null } = {}) {
      const n = Number(value);
      if (Number.isNaN(n)) return `${label} must be a number`;
      if (min != null && n < min) return `${label} must be ≥ ${min}`;
      if (max != null && n > max) return `${label} must be ≤ ${max}`;
      return null;
    },

    date(value, label = 'Date') {
      if (!value) return null;
      if (Number.isNaN(new Date(value).getTime())) return `${label} is invalid`;
      return null;
    },

    oneOf(value, options, label = 'Value') {
      if (value == null || value === '') return null;
      if (!options.includes(value)) return `${label} must be one of: ${options.join(', ')}`;
      return null;
    },

    minLength(value, len, label = 'Field') {
      if (value != null && String(value).length < len) return `${label} must be at least ${len} characters`;
      return null;
    },

    gstin(value) {
      if (!value) return null;
      if (!/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(String(value).toUpperCase())) {
        return 'GSTIN format is invalid';
      }
      return null;
    },

    /**
     * Validate object against schema:
     * { field: [{ rule: 'required', label }, { rule: 'number', min: 0 }] }
     */
    validate(data, schema) {
      const errors = {};
      Object.entries(schema || {}).forEach(([field, rules]) => {
        const value = data[field];
        for (const rule of rules) {
          let err = null;
          switch (rule.rule) {
            case 'required':
              err = this.required(value, rule.label || field);
              break;
            case 'email':
              err = this.email(value, rule.label || field);
              break;
            case 'number':
              err = this.number(value, rule.label || field, rule);
              break;
            case 'date':
              err = this.date(value, rule.label || field);
              break;
            case 'oneOf':
              err = this.oneOf(value, rule.options || [], rule.label || field);
              break;
            case 'minLength':
              err = this.minLength(value, rule.len || 1, rule.label || field);
              break;
            case 'gstin':
              err = this.gstin(value);
              break;
            case 'custom':
              err = typeof rule.fn === 'function' ? rule.fn(value, data) : null;
              break;
            default:
              break;
          }
          if (err) {
            errors[field] = err;
            break;
          }
        }
      });
      return {
        valid: Object.keys(errors).length === 0,
        errors
      };
    },

    schemas: {
      lead: {
        title: [{ rule: 'required', label: 'Lead Title' }],
        clientName: [{ rule: 'required', label: 'Client Name' }],
        value: [{ rule: 'number', label: 'Estimated Value', min: 0 }],
        status: [{ rule: 'oneOf', options: ['New', 'Qualified', 'Proposal', 'Negotiation', 'Won', 'Lost'] }]
      },
      tender: {
        title: [{ rule: 'required', label: 'Tender Title' }],
        dueDate: [{ rule: 'required', label: 'Due Date' }, { rule: 'date' }],
        bidValue: [{ rule: 'number', label: 'Bid Value', min: 0 }],
        status: [{ rule: 'oneOf', options: ['Draft', 'Submitted', 'Under Review', 'Awarded', 'Lost', 'Withdrawn'] }]
      },
      client: {
        name: [{ rule: 'required', label: 'Name' }],
        type: [{ rule: 'oneOf', options: ['Client', 'Vendor', 'Both'] }],
        email: [{ rule: 'email' }],
        gstin: [{ rule: 'gstin' }]
      },
      project: {
        name: [{ rule: 'required', label: 'Project Name' }],
        clientId: [{ rule: 'required', label: 'Client' }],
        budget: [{ rule: 'number', label: 'Budget', min: 0 }],
        status: [{ rule: 'oneOf', options: ['Planning', 'Active', 'On Hold', 'Completed', 'Cancelled'] }]
      },
      contract: {
        projectId: [{ rule: 'required', label: 'Project' }],
        contractNo: [{ rule: 'required', label: 'Contract No' }],
        value: [{ rule: 'number', label: 'Contract Value', min: 0 }],
        startDate: [{ rule: 'required', label: 'Start Date' }, { rule: 'date' }]
      },
      employee: {
        name: [{ rule: 'required', label: 'Employee Name' }],
        empCode: [{ rule: 'required', label: 'Employee Code' }],
        department: [{ rule: 'required', label: 'Department' }]
      },
      equipment: {
        name: [{ rule: 'required', label: 'Equipment Name' }],
        code: [{ rule: 'required', label: 'Asset Code' }],
        category: [{ rule: 'required', label: 'Category' }]
      },
      expense: {
        projectId: [{ rule: 'required', label: 'Project' }],
        category: [{ rule: 'required', label: 'Category' }],
        amount: [{ rule: 'required', label: 'Amount' }, { rule: 'number', min: 0.01 }],
        date: [{ rule: 'required', label: 'Date' }, { rule: 'date' }]
      },
      purchaseOrder: {
        projectId: [{ rule: 'required', label: 'Project' }],
        vendorId: [{ rule: 'required', label: 'Vendor' }],
        amount: [{ rule: 'number', label: 'Amount', min: 0 }]
      },
      invoice: {
        projectId: [{ rule: 'required', label: 'Project' }],
        clientId: [{ rule: 'required', label: 'Client' }],
        amount: [{ rule: 'required', label: 'Amount' }, { rule: 'number', min: 0.01 }]
      },
      payment: {
        amount: [{ rule: 'required', label: 'Amount' }, { rule: 'number', min: 0.01 }],
        date: [{ rule: 'required', label: 'Date' }, { rule: 'date' }],
        type: [{ rule: 'oneOf', options: ['Receipt', 'Payment', 'Advance'] }]
      },
      user: {
        username: [{ rule: 'required', label: 'Username' }, { rule: 'minLength', len: 3 }],
        name: [{ rule: 'required', label: 'Full Name' }],
        role: [{ rule: 'required', label: 'Role' }],
        email: [{ rule: 'email' }]
      },
      siteReport: {
        projectId: [{ rule: 'required', label: 'Project' }],
        date: [{ rule: 'required', label: 'Date' }, { rule: 'date' }],
        progressPct: [{ rule: 'number', label: 'Progress %', min: 0, max: 100 }]
      },
      attendance: {
        employeeId: [{ rule: 'required', label: 'Employee' }],
        projectId: [{ rule: 'required', label: 'Project' }],
        date: [{ rule: 'required', label: 'Date' }, { rule: 'date' }],
        status: [{ rule: 'oneOf', options: ['Present', 'Absent', 'Half Day', 'Leave', 'Holiday'] }]
      },
      incident: {
        projectId: [{ rule: 'required', label: 'Project' }],
        title: [{ rule: 'required', label: 'Title' }],
        severity: [{ rule: 'oneOf', options: ['Low', 'Medium', 'High', 'Critical'] }],
        date: [{ rule: 'required', label: 'Date' }, { rule: 'date' }]
      }
    }
  };

  global.Balsons = global.Balsons || {};
  global.Balsons.Validator = Validator;
})(window);
