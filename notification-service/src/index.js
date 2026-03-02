require('dotenv').config();
const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();
app.use(cors());
app.use(express.json());

const pool = new Pool({
  host: process.env.DB_HOST || 'postgres-notification',
  database: process.env.DB_NAME || 'notification_db',
  user: process.env.DB_USER || 'admin',
  password: process.env.DB_PASS || 'password',
});

async function initDB() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS notifications (
      id           SERIAL PRIMARY KEY,
      type         VARCHAR(50) NOT NULL,
      patient_id   INTEGER,
      patient_name VARCHAR(200),
      message      TEXT NOT NULL,
      channel      VARCHAR(20) DEFAULT 'system',
      is_read      BOOLEAN DEFAULT false,
      created_at   TIMESTAMP DEFAULT NOW()
    )
  `);
  console.log('✅ Notification DB ready');
}

app.get('/health', (req, res) => res.json({ status: 'ok', service: 'notification-service' }));

app.get('/notifications', async (req, res) => {
  try {
    const { unread } = req.query;
    let q = 'SELECT * FROM notifications';
    if (unread === 'true') q += ' WHERE is_read=false';
    q += ' ORDER BY created_at DESC LIMIT 50';
    res.json((await pool.query(q)).rows);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.get('/notifications/count/unread', async (req, res) => {
  try {
    const r = await pool.query("SELECT COUNT(*) as count FROM notifications WHERE is_read=false");
    res.json({ count: parseInt(r.rows[0].count) });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.post('/notifications', async (req, res) => {
  const { type, patient_id, patient_name, message, channel } = req.body;
  try {
    const r = await pool.query(
      'INSERT INTO notifications (type,patient_id,patient_name,message,channel) VALUES ($1,$2,$3,$4,$5) RETURNING *',
      [type, patient_id, patient_name, message, channel || 'system']
    );
    console.log(`🔔 Notification [${type}]: ${message}`);
    res.status(201).json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/notifications/:id/read', async (req, res) => {
  try {
    const r = await pool.query("UPDATE notifications SET is_read=true WHERE id=$1 RETURNING *", [req.params.id]);
    res.json(r.rows[0]);
  } catch (err) { res.status(500).json({ error: err.message }); }
});

app.put('/notifications/read/all', async (req, res) => {
  try {
    await pool.query("UPDATE notifications SET is_read=true WHERE is_read=false");
    res.json({ message: 'Toutes les notifications marquées comme lues' });
  } catch (err) { res.status(500).json({ error: err.message }); }
});

const PORT = process.env.PORT || 3007;
app.listen(PORT, async () => { await initDB(); console.log(`🔔 Notification Service on port ${PORT}`); });
