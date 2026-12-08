const fs = require('fs');
const path = require('path');
const { DATA_DIR, DATA_FILE, UPLOAD_DIR } = require('./config');

const DEFAULT_DATA = {
  educationHistory: [],
  skills: [],
  projects: [],
  profile: {
    image: '/fotoku.jpg',
  },
};

let cache = null;
let writeQueue = Promise.resolve();

function normalizeData(raw) {
  return {
    educationHistory: Array.isArray(raw?.educationHistory) ? raw.educationHistory : [],
    skills: Array.isArray(raw?.skills) ? raw.skills : [],
    projects: Array.isArray(raw?.projects) ? raw.projects : [],
    profile:
      raw?.profile && typeof raw.profile === 'object'
        ? { image: raw.profile.image || '/fotoku.jpg' }
        : { image: '/fotoku.jpg' },
  };
}

function atomicWriteSync(data) {
  const tmpFile = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DATA_FILE);
}

function loadInitialTemplate() {
  const exampleFile = path.join(__dirname, 'data.example.json');
  if (fs.existsSync(exampleFile)) {
    try {
      const parsed = JSON.parse(fs.readFileSync(exampleFile, 'utf-8'));
      return normalizeData(parsed);
    } catch (err) {
      console.warn('[WARN] Gagal membaca data.example.json, menggunakan default schema:', err.message);
    }
  }
  return structuredClone(DEFAULT_DATA);
}

function initStorage() {
  fs.mkdirSync(DATA_DIR, { recursive: true });
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });

  if (!fs.existsSync(DATA_FILE)) {
    const initial = loadInitialTemplate();
    atomicWriteSync(initial);
    cache = initial;
    return;
  }

  const parsed = JSON.parse(fs.readFileSync(DATA_FILE, 'utf-8'));
  cache = normalizeData(parsed);
}

function getData() {
  if (!cache) {
    initStorage();
  }
  return cache;
}

function mutateData(mutator) {
  const run = async () => {
    const current = getData();
    const draft = structuredClone(current);
    const outcome = await mutator(draft);
    const shouldPersist = outcome?.changed !== false;

    if (shouldPersist) {
      const normalized = normalizeData(draft);
      atomicWriteSync(normalized);
      cache = normalized;
    }

    return outcome?.result;
  };

  const next = writeQueue.then(run, run);
  writeQueue = next.catch(() => {});
  return next;
}

function flushWrites() {
  return writeQueue;
}

function checkStorageWritable() {
  try {
    fs.accessSync(DATA_DIR, fs.constants.W_OK);
    fs.accessSync(UPLOAD_DIR, fs.constants.W_OK);
    return true;
  } catch {
    return false;
  }
}

module.exports = {
  initStorage,
  getData,
  mutateData,
  flushWrites,
  checkStorageWritable,
};
