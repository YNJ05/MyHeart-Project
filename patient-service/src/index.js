require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres-patient',
  database: process.env.DB_NAME || 'patients_db',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASS || 'password',
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS patients (
      id           SERIAL PRIMARY KEY,
      first_name   VARCHAR(100) NOT NULL,
      last_name    VARCHAR(100) NOT NULL,
      email        VARCHAR(150) UNIQUE NOT NULL,
      phone        VARCHAR(20),
      birth_date   DATE,
      gender       VARCHAR(10),
      address      TEXT,
      blood_type   VARCHAR(5),
      allergies    TEXT,
      emergency_contact VARCHAR(200),
      insurance_number  VARCHAR(100),
      created_at   TIMESTAMP DEFAULT NOW(),
      updated_at   TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log('✅ Patients DB ready');
}

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'patient-service' }));

app.get('/patients', async (req, res) => {
  try {
    const { search } = req.query;
    let q = 'SELECT * FROM patients';
    let params = [];
    if (search) {
      q += ' WHERE first_name ILIKE $1 OR last_name ILIKE $1 OR email ILIKE $1';
      params = [`%${search}%`];
    }
    q += ' ORDER BY created_at DESC';
    const result = await pool.query(q, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/patients/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM patients WHERE id=$1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Patient introuvable' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/patients', async (req, res) => {
  const { first_name, last_name, email, phone, birth_date, gender, address, blood_type, allergies, emergency_contact, insurance_number } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO patients (first_name,last_name,email,phone,birth_date,gender,address,blood_type,allergies,emergency_contact,insurance_number)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [first_name, last_name, email, phone, birth_date, gender, address, blood_type, allergies, emergency_contact, insurance_number]
    );
    res.status(201).json(result.rows[0]);
  } catch (err) {
    if (err.code === '23505') return res.status(409).json({ error: 'Email déjà utilisé' });
    res.status(500).json({ error: err.message });
  }
});

app.put('/patients/:id', async (req, res) => {
  const { first_name, last_name, email, phone, birth_date, gender, address, blood_type, allergies, emergency_contact, insurance_number } = req.body;
  try {
    const result = await pool.query(
      `UPDATE patients SET first_name=$1,last_name=$2,email=$3,phone=$4,birth_date=$5,gender=$6,
       address=$7,blood_type=$8,allergies=$9,emergency_contact=$10,insurance_number=$11,updated_at=NOW()
       WHERE id=$12 RETURNING *`,
      [first_name, last_name, email, phone, birth_date, gender, address, blood_type, allergies, emergency_contact, insurance_number, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Patient introuvable' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/patients/:id', async (req, res) => {
  try {
    await pool.query('DELETE FROM patients WHERE id=$1', [req.params.id]);
    res.json({ message: 'Patient supprimé' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/patients/stats/summary', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT COUNT(*) as total,
        COUNT(CASE WHEN gender='M' THEN 1 END) as male,
        COUNT(CASE WHEN gender='F' THEN 1 END) as female,
        COUNT(CASE WHEN created_at > NOW() - INTERVAL '30 days' THEN 1 END) as new_this_month
      FROM patients
    `);
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const PORT = process.env.PORT || 3001;
app.listen(PORT, async () => { await initDB(); console.log(`👥 Patient Service on port ${PORT}`); });
