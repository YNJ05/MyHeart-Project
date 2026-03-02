import React, { useState, useEffect } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { notificationAPI } from './api';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Patients from './pages/Patients';
import Appointments from './pages/Appointments';
import Billing from './pages/Billing';
import Laboratory from './pages/Laboratory';
import MedicalRecords from './pages/MedicalRecords';
import Pharmacy from './pages/Pharmacy';
import Notifications from './pages/Notifications';
import './App.css';

const PAGES = {
  dashboard:    { label: 'Tableau de bord',     icon: '🏠', component: Dashboard    },
  patients:     { label: 'Patients',             icon: '👥', component: Patients     },
  appointments: { label: 'Rendez-vous',          icon: '📅', component: Appointments },
  records:      { label: 'Dossiers Médicaux',    icon: '📋', component: MedicalRecords },
  billing:      { label: 'Facturation',          icon: '💳', component: Billing      },
  laboratory:   { label: 'Laboratoire',          icon: '🔬', component: Laboratory   },
  pharmacy:     { label: 'Pharmacie',            icon: '💊', component: Pharmacy     },
  notifications:{ label: 'Notifications',        icon: '🔔', component: Notifications },
};

function AppInner() {
  const { user, logout, isAuthenticated, loading } = useAuth();
  const [page, setPage]       = useState('dashboard');
  const [unread, setUnread]   = useState(0);
  const [notifOpen, setNotifOpen] = useState(false);

  useEffect(() => {
    if (!isAuthenticated) return;
    const fetch = () => notificationAPI.count().then(r => setUnread(r.data.count)).catch(() => {});
    fetch();
    const interval = setInterval(fetch, 15000);
    return () => clearInterval(interval);
  }, [isAuthenticated]);

  if (loading) return <div style={{minHeight:'100vh', display:'flex', alignItems:'center', justifyContent:'center', background:'var(--bg)', color:'var(--text2)'}}>⏳</div>;
  if (!isAuthenticated) return <Login />;

  const PageComponent = PAGES[page]?.component || Dashboard;
  const pageTitle     = PAGES[page]?.label || 'Tableau de bord';

  return (
    <div className="layout">
      {/* Sidebar */}
      <aside className="sidebar">
        <div className="sidebar-logo">
          <div className="logo-icon">❤️</div>
          <h1>MyHeart</h1>
          <p>Système Hospitalier</p>
        </div>

        <nav className="sidebar-nav">
          <div className="nav-section-label">Navigation</div>
          {Object.entries(PAGES).map(([key, p]) => (
            <div key={key} className={`nav-item ${page === key ? 'active' : ''}`}
              onClick={() => setPage(key)}>
              <span className="nav-icon">{p.icon}</span>
              {p.label}
              {key === 'notifications' && unread > 0 && (
                <span className="nav-badge">{unread}</span>
              )}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <div className="user-info">
            <div className="user-avatar">{user?.name?.[0]?.toUpperCase() || '?'}</div>
            <div>
              <div className="user-name">{user?.name}</div>
              <div className="user-role">{user?.role}</div>
            </div>
            <button className="logout-btn" onClick={logout} title="Déconnexion">⎋</button>
          </div>
        </div>
      </aside>

      {/* Main */}
      <div className="main">
        <header className="topbar">
          <div className="topbar-title">{PAGES[page]?.icon} {pageTitle}</div>
          <div className="topbar-right">
            <div style={{fontSize:12, color:'var(--text3)', background:'var(--bg3)', padding:'6px 12px', borderRadius:8, border:'1px solid var(--border)'}}>
              🌐 API Gateway :8080
            </div>
            <button
              onClick={() => setNotifOpen(!notifOpen)}
              style={{ position:'relative', background:'var(--bg3)', border:'1px solid var(--border)', borderRadius:8, padding:'7px 12px', cursor:'pointer', color:'var(--text)', fontSize:16 }}>
              🔔
              {unread > 0 && (
                <span style={{ position:'absolute', top:-6, right:-6, background:'var(--danger)', color:'#fff', borderRadius:'50%', width:18, height:18, fontSize:10, fontWeight:700, display:'flex', alignItems:'center', justifyContent:'center' }}>{unread}</span>
              )}
            </button>
          </div>
        </header>

        {/* Quick notif dropdown */}
        {notifOpen && (
          <div className="notif-panel">
            <div className="notif-header">
              <strong>Notifications</strong>
              <button className="btn btn-secondary btn-sm" onClick={() => { setPage('notifications'); setNotifOpen(false); }}>Tout voir</button>
            </div>
            <QuickNotifs />
          </div>
        )}

        <div className="content">
          <PageComponent />
        </div>
      </div>

      {notifOpen && <div style={{position:'fixed', inset:0, zIndex:49}} onClick={() => setNotifOpen(false)} />}
    </div>
  );
}

function QuickNotifs() {
  const [notifs, setNotifs] = useState([]);
  useEffect(() => { notificationAPI.unread().then(r => setNotifs(r.data.slice(0,5))).catch(() => {}); }, []);
  if (!notifs.length) return <div style={{padding:20, color:'var(--text3)', textAlign:'center', fontSize:13}}>Aucune nouvelle notification</div>;
  return notifs.map(n => (
    <div key={n.id} className="notif-item unread">
      <div className="notif-type">{n.type?.replace(/_/g,' ')}</div>
      <div className="notif-msg">{n.message}</div>
      <div className="notif-time">{new Date(n.created_at).toLocaleString('fr-FR')}</div>
    </div>
  ));
}

export default function App() {
  return <AuthProvider><AppInner /></AuthProvider>;
}
