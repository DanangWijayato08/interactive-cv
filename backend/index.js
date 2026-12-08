const crypto = require('crypto');
const path = require('path');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const multer = require('multer');

const config = require('./config');
const {
  initStorage,
  getData,
  mutateData,
  flushWrites,
  checkStorageWritable,
} = require('./storage');
const { adminAuth } = require('./middleware/auth');

initStorage();

const app = express();
app.set('trust proxy', 1);

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

app.use(
  cors({
    origin(origin, callback) {
      // Allow same-origin / non-browser requests (e.g., curl, health checks, Nginx reverse proxy)
      if (!origin) return callback(null, true);
      if (config.CORS_ORIGINS.includes(origin)) return callback(null, true);
      return callback(null, false);
    },
  })
);

app.use(express.json({ limit: '1mb' }));

// Rate limiters
const authVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Terlalu banyak percobaan login. Coba lagi dalam 15 menit.' },
});

const adminMutationLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 100,
  standardHeaders: true,
  legacyHeaders: false,
  message: { error: 'Terlalu banyak request admin. Coba lagi beberapa saat.' },
});

// Serve uploaded files statically (used in local dev; Nginx can serve directly in production)
app.use(
  '/uploads',
  express.static(config.UPLOAD_DIR, {
    maxAge: config.IS_PRODUCTION ? '30d' : 0,
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff');
    },
  })
);

// Multer 2 hardened config (raster images only; SVG blocked to prevent XSS)
const ALLOWED_MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);

const storage = multer.diskStorage({
  destination(req, file, cb) {
    cb(null, config.UPLOAD_DIR);
  },
  filename(req, file, cb) {
    const ext = ALLOWED_MIME_TO_EXT[file.mimetype] || '.bin';
    const randomHex = crypto.randomBytes(6).toString('hex');
    cb(null, `${Date.now()}-${randomHex}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5MB max
    files: 1,
  },
  fileFilter(req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    const isMimeAllowed = Object.prototype.hasOwnProperty.call(
      ALLOWED_MIME_TO_EXT,
      file.mimetype
    );
    const isExtAllowed = ALLOWED_EXTENSIONS.has(ext);

    if (isMimeAllowed && isExtAllowed) {
      return cb(null, true);
    }
    const err = new Error(
      'Hanya file gambar raster (JPG, PNG, WEBP, GIF) yang diizinkan'
    );
    err.statusCode = 400;
    return cb(err);
  },
});

// ===== Health & Auth endpoints =====
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    uptime: process.uptime(),
    storageWritable: checkStorageWritable(),
    timestamp: new Date().toISOString(),
  });
});

app.post('/api/auth/verify', authVerifyLimiter, adminAuth, (req, res) => {
  res.json({ authenticated: true });
});

// ===== Public READ endpoints (served from in-memory cache) =====
app.get('/api/profile', (req, res) => {
  const { profile } = getData();
  res.json(profile);
});

app.get('/api/education', (req, res) => {
  const { educationHistory } = getData();
  res.json(educationHistory);
});

app.get('/api/skills', (req, res) => {
  const { skills } = getData();
  res.json(skills);
});

app.get('/api/projects', (req, res) => {
  const { projects } = getData();
  res.json(projects);
});

// ===== Protected ADMIN endpoints =====
app.put('/api/profile', adminMutationLimiter, adminAuth, async (req, res, next) => {
  try {
    const { image } = req.body || {};
    if (!image || typeof image !== 'string') {
      return res.status(400).json({ error: 'Field image required' });
    }
    const updated = await mutateData((data) => {
      data.profile = { image: image.trim() };
      return { result: data.profile };
    });
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

// Education CRUD
app.post('/api/education', adminMutationLimiter, adminAuth, async (req, res, next) => {
  try {
    const created = await mutateData((data) => {
      const newItem = { id: Date.now(), ...req.body };
      data.educationHistory.push(newItem);
      return { result: newItem };
    });
    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
});

app.put('/api/education/:id', adminMutationLimiter, adminAuth, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const updated = await mutateData((data) => {
      const index = data.educationHistory.findIndex((e) => e.id === id);
      if (index === -1) return { result: null, changed: false };
      data.educationHistory[index] = { ...data.educationHistory[index], ...req.body, id };
      return { result: data.educationHistory[index] };
    });
    if (!updated) return res.status(404).json({ error: 'Not found' });
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

app.delete('/api/education/:id', adminMutationLimiter, adminAuth, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const deleted = await mutateData((data) => {
      const before = data.educationHistory.length;
      data.educationHistory = data.educationHistory.filter((e) => e.id !== id);
      const found = data.educationHistory.length !== before;
      return { result: found, changed: found };
    });
    if (!deleted) return res.status(404).json({ error: 'Not found' });
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

// Skills CRUD
app.post('/api/skills', adminMutationLimiter, adminAuth, async (req, res, next) => {
  try {
    const created = await mutateData((data) => {
      const newItem = { id: Date.now(), ...req.body };
      data.skills.push(newItem);
      return { result: newItem };
    });
    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
});

app.put('/api/skills/:id', adminMutationLimiter, adminAuth, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const updated = await mutateData((data) => {
      const index = data.skills.findIndex((s) => s.id === id);
      if (index === -1) return { result: null, changed: false };
      data.skills[index] = { ...data.skills[index], ...req.body, id };
      return { result: data.skills[index] };
    });
    if (!updated) return res.status(404).json({ error: 'Not found' });
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

app.delete('/api/skills/:id', adminMutationLimiter, adminAuth, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const deleted = await mutateData((data) => {
      const before = data.skills.length;
      data.skills = data.skills.filter((s) => s.id !== id);
      const found = data.skills.length !== before;
      return { result: found, changed: found };
    });
    if (!deleted) return res.status(404).json({ error: 'Not found' });
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

// Projects CRUD
app.post('/api/projects', adminMutationLimiter, adminAuth, async (req, res, next) => {
  try {
    const created = await mutateData((data) => {
      const newItem = { id: Date.now(), ...req.body };
      data.projects.push(newItem);
      return { result: newItem };
    });
    return res.status(201).json(created);
  } catch (err) {
    return next(err);
  }
});

app.put('/api/projects/:id', adminMutationLimiter, adminAuth, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const updated = await mutateData((data) => {
      const index = data.projects.findIndex((p) => p.id === id);
      if (index === -1) return { result: null, changed: false };
      data.projects[index] = { ...data.projects[index], ...req.body, id };
      return { result: data.projects[index] };
    });
    if (!updated) return res.status(404).json({ error: 'Not found' });
    return res.json(updated);
  } catch (err) {
    return next(err);
  }
});

app.delete('/api/projects/:id', adminMutationLimiter, adminAuth, async (req, res, next) => {
  try {
    const id = Number.parseInt(req.params.id, 10);
    const deleted = await mutateData((data) => {
      const before = data.projects.length;
      data.projects = data.projects.filter((p) => p.id !== id);
      const found = data.projects.length !== before;
      return { result: found, changed: found };
    });
    if (!deleted) return res.status(404).json({ error: 'Not found' });
    return res.status(204).end();
  } catch (err) {
    return next(err);
  }
});

// Image upload endpoint (auth checked BEFORE multer processes the file)
app.post('/api/upload', adminMutationLimiter, adminAuth, (req, res) => {
  upload.single('image')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return res.status(413).json({ error: 'Ukuran file maksimal 5MB' });
        }
        return res.status(400).json({ error: err.message || 'Upload gagal' });
      }
      const status = err.statusCode || 400;
      return res.status(status).json({ error: err.message || 'Upload gagal' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    return res.json({ url: `/uploads/${req.file.filename}` });
  });
});

// Global error handler (ensure JSON response, never HTML stack trace)
app.use((err, req, res, _next) => {
  void _next;
  console.error('[ERROR]', err);
  const status = err.statusCode || 500;
  res.status(status).json({
    error: config.IS_PRODUCTION ? 'Internal server error' : err.message || 'Internal server error',
  });
});

let server = null;

function startServer() {
  server = app.listen(config.PORT, config.HOST, () => {
    console.log(
      `Backend running on http://${config.HOST}:${config.PORT} (env=${config.NODE_ENV}, dataDir=${config.DATA_DIR})`
    );
  });

  const gracefulShutdown = async (signal) => {
    console.log(`[SHUTDOWN] Received ${signal}. Closing server gracefully...`);
    const forceTimer = setTimeout(() => {
      console.error('[SHUTDOWN] Forced exit after timeout.');
      process.exit(1);
    }, 10000);
    forceTimer.unref();

    server.close(async () => {
      try {
        await flushWrites();
        console.log('[SHUTDOWN] Pending writes flushed. Goodbye.');
        process.exit(0);
      } catch (err) {
        console.error('[SHUTDOWN] Error while flushing writes:', err);
        process.exit(1);
      }
    });
  };

  process.on('SIGINT', () => gracefulShutdown('SIGINT'));
  process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
  return server;
}

if (require.main === module) {
  startServer();
}

module.exports = { app, startServer };
