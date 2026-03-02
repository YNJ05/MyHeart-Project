require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres-billing',
  database: process.env.DB_NAME || 'billing_db',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASS || 'password',
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS invoices (
      id             SERIAL PRIMARY KEY,
      patient_id     INTEGER NOT NULL,
      appointment_id INTEGER,
      service_type   VARCHAR(100) NOT NULL,
      description    TEXT,
      amount         DECIMAL(10,2) NOT NULL,
      tax_amount     DECIMAL(10,2) DEFAULT 0,
      total_amount   DECIMAL(10,2),
      status         VARCHAR(20) DEFAULT 'pending',
      payment_method VARCHAR(50),
      paid_at        TIMESTAMP,
      due_date       DATE DEFAULT (CURRENT_DATE + 30),
      created_at     TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log('✅ Billing DB ready');
}

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'billing-service' }));

app.get('/invoices', async (req, res) => {
  try {
    const { status } = req.query;
    let q = 'SELECT * FROM invoices';
    const p = [];
    if (status) { p.push(status); q += ' WHERE status=$1'; }
    q += ' ORDER BY created_at DESC';
    res.json((await pool.query(q, p)).rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/invoices/stats/summary', async (req, res) => {
  try {
    const r = await pool.query(`
      SELECT 
        COUNT(*) as total_invoices,
        COALESCE(SUM(total_amount),0) as total_amount,
        COALESCE(SUM(CASE WHEN status='paid'    THEN total_amount ELSE 0 END),0) as paid_amount,
        COALESCE(SUM(CASE WHEN status='pending' THEN total_amount ELSE 0 END),0) as pending_amount,
        COUNT(CASE WHEN status='pending' THEN 1 END) as pending_count,
        COUNT(CASE WHEN status='paid' THEN 1 END) as paid_count
      FROM invoices
    `);
    res.json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/invoices/patient/:pid', async (req, res) => {
  try {
    res.json((await pool.query('SELECT * FROM invoices WHERE patient_id=$1 ORDER BY created_at DESC', [req.params.pid])).rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/invoices/:id', async (req, res) => {
  try {
    const r = await pool.query('SELECT * FROM invoices WHERE id=$1', [req.params.id]);
    if (!r.rows.length) return res.status(404).json({ error: 'Facture introuvable' });
    res.json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/invoices', async (req, res) => {
  const { patient_id, appointment_id, service_type, description, amount } = req.body;
  const taxAmount = parseFloat(amount) * 0.20;
  const totalAmount = parseFloat(amount) + taxAmount;
  try {
    const r = await pool.query(
      `INSERT INTO invoices (patient_id,appointment_id,service_type,description,amount,tax_amount,total_amount)
       VALUES ($1,$2,$3,$4,$5,$6,$7) RETURNING *`,
      [patient_id, appointment_id, service_type, description, amount, taxAmount.toFixed(2), totalAmount.toFixed(2)]
    );
    res.status(201).json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/invoices/:id/pay', async (req, res) => {
  const { payment_method } = req.body;
  try {
    const r = await pool.query(
      `UPDATE invoices SET status='paid',payment_method=$1,paid_at=NOW() WHERE id=$2 RETURNING *`,
      [payment_method || 'card', req.params.id]
    );
    if (!r.rows.length) return res.status(404).json({ error: 'Facture introuvable' });
    res.json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const PORT = process.env.PORT || 3003;
app.listen(PORT, async () => { await initDB(); console.log(`💳 Billing Service on port ${PORT}`); });
