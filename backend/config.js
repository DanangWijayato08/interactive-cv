const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.join(__dirname, '.env') });

const NODE_ENV = process.env.NODE_ENV || 'development';
const IS_PRODUCTION = NODE_ENV === 'production';
const HOST = process.env.HOST || '127.0.0.1';
const PORT = Number.parseInt(process.env.PORT || '3000', 10);
const DATA_DIR = path.resolve(process.env.DATA_DIR || __dirname);
const DATA_FILE = path.join(DATA_DIR, 'data.json');
const UPLOAD_DIR = path.join(DATA_DIR, 'uploads');
const ADMIN_TOKEN = (process.env.ADMIN_TOKEN || '').trim();

const rawCorsOrigin = (process.env.CORS_ORIGIN || '').trim();
const CORS_ORIGINS = rawCorsOrigin
  ? rawCorsOrigin.split(',').map((origin) => origin.trim()).filter(Boolean)
  : IS_PRODUCTION
    ? []
    : ['http://localhost:5173', 'http://127.0.0.1:5173'];

if (IS_PRODUCTION && ADMIN_TOKEN.length < 16) {
  throw new Error(
    'FATAL: ADMIN_TOKEN wajib di-set di environment dan minimal 16 karakter saat NODE_ENV=production.'
  );
}

if (!IS_PRODUCTION && !ADMIN_TOKEN) {
  console.warn(
    '[WARN] ADMIN_TOKEN belum di-set di backend/.env. Endpoint publik tetap berjalan, tetapi endpoint /admin akan menolak semua request (401).'
  );
}

module.exports = {
  NODE_ENV,
  IS_PRODUCTION,
  HOST,
  PORT,
  DATA_DIR,
  DATA_FILE,
  UPLOAD_DIR,
  ADMIN_TOKEN,
  CORS_ORIGINS,
};
