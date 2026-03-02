require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres-records',
  database: process.env.DB_NAME || 'records_db',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASS || 'password',
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS medical_records (
      id              SERIAL PRIMARY KEY,
      patient_id      INTEGER NOT NULL,
      appointment_id  INTEGER,
      doctor_name     VARCHAR(150),
      record_type     VARCHAR(50) NOT NULL,
      diagnosis       TEXT,
      symptoms        TEXT,
      treatment       TEXT,
      medications     TEXT,
      follow_up_date  DATE,
      is_confidential BOOLEAN DEFAULT false,
      notes           TEXT,
      created_at      TIMESTAMP DEFAULT NOW(),
      updated_at      TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log('✅ Medical Records DB ready');
}

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'medical-records-service' }));

app.get('/records', async (req, res) => {
  try {
    res.json((await pool.query('SELECT * FROM medical_records ORDER BY created_at DESC')).rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/records/patient/:pid', async (req, res) => {
  try {
    res.json((await pool.query(
      'SELECT * FROM medical_records WHERE patient_id=$1 ORDER BY created_at DESC',
      [req.params.pid]
    )).rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/records/:id', async (req, res) => {
  try {
    const r = await pool.query('SELECT * FROM medical_records WHERE id=$1', [req.params.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Dossier introuvable' });
    res.json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/records', async (req, res) => {
  const { patient_id, appointment_id, doctor_name, record_type, diagnosis, symptoms, treatment, medications, follow_up_date, is_confidential, notes } = req.body;
  try {
    const r = await pool.query(
      `INSERT INTO medical_records (patient_id,appointment_id,doctor_name,record_type,diagnosis,symptoms,treatment,medications,follow_up_date,is_confidential,notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [patient_id, appointment_id, doctor_name, record_type, diagnosis, symptoms, treatment, medications, follow_up_date, is_confidential, notes]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/records/:id', async (req, res) => {
  const { diagnosis, treatment, medications, notes, follow_up_date } = req.body;
  try {
    const r = await pool.query(
      `UPDATE medical_records SET diagnosis=COALESCE($1,diagnosis),treatment=COALESCE($2,treatment),
       medications=COALESCE($3,medications),notes=COALESCE($4,notes),
       follow_up_date=COALESCE($5::date,follow_up_date),updated_at=NOW()
       WHERE id=$6 RETURNING *`,
      [diagnosis, treatment, medications, notes, follow_up_date, req.params.id]
    );
    if (!r.rows.length) return res.status(404).json({ error: 'Introuvable' });
    res.json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const PORT = process.env.PORT || 3005;
app.listen(PORT, async () => { await initDB(); console.log(`📋 Medical Records Service on port ${PORT}`); });
