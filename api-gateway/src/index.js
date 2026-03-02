require('dotenv').config();
const express = require('express');
const proxy = require('express-http-proxy');
const jwt = require('jsonwebtoken');
const cors = require('cors');
const morgan = require('morgan');

const app = express();
app.use(cors());
app.use(morgan('combined'));
app.use(express.json());

const JWT_SECRET = process.env.JWT_SECRET || 'myheart_secret_key_2024';

// ─── Service URLs ─────────────────────────────────────────────────────────────
const SERVICES = {
  auth:           process.env.AUTH_SERVICE_URL           || 'http://auth-service:3000',
  patients:       process.env.PATIENT_SERVICE_URL        || 'http://patient-service:3001',
  appointments:   process.env.APPOINTMENT_SERVICE_URL    || 'http://appointment-service:3002',
  billing:        process.env.BILLING_SERVICE_URL        || 'http://billing-service:3003',
  laboratory:     process.env.LABORATORY_SERVICE_URL     || 'http://laboratory-service:3004',
  records:        process.env.RECORDS_SERVICE_URL        || 'http://medical-records-service:3005',
  pharmacy:       process.env.PHARMACY_SERVICE_URL       || 'http://pharmacy-service:3006',
  notifications:  process.env.NOTIFICATION_SERVICE_URL  || 'http://notification-service:3007',
};

// ─── JWT Auth Middleware ───────────────────────────────────────────────────────
function authenticate(req, res, next) {
  const authHeader = req.headers['authorization'];
  const token = authHeader && authHeader.split(' ')[1];
  if (!token) return res.status(401).json({ error: 'Token manquant' });
  try {
    req.user = jwt.verify(token, JWT_SECRET);
    next();
  } catch {
    res.status(403).json({ error: 'Token invalide ou expiré' });
  }
}

// ─── Health check ─────────────────────────────────────────────────────────────
app.get('/health', (req, res) => res.json({ 
  status: 'ok', service: 'api-gateway',
  services: Object.keys(SERVICES) 
}));

// ─── Public routes (no auth needed) ──────────────────────────────────────────
app.use('/api/auth', proxy(SERVICES.auth, {
  proxyReqPathResolver: req => `/auth${req.url}`,
}));

// ─── Protected routes ─────────────────────────────────────────────────────────
const proxyWithAuth = (target, pathPrefix) =>
  proxy(target, {
    proxyReqPathResolver: req => `${pathPrefix}${req.url}`,
    proxyReqOptDecorator: (proxyReqOpts, srcReq) => {
      proxyReqOpts.headers['x-user-id']   = srcReq.user?.id   || '';
      proxyReqOpts.headers['x-user-role'] = srcReq.user?.role || '';
      proxyReqOpts.headers['x-user-name'] = srcReq.user?.name || '';
      return proxyReqOpts;
    },
  });

app.use('/api/patients',      authenticate, proxyWithAuth(SERVICES.patients,      '/patients'));
app.use('/api/appointments',  authenticate, proxyWithAuth(SERVICES.appointments,  '/appointments'));
app.use('/api/billing',       authenticate, proxyWithAuth(SERVICES.billing,       '/invoices'));
app.use('/api/laboratory',    authenticate, proxyWithAuth(SERVICES.laboratory,    '/reports'));
app.use('/api/records',       authenticate, proxyWithAuth(SERVICES.records,       '/records'));
app.use('/api/pharmacy',      authenticate, proxyWithAuth(SERVICES.pharmacy,      '/prescriptions'));
app.use('/api/notifications', authenticate, proxyWithAuth(SERVICES.notifications, '/notifications'));

// ─── 404 ─────────────────────────────────────────────────────────────────────
app.use((req, res) => res.status(404).json({ error: 'Route non trouvée' }));

const PORT = process.env.PORT || 8080;
app.listen(PORT, () => console.log(`🌐 API Gateway running on port ${PORT}`));
