const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

const DB_FILE = path.join(__dirname, '..', '.local-db.json');

let state = { enabled: false, data: { users: [], exchanges: [] } };

function loadFromDisk() {
  try {
    if (fs.existsSync(DB_FILE)) {
      const parsed = JSON.parse(fs.readFileSync(DB_FILE, 'utf8'));
      state.data = {
        users: Array.isArray(parsed.users) ? parsed.users : [],
        exchanges: Array.isArray(parsed.exchanges) ? parsed.exchanges : [],
      };
    }
  } catch (e) {
    state.data = { users: [], exchanges: [] };
  }
}

function saveToDisk() {
  fs.writeFileSync(DB_FILE, JSON.stringify(state.data, null, 2), 'utf8');
}

function enableLocalStore() {
  state.enabled = true;
  loadFromDisk();
}

function isLocalStoreEnabled() {
  return state.enabled;
}

const newId = () => new mongoose.Types.ObjectId().toString();

const clone = (v) => JSON.parse(JSON.stringify(v));

function toPlain(doc) {
  const out = {};
  for (const k of Object.keys(doc)) {
    out[k] = clone(doc[k]);
  }
  return out;
}

function matchQuery(doc, query = {}) {
  for (const [k, cond] of Object.entries(query)) {
    if (k === '$or') {
      if (!cond.some((sub) => matchQuery(doc, sub))) return false;
      continue;
    }
    const val = doc[k];
    if (cond && typeof cond === 'object' && !Array.isArray(cond)) {
      if ('$ne' in cond && String(val) === String(cond.$ne)) return false;
      if ('$in' in cond && !cond.$in.map(String).includes(String(val))) return false;
    } else if (String(val) !== String(cond)) {
      return false;
    }
  }
  return true;
}

function attachSubArrayHelpers(arr) {
  if (!Array.isArray(arr)) return [];
  arr.id = (subId) => arr.find((item) => String(item._id) === String(subId)) || null;
  return arr;
}

function hydrateDoc(collectionName, raw, { includePassword = false } = {}) {
  if (!raw) return null;
  const doc = clone(raw);
  if (collectionName === 'users') {
    attachSubArrayHelpers(doc.offered || (doc.offered = []));
    attachSubArrayHelpers(doc.wanted || (doc.wanted = []));
    if (!includePassword) delete doc.password;
  } else {
    attachSubArrayHelpers(doc.roadmap || (doc.roadmap = []));
    attachSubArrayHelpers(doc.sessions || (doc.sessions = []));
    attachSubArrayHelpers(doc.messages || (doc.messages = []));
    attachSubArrayHelpers(doc.feedback || (doc.feedback = []));
  }

  const toObject = () => {
    const copy = toPlain(doc);
    if (collectionName === 'users') delete copy.password;
    return copy;
  };

  Object.defineProperties(doc, {
    toObject: { value: toObject, enumerable: false },
    toJSON: { value: toObject, enumerable: false },
    save: {
      enumerable: false,
      value: async () => {
        const col = state.data[collectionName];
        const idx = col.findIndex((d) => String(d._id) === String(doc._id));
        const existing = idx >= 0 ? col[idx] : {};
        const now = new Date().toISOString();

        const plain = toPlain(doc);
        if (collectionName === 'users') {
          if (!plain.password && existing.password) plain.password = existing.password;
          (plain.offered || []).forEach((s) => { if (!s._id) s._id = newId(); });
          (plain.wanted || []).forEach((s) => { if (!s._id) s._id = newId(); });
        } else {
          (plain.roadmap || []).forEach((s) => { if (!s._id) s._id = newId(); });
          (plain.sessions || []).forEach((s) => { if (!s._id) s._id = newId(); if (!s.createdAt) s.createdAt = now; });
          (plain.messages || []).forEach((s) => { if (!s._id) s._id = newId(); if (!s.createdAt) s.createdAt = now; });
          (plain.feedback || []).forEach((s) => { if (!s._id) s._id = newId(); if (!s.createdAt) s.createdAt = now; });
        }
        plain.updatedAt = now;
        if (!plain.createdAt) plain.createdAt = now;

        if (idx >= 0) col[idx] = plain;
        else col.push(plain);
        saveToDisk();

        const refreshed = hydrateDoc(collectionName, plain, { includePassword });
        Object.assign(doc, toPlain(refreshed));
        attachSubArrayHelpers(doc.offered);
        attachSubArrayHelpers(doc.wanted);
        attachSubArrayHelpers(doc.roadmap);
        attachSubArrayHelpers(doc.sessions);
        attachSubArrayHelpers(doc.messages);
        attachSubArrayHelpers(doc.feedback);
        return doc;
      },
    },
    populate: {
      enumerable: false,
      value: async (specs) => {
        if (collectionName !== 'exchanges') return doc;
        const list = Array.isArray(specs) ? specs : [specs];
        for (const sp of list) {
          if (sp.path === 'requester' || sp.path === 'recipient') {
            const refId = doc[sp.path] && doc[sp.path]._id ? doc[sp.path]._id : doc[sp.path];
            const u = state.data.users.find((x) => String(x._id) === String(refId));
            if (u) {
              doc[sp.path] = { _id: u._id, name: u.name, department: u.department, semester: u.semester, weekends: u.weekends, preferredMode: u.preferredMode };
            }
          } else if (sp.path === 'messages.sender') {
            for (const m of doc.messages || []) {
              const refId = m.sender && m.sender._id ? m.sender._id : m.sender;
              const u = state.data.users.find((x) => String(x._id) === String(refId));
              if (u) m.sender = { _id: u._id, name: u.name };
            }
          }
        }
        return doc;
      },
    },
  });

  return doc;
}

class QueryBuilder {
  constructor(collectionName, filter = {}, { single = false, projection = null } = {}) {
    this.collectionName = collectionName;
    this.filter = filter;
    this.single = single;
    this.projection = projection;
    this.sortSpec = null;
    this.pops = [];
    this.includePassword = false;
    this.isLean = false;
  }

  select(str) {
    if (String(str).includes('+password')) this.includePassword = true;
    return this;
  }

  sort(spec) {
    this.sortSpec = spec;
    return this;
  }

  populate(spec) {
    this.pops.push(...(Array.isArray(spec) ? spec : [spec]));
    return this;
  }

  lean() {
    this.isLean = true;
    return this;
  }

  async exec() {
    let rows = state.data[this.collectionName].filter((d) => matchQuery(d, this.filter));
    if (this.sortSpec && this.sortSpec.updatedAt) {
      const dir = this.sortSpec.updatedAt;
      rows = [...rows].sort((a, b) => (new Date(a.updatedAt) - new Date(b.updatedAt)) * dir);
    }

    if (this.single) {
      if (!rows[0]) return null;
      const doc = hydrateDoc(this.collectionName, rows[0], { includePassword: this.includePassword });
      if (this.pops.length) await doc.populate(this.pops);
      return this.isLean ? toPlain(doc) : doc;
    }

    const docs = [];
    for (const r of rows) {
      const doc = hydrateDoc(this.collectionName, r, { includePassword: this.includePassword });
      if (this.pops.length) await doc.populate(this.pops);
      docs.push(this.isLean ? toPlain(doc) : doc);
    }
    return docs;
  }

  then(resolve, reject) {
    return this.exec().then(resolve, reject);
  }
}

function createLocalModel(collectionName, defaultsFn) {
  return {
    find(filter = {}, projection = null) {
      return new QueryBuilder(collectionName, filter, { single: false, projection });
    },
    findOne(filter = {}) {
      return new QueryBuilder(collectionName, filter, { single: true });
    },
    findById(id) {
      return new QueryBuilder(collectionName, { _id: id }, { single: true });
    },
    async exists(filter = {}) {
      const found = state.data[collectionName].some((d) => matchQuery(d, filter));
      return found ? { _id: true } : null;
    },
    async countDocuments(filter = {}) {
      return state.data[collectionName].filter((d) => matchQuery(d, filter)).length;
    },
    async deleteMany(filter = {}) {
      const before = state.data[collectionName].length;
      state.data[collectionName] = state.data[collectionName].filter((d) => !matchQuery(d, filter));
      saveToDisk();
      return { deletedCount: before - state.data[collectionName].length };
    },
    async create(payload) {
      const now = new Date().toISOString();
      const base = defaultsFn(payload);
      base._id = newId();
      base.createdAt = now;
      base.updatedAt = now;
      state.data[collectionName].push(base);
      saveToDisk();
      return hydrateDoc(collectionName, base, { includePassword: false });
    },
  };
}

function wrapModel(mongooseModel, collectionName, defaultsFn) {
  const local = createLocalModel(collectionName, defaultsFn);
  return new Proxy(mongooseModel, {
    get(target, prop) {
      if (isLocalStoreEnabled() && prop in local) {
        return local[prop];
      }
      const v = target[prop];
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });
}

module.exports = {
  enableLocalStore,
  isLocalStoreEnabled,
  wrapModel,
  newId,
};
