require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres-pharmacy',
  database: process.env.DB_NAME || 'pharmacy_db',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASS || 'password',
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS prescriptions (
      id             SERIAL PRIMARY KEY,
      patient_id     INTEGER NOT NULL,
      patient_name   VARCHAR(200),
      doctor_name    VARCHAR(150) NOT NULL,
      medications    JSONB NOT NULL,
      diagnosis      TEXT,
      issue_date     DATE DEFAULT CURRENT_DATE,
      expiry_date    DATE,
      status         VARCHAR(20) DEFAULT 'active',
      dispensed_at   TIMESTAMP,
      notes          TEXT,
      created_at     TIMESTAMP DEFAULT NOW()
    );
    CREATE TABLE IF NOT EXISTS inventory (
      id           SERIAL PRIMARY KEY,
      name         VARCHAR(200) NOT NULL,
      generic_name VARCHAR(200),
      category     VARCHAR(100),
      dosage       VARCHAR(100),
      unit         VARCHAR(50),
      stock        INTEGER DEFAULT 0,
      min_stock    INTEGER DEFAULT 10,
      price        DECIMAL(10,2),
      expiry_date  DATE,
      updated_at   TIMESTAMP DEFAULT NOW()
    )
  `);

  // Seed some inventory
  const inv = await pool.query("SELECT id FROM inventory LIMIT 1");
  if (!inv.rows.length) {
    const meds = [
      ['Amoxicilline 500mg', 'Amoxicillin', 'Antibiotique', '500mg', 'gélule', 150, 20, 3.50],
      ['Paracétamol 1g', 'Paracetamol', 'Analgésique', '1g', 'comprimé', 500, 50, 1.20],
      ['Ibuprofène 400mg', 'Ibuprofen', 'Anti-inflammatoire', '400mg', 'comprimé', 200, 30, 2.10],
      ['Metformine 500mg', 'Metformin', 'Antidiabétique', '500mg', 'comprimé', 80, 15, 4.30],
      ['Oméprazole 20mg', 'Omeprazole', 'Anti-ulcéreux', '20mg', 'gélule', 120, 20, 5.80],
    ];
    for (const m of meds) {
      await pool.query(
        'INSERT INTO inventory (name,generic_name,category,dosage,unit,stock,min_stock,price) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
        m
      );
    }
  }
  console.log('✅ Pharmacy DB ready');
}

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'pharmacy-service' }));

// Prescriptions
app.get('/prescriptions', async (req, res) => {
  try {
    res.json((await pool.query('SELECT * FROM prescriptions ORDER BY created_at DESC')).rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/prescriptions/patient/:pid', async (req, res) => {
  try {
    res.json((await pool.query('SELECT * FROM prescriptions WHERE patient_id=$1 ORDER BY created_at DESC', [req.params.pid])).rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/prescriptions/:id', async (req, res) => {
  try {
    const r = await pool.query('SELECT * FROM prescriptions WHERE id=$1', [req.params.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Prescription introuvable' });
    res.json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/prescriptions', async (req, res) => {
  const { patient_id, patient_name, doctor_name, medications, diagnosis, expiry_date, notes } = req.body;
  try {
    const r = await pool.query(
      `INSERT INTO prescriptions (patient_id,patient_name,doctor_name,medications,diagnosis,expiry_date,notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [patient_id, patient_name, doctor_name, JSON.stringify(medications), diagnosis, expiry_date, notes]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/prescriptions/:id/dispense', async (req, res) => {
  try {
    const r = await pool.query(
      "UPDATE prescriptions SET status='dispensed',dispensed_at=NOW() WHERE id=$1 RETURNING *",
      [req.params.id]
    );
    res.json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

// Inventory
app.get('/inventory', async (req, res) => {
  try {
    res.json((await pool.query('SELECT * FROM inventory ORDER BY name')).rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/inventory/low-stock', async (req, res) => {
  try {
    res.json((await pool.query('SELECT * FROM inventory WHERE stock <= min_stock ORDER BY stock ASC')).rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/inventory/:id/stock', async (req, res) => {
  const { quantity } = req.body;
  try {
    const r = await pool.query(
      'UPDATE inventory SET stock=stock+$1,updated_at=NOW() WHERE id=$2 RETURNING *',
      [quantity, req.params.id]
    );
    res.json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const PORT = process.env.PORT || 3006;
app.listen(PORT, async () => { await initDB(); console.log(`💊 Pharmacy Service on port ${PORT}`); });
