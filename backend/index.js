// backend/index.js
const express = require('express');
const cors = require('cors');
const fs = require('fs');
const path = require('path');
const multer = require('multer');

const DATA_FILE = path.join(__dirname, 'data.json');
const UPLOADS_DIR = path.join(__dirname, 'uploads');

// Ensure uploads directory exists
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

function loadData() {
  const raw = fs.readFileSync(DATA_FILE, 'utf-8');
  return JSON.parse(raw);
}
function saveData(data) {
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2), 'utf-8');
}

// Multer config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, UPLOADS_DIR),
  filename: (req, file, cb) => {
    const uniqueName = Date.now() + '-' + file.originalname.replace(/\s+/g, '-');
    cb(null, uniqueName);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB max
  fileFilter: (req, file, cb) => {
    // Accept any image type
    if (file.mimetype.startsWith('image/')) {
      return cb(null, true);
    }
    cb(new Error('Hanya file gambar yang diizinkan'));
  }
});

const app = express();
app.use(cors());
app.use(express.json());

// Serve uploaded files statically
app.use('/uploads', express.static(UPLOADS_DIR));

// Profile endpoint
app.get('/api/profile', (req, res) => {
  const { profile } = loadData();
  res.json(profile || { image: '/default-profile.png' });
});

// Update profile image (expects { image } in body)
app.put('/api/profile', adminAuth, express.json(), (req, res) => {
  const data = loadData();
  const { image } = req.body;
  if (!image) {
    return res.status(400).json({ error: 'Field image required' });
  }
  data.profile = { image };
  saveData(data);
  res.json(data.profile);
});

// Simple token‑based auth for admin routes
const ADMIN_TOKEN = 'admin-secret-token';
function adminAuth(req, res, next) {
  const token = req.headers['x-admin-token'];
  if (token === ADMIN_TOKEN) return next();
  res.status(401).json({ error: 'Unauthorized' });
}

// READ endpoints (public)
app.get('/api/education', (req, res) => {
  const { educationHistory } = loadData();
  res.json(educationHistory);
});
app.get('/api/skills', (req, res) => {
  const { skills } = loadData();
  res.json(skills);
});
app.get('/api/projects', (req, res) => {
  const { projects } = loadData();
  res.json(projects);
});

// ADMIN CRUD endpoints (protected)
app.post('/api/education', adminAuth, (req, res) => {
  const data = loadData();
  const newItem = { id: Date.now(), ...req.body };
  data.educationHistory.push(newItem);
  saveData(data);
  res.status(201).json(newItem);
});
app.put('/api/education/:id', adminAuth, (req, res) => {
  const data = loadData();
  const id = parseInt(req.params.id);
  const index = data.educationHistory.findIndex(e => e.id === id);
  if (index === -1) return res.status(404).json({ error: 'Not found' });
  data.educationHistory[index] = { ...data.educationHistory[index], ...req.body };
  saveData(data);
  res.json(data.educationHistory[index]);
});
app.delete('/api/education/:id', adminAuth, (req, res) => {
  const data = loadData();
  const id = parseInt(req.params.id);
  const before = data.educationHistory.length;
  data.educationHistory = data.educationHistory.filter(e => e.id !== id);
  if (data.educationHistory.length === before) return res.status(404).json({ error: 'Not found' });
  saveData(data);
  res.status(204).end();
});

app.post('/api/skills', adminAuth, (req, res) => {
  const data = loadData();
  const newItem = { id: Date.now(), ...req.body };
  data.skills.push(newItem);
  saveData(data);
  res.status(201).json(newItem);
});
app.put('/api/skills/:id', adminAuth, (req, res) => {
  const data = loadData();
  const id = parseInt(req.params.id);
  const index = data.skills.findIndex(s => s.id === id);
  if (index === -1) return res.status(404).json({ error: 'Not found' });
  data.skills[index] = { ...data.skills[index], ...req.body };
  saveData(data);
  res.json(data.skills[index]);
});
app.delete('/api/skills/:id', adminAuth, (req, res) => {
  const data = loadData();
  const id = parseInt(req.params.id);
  const before = data.skills.length;
  data.skills = data.skills.filter(s => s.id !== id);
  if (data.skills.length === before) return res.status(404).json({ error: 'Not found' });
  saveData(data);
  res.status(204).end();
});

app.post('/api/projects', adminAuth, (req, res) => {
  const data = loadData();
  const newItem = { id: Date.now(), ...req.body };
  data.projects.push(newItem);
  saveData(data);
  res.status(201).json(newItem);
});
app.put('/api/projects/:id', adminAuth, (req, res) => {
  const data = loadData();
  const id = parseInt(req.params.id);
  const index = data.projects.findIndex(p => p.id === id);
  if (index === -1) return res.status(404).json({ error: 'Not found' });
  data.projects[index] = { ...data.projects[index], ...req.body };
  saveData(data);
  res.json(data.projects[index]);
});
app.delete('/api/projects/:id', adminAuth, (req, res) => {
  const data = loadData();
  const id = parseInt(req.params.id);
  const before = data.projects.length;
  data.projects = data.projects.filter(p => p.id !== id);
  if (data.projects.length === before) return res.status(404).json({ error: 'Not found' });
  saveData(data);
  res.status(204).end();
});

// Image upload endpoint
app.post('/api/upload', (req, res) => {
  // Manual auth check (before multer processes the file)
  const token = req.headers['x-admin-token'];
  if (token !== ADMIN_TOKEN) {
    return res.status(401).json({ error: 'Unauthorized' });
  }

  upload.single('image')(req, res, (err) => {
    if (err) {
      console.error('Multer error:', err);
      return res.status(400).json({ error: err.message || 'Upload gagal' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file uploaded' });
    }
    const imageUrl = `/uploads/${req.file.filename}`;
    res.json({ url: imageUrl });
  });
});

// Start server for local development
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`Backend running on http://localhost:${PORT}`);
});

module.exports = app;