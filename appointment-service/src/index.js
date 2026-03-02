require('dotenv').config();
const express = require('express');
const cors = require('cors');
const axios = require('axios');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres-appointment',
  database: process.env.DB_NAME || 'appointments_db',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASS || 'password',
});

const BILLING_URL       = process.env.BILLING_SERVICE_URL       || 'http://billing-service:3003';
const NOTIFICATION_URL  = process.env.NOTIFICATION_SERVICE_URL  || 'http://notification-service:3007';

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS appointments (
      id           SERIAL PRIMARY KEY,
      patient_id   INTEGER NOT NULL,
      patient_name VARCHAR(200),
      doctor_name  VARCHAR(150) NOT NULL,
      specialty    VARCHAR(100),
      date_time    TIMESTAMP NOT NULL,
      duration_min INTEGER DEFAULT 30,
      reason       TEXT,
      status       VARCHAR(20) DEFAULT 'scheduled',
      room         VARCHAR(50),
      notes        TEXT,
      created_at   TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log('✅ Appointments DB ready');
}

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'appointment-service' }));

app.get('/appointments', async (req, res) => {
  try {
    const { status, date } = req.query;
    let q = 'SELECT * FROM appointments WHERE 1=1';
    const params = [];
    if (status) { params.push(status); q += ` AND status=$${params.length}`; }
    if (date)   { params.push(date);   q += ` AND DATE(date_time)=$${params.length}`; }
    q += ' ORDER BY date_time ASC';
    const result = await pool.query(q, params);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/appointments/stats/today', async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT COUNT(*) as total,
        COUNT(CASE WHEN status='scheduled' THEN 1 END) as scheduled,
        COUNT(CASE WHEN status='completed' THEN 1 END) as completed,
        COUNT(CASE WHEN status='cancelled' THEN 1 END) as cancelled
      FROM appointments WHERE DATE(date_time) = CURRENT_DATE
    `);
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/appointments/patient/:pid', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM appointments WHERE patient_id=$1 ORDER BY date_time DESC', [req.params.pid]);
    res.json(result.rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/appointments/:id', async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM appointments WHERE id=$1', [req.params.id]);
    if (!result.rows.length) return res.status(404).json({ error: 'Rendez-vous introuvable' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/appointments', async (req, res) => {
  const { patient_id, patient_name, doctor_name, specialty, date_time, duration_min, reason, room, notes } = req.body;
  try {
    const result = await pool.query(
      `INSERT INTO appointments (patient_id,patient_name,doctor_name,specialty,date_time,duration_min,reason,room,notes)
       VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9) RETURNING *`,
      [patient_id, patient_name, doctor_name, specialty, date_time, duration_min || 30, reason, room, notes]
    );
    const appt = result.rows[0];

    // → Billing: generate invoice (REST sync)
    try {
      await axios.post(`${BILLING_URL}/invoices`, {
        patient_id, appointment_id: appt.id,
        service_type: specialty || 'Consultation',
        description: `Consultation - ${doctor_name}`,
        amount: 150.00,
      });
    } catch (e) { console.warn('Billing unreachable:', e.message); }

    // → Notification (async, fire and forget)
    axios.post(`${NOTIFICATION_URL}/notifications`, {
      type: 'appointment_created',
      patient_id,
      patient_name,
      message: `Votre rendez-vous avec ${doctor_name} est confirmé le ${new Date(date_time).toLocaleString('fr-FR')}`,
    }).catch(() => {});

    res.status(201).json(appt);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/appointments/:id', async (req, res) => {
  const { status, notes, doctor_name, date_time, room } = req.body;
  try {
    const result = await pool.query(
      `UPDATE appointments SET status=COALESCE($1,status),notes=COALESCE($2,notes),
       doctor_name=COALESCE($3,doctor_name),date_time=COALESCE($4::timestamp,date_time),room=COALESCE($5,room)
       WHERE id=$6 RETURNING *`,
      [status, notes, doctor_name, date_time, room, req.params.id]
    );
    if (!result.rows.length) return res.status(404).json({ error: 'Introuvable' });
    res.json(result.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.delete('/appointments/:id', async (req, res) => {
  try {
    await pool.query("UPDATE appointments SET status='cancelled' WHERE id=$1", [req.params.id]);
    res.json({ message: 'Rendez-vous annulé' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const PORT = process.env.PORT || 3002;
app.listen(PORT, async () => { await initDB(); console.log(`📅 Appointment Service on port ${PORT}`); });
