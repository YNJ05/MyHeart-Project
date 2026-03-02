import React, { useState, useEffect } from 'react';
import { patientAPI, appointmentAPI, billingAPI, labAPI, pharmacyAPI, notificationAPI } from '../api';

export default function Dashboard() {
  const [data, setData] = useState({});
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    Promise.allSettled([
      patientAPI.stats(),
      appointmentAPI.today(),
      billingAPI.stats(),
      labAPI.stats(),
      pharmacyAPI.getLowStock(),
      notificationAPI.count(),
    ]).then(([pt, ap, bl, lb, ph, nt]) => {
      setData({
        patients:     pt.status === 'fulfilled' ? pt.value.data : {},
        appointments: ap.status === 'fulfilled' ? ap.value.data : {},
        billing:      bl.status === 'fulfilled' ? bl.value.data : {},
        lab:          lb.status === 'fulfilled' ? lb.value.data : {},
        lowStock:     ph.status === 'fulfilled' ? ph.value.data.length : 0,
        notifCount:   nt.status === 'fulfilled' ? nt.value.data.count : 0,
      });
      setLoading(false);
    });
  }, []);

  if (loading) return <div className="loading">⏳ Chargement du tableau de bord...</div>;

  const { patients: pt, appointments: ap, billing: bl, lab: lb } = data;

  const stats = [
    { icon: '👥', label: 'Patients enregistrés',   value: pt.total || 0,           sub: `+${pt.new_this_month || 0} ce mois`,       color: 'teal'   },
    { icon: '📅', label: "Rendez-vous aujourd'hui", value: ap.total || 0,           sub: `${ap.scheduled || 0} planifiés`,           color: 'blue'   },
    { icon: '💳', label: 'Revenus (total)',          value: `${parseFloat(bl.total_amount||0).toFixed(0)}€`, sub: `${bl.pending_count||0} factures en attente`, color: 'purple' },
    { icon: '🔬', label: 'Rapports de labo',         value: lb.total || 0,          sub: `${lb.pending || 0} en cours`,              color: 'orange' },
    { icon: '💊', label: 'Stock faible (médicaments)',value: data.lowStock || 0,    sub: 'Réapprovisionnement requis',               color: 'pink'   },
    { icon: '✅', label: 'RDV terminés auj.',        value: ap.completed || 0,      sub: `${ap.cancelled || 0} annulés`,             color: 'green'  },
    { icon: '💰', label: 'Paiements reçus',          value: `${parseFloat(bl.paid_amount||0).toFixed(0)}€`, sub: `${bl.paid_count||0} factures payées`, color: 'cyan'   },
    { icon: '🔔', label: 'Notifications non lues',   value: data.notifCount || 0,   sub: 'Voir les notifications',                   color: 'red'    },
  ];

  const services = [
    { name: 'Auth Service',            port: 3000, db: 'PostgreSQL', tech: 'Node.js',  icon: '🔐', status: 'running' },
    { name: 'Patient Service',         port: 3001, db: 'PostgreSQL', tech: 'Node.js',  icon: '👥', status: 'running' },
    { name: 'Appointment Service',     port: 3002, db: 'PostgreSQL', tech: 'Node.js',  icon: '📅', status: 'running' },
    { name: 'Billing Service',         port: 3003, db: 'PostgreSQL', tech: 'Node.js',  icon: '💳', status: 'running' },
    { name: 'Laboratory Service',      port: 3004, db: 'MongoDB',    tech: 'FastAPI',  icon: '🔬', status: 'running' },
    { name: 'Medical Records Service', port: 3005, db: 'PostgreSQL', tech: 'Node.js',  icon: '📋', status: 'running' },
    { name: 'Pharmacy Service',        port: 3006, db: 'PostgreSQL', tech: 'Node.js',  icon: '💊', status: 'running' },
    { name: 'Notification Service',    port: 3007, db: 'PostgreSQL', tech: 'Node.js',  icon: '🔔', status: 'running' },
  ];

  return (
    <div>
      <div className="page-header">
        <h2>Tableau de bord</h2>
        <p>Vue d'ensemble du système MyHeart en temps réel</p>
      </div>

      <div className="stat-grid" style={{ gridTemplateColumns: 'repeat(4,1fr)' }}>
        {stats.map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-icon">{s.icon}</div>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">🏗️ Architecture des Microservices</span>
          <span className="badge badge-teal">● 8 services actifs</span>
        </div>

        {/* Gateway diagram */}
        <div style={{ background: 'var(--bg3)', borderRadius: 10, padding: '16px 20px', marginBottom: 16, border: '1px solid var(--border)', textAlign: 'center' }}>
          <div style={{ display: 'inline-flex', alignItems: 'center', gap: 12, background: 'rgba(0,153,255,0.1)', border: '1px solid rgba(0,153,255,0.3)', borderRadius: 8, padding: '10px 24px' }}>
            <span style={{ fontSize: 18 }}>🌐</span>
            <div>
              <div style={{ fontWeight: 700, color: 'var(--accent2)', fontFamily: 'var(--font-head)' }}>API Gateway</div>
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>Port 8080 · JWT Auth · Reverse Proxy</div>
            </div>
          </div>
          <div style={{ color: 'var(--text3)', fontSize: 20, margin: '8px 0' }}>↓</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4,1fr)', gap: 12 }}>
          {services.map(s => (
            <div key={s.name} style={{
              background: 'var(--bg3)', borderRadius: 10, padding: 14,
              border: '1px solid var(--border)', transition: 'border-color 0.2s',
              cursor: 'default',
            }}
              onMouseEnter={e => e.currentTarget.style.borderColor='var(--accent)'}
              onMouseLeave={e => e.currentTarget.style.borderColor='var(--border)'}
            >
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8 }}>
                <span style={{ fontSize: 16 }}>{s.icon}</span>
                <div style={{ width: 7, height: 7, borderRadius: '50%', background: 'var(--accent)' }} />
              </div>
              <div style={{ fontWeight: 700, fontSize: 12, color: 'var(--text)' }}>{s.name}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)', marginTop: 4 }}>:{s.port} · {s.tech}</div>
              <div style={{ fontSize: 11, color: 'var(--text3)' }}>🗄️ {s.db}</div>
            </div>
          ))}
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
        <div className="card">
          <div className="card-header"><span className="card-title">💱 Flux de communication</span></div>
          {[
            { from: 'Appointment Service', to: 'Billing Service',      type: 'REST Sync',  desc: 'Génération de facture automatique' },
            { from: 'Appointment Service', to: 'Notification Service', type: 'REST Async', desc: 'Envoi confirmation au patient' },
            { from: 'API Gateway',         to: 'Tous les services',    type: 'JWT Auth',   desc: 'Vérification token à chaque requête' },
          ].map((f, i) => (
            <div key={i} style={{ padding: '12px 0', borderBottom: i < 2 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                <code style={{ fontSize: 11 }}>{f.from}</code>
                <span style={{ color: 'var(--text3)' }}>→</span>
                <code style={{ fontSize: 11 }}>{f.to}</code>
                <span className={`badge ${f.type.includes('Sync') ? 'badge-blue' : f.type.includes('Async') ? 'badge-yellow' : 'badge-purple'}`} style={{ fontSize: 10 }}>{f.type}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text2)' }}>{f.desc}</div>
            </div>
          ))}
        </div>

        <div className="card">
          <div className="card-header"><span className="card-title">🗄️ Bases de données</span></div>
          {[
            { db: 'PostgreSQL', services: 'Auth, Patients, Appointments, Billing, Records, Pharmacy, Notifications', reason: 'Données relationnelles, cohérence ACID', icon: '🐘' },
            { db: 'MongoDB',    services: 'Laboratory Service',   reason: 'Données non structurées, scalabilité', icon: '🍃' },
          ].map((d, i) => (
            <div key={i} style={{ padding: '14px 0', borderBottom: i < 1 ? '1px solid var(--border)' : 'none' }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                <span style={{ fontSize: 18 }}>{d.icon}</span>
                <span style={{ fontWeight: 700, color: 'var(--text)' }}>{d.db}</span>
              </div>
              <div style={{ fontSize: 12, color: 'var(--text2)', marginBottom: 4 }}>Services : {d.services}</div>
              <div style={{ fontSize: 12, color: 'var(--text3)' }}>Raison : {d.reason}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
