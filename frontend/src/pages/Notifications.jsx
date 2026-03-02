import React, { useState, useEffect } from 'react';
import { notificationAPI } from '../api';

const TYPE_ICON = {
  appointment_created: '📅',
  appointment_cancelled: '❌',
  lab_ready: '🔬',
  billing_paid: '💳',
  prescription_dispensed: '💊',
  system: '🔔',
};

export default function Notifications() {
  const [notifs, setNotifs] = useState([]);
  const [filter, setFilter] = useState(false);

  const load = () => notificationAPI.getAll().then(r => setNotifs(r.data)).catch(() => {});
  useEffect(() => { load(); }, []);

  const markRead  = async id => { await notificationAPI.markRead(id); load(); };
  const markAll   = async ()  => { await notificationAPI.markAll(); load(); };

  const displayed = filter ? notifs.filter(n => !n.is_read) : notifs;
  const unread = notifs.filter(n => !n.is_read).length;

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h2>🔔 Notifications</h2>
          <p>{unread} non lue(s) sur {notifs.length} au total</p>
        </div>
        <div style={{display:'flex', gap:10}}>
          <button className={`btn ${filter ? 'btn-primary' : 'btn-secondary'}`} onClick={() => setFilter(!filter)}>
            {filter ? '● Seulement non lues' : '○ Toutes'}
          </button>
          {unread > 0 && <button className="btn btn-secondary" onClick={markAll}>✓ Tout marquer comme lu</button>}
        </div>
      </div>

      <div className="card" style={{padding:0, overflow:'hidden'}}>
        {displayed.length === 0 ? (
          <div className="empty-state"><div className="empty-icon">🔔</div><p>Aucune notification.</p></div>
        ) : displayed.map(n => (
          <div key={n.id} style={{
            padding:'16px 24px',
            borderBottom:'1px solid var(--border)',
            background: n.is_read ? 'transparent' : 'rgba(0,212,170,0.03)',
            display:'flex', alignItems:'flex-start', gap:14,
            transition: 'background 0.15s',
          }}>
            <div style={{fontSize:22, flexShrink:0}}>{TYPE_ICON[n.type] || '🔔'}</div>
            <div style={{flex:1}}>
              <div style={{display:'flex', alignItems:'center', gap:8, marginBottom:4}}>
                <span style={{fontSize:11, fontWeight:700, color:'var(--accent)', textTransform:'uppercase', letterSpacing:'0.5px'}}>{n.type?.replace(/_/g,' ')}</span>
                {!n.is_read && <span className="badge badge-teal" style={{fontSize:10}}>Nouveau</span>}
                {n.patient_name && <span style={{fontSize:12, color:'var(--text3)'}}>— {n.patient_name}</span>}
              </div>
              <div style={{color:'var(--text)', fontSize:14}}>{n.message}</div>
              <div style={{fontSize:11, color:'var(--text3)', marginTop:4}}>{new Date(n.created_at).toLocaleString('fr-FR')}</div>
            </div>
            {!n.is_read && (
              <button className="btn btn-secondary btn-sm" onClick={() => markRead(n.id)}>Marquer lu</button>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
