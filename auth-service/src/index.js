require('dotenv').config();
const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'myheart_secret_key_2024';
const JWT_EXPIRES = process.env.JWT_EXPIRES || '24h';

const pool = new Pool({
  host:     process.env.DB_HOST     || 'postgres-auth',
  port:     process.env.DB_PORT     || 5432,
  database: process.env.DB_NAME     || 'auth_db',
  user:     process.env.DB_USER     || 'admin',
  password: process.env.DB_PASS     || 'password',
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id         SERIAL PRIMARY KEY,
      name       VARCHAR(150) NOT NULL,
      email      VARCHAR(150) UNIQUE NOT NULL,
      password   VARCHAR(255) NOT NULL,
      role       VARCHAR(30)  NOT NULL DEFAULT 'staff',
      department VARCHAR(100),
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  // Seed default admin
  const admin = await pool.query("SELECT id FROM users WHERE email='admin@myheart.com'");
  if (admin.rows.length === 0) {
    const hashed = await bcrypt.hash('Admin@1234', 10);
    await pool.query(
      `INSERT INTO users (name, email, password, role) VALUES ('Administrateur', 'admin@myheart.com', $1, 'admin')`,
      [hashed]
    );
    console.log('✅ Admin seeded → admin@myheart.com / Admin@1234');
  }
  console.log('✅ Auth DB ready');
}

// ─── ROUTES ───────────────────────────────────────────────────────────────────

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'auth-service' }));

// Register
app.post('/auth/register', async (req, res) => {
  const { name, email, password, role, department } = req.body;
  if (!name || !email || !password) return res.status(400).json({ error: 'Champs requis manquants' });
  try {
    const hashed = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (name, email, password, role, department) VALUES ($1,$2,$3,$4,$5) RETURNING id,name,email,role,department',
      [name, email, hashed, role || 'staff', department]
    );
    const user = result.rows[0];
    const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
    res.status(201).json({ token, user });
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email déjà utilisé' });
    res.status(500).json({ error: err.message });
  }
});

// Login
app.post('/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ error: 'Email et mot de passe requis' });
  try {
    const result = await pool.query('SELECT * FROM users WHERE email=$1', [email]);
    if (result.rows.length === 0) return res.status(401).json({ error: 'Identifiants invalides' });
    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password);
    if (!valid) return res.status(401).json({ error: 'Identifiants invalides' });
    const token = jwt.sign({ id: user.id, name: user.name, email: user.email, role: user.role }, JWT_SECRET, { expiresIn: JWT_EXPIRES });
    res.json({ token, user: { id: user.id, name: user.name, email: user.email, role: user.role, department: user.department } });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// Get profile (for token validation)
app.get('/auth/me', async (req, res) => {
  const token = req.headers['authorization']?.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token manquant' });
  try {
    const user = jwt.verify(token, JWT_SECRET);
    res.json(user);
  } catch {
    res.status(403).json({ error: 'Token invalide' });
  }
});

// List users (admin)
app.get('/auth/users', async (req, res) => {
  try {
    const result = await pool.query('SELECT id,name,email,role,department,created_at FROM users ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, async () => {
  await initDB();
  console.log(`🔐 Auth Service running on port ${PORT}`);
});
