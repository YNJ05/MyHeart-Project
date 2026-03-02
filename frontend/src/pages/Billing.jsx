import React, { useState, useEffect } from 'react';
import { billingAPI } from '../api';

export default function Billing() {
  const [invoices, setInvoices] = useState([]);
  const [stats, setStats] = useState({});
  const [filter, setFilter] = useState('');

  const load = () => {
    billingAPI.getAll().then(r => setInvoices(r.data)).catch(() => {});
    billingAPI.stats().then(r => setStats(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const pay = async (id) => {
    const m = window.prompt('Méthode (card, cash, virement):', 'card');
    if (!m) return;
    await billingAPI.pay(id, { payment_method: m }); load();
  };

  const filtered = filter ? invoices.filter(i => i.status === filter) : invoices;
  const fmt = n => `${parseFloat(n||0).toFixed(2)} €`;

  return (
    <div>
      <div className="page-header"><h2>💳 Facturation</h2><p>Gestion des factures et paiements</p></div>

      <div style={{display:'grid', gridTemplateColumns:'repeat(3,1fr)', gap:16, marginBottom:24}}>
        {[
          { label:'Total facturé',    value:fmt(stats.total_amount),   sub:`${stats.total_invoices||0} factures`,    color:'teal'   },
          { label:'Montant encaissé', value:fmt(stats.paid_amount),    sub:`${stats.paid_count||0} payées`,          color:'green'  },
          { label:'En attente',       value:fmt(stats.pending_amount), sub:`${stats.pending_count||0} impayées`,     color:'orange' },
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-value" style={{fontSize:24}}>{s.value}</div>
            <div className="stat-label">{s.label}</div>
            <div className="stat-sub">{s.sub}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Toutes les factures</span>
          <select style={{width:'auto', padding:'7px 12px'}} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">Tous</option><option value="pending">En attente</option><option value="paid">Payées</option>
          </select>
        </div>
        <div className="table-wrap">
          {filtered.length === 0 ? <div className="empty-state"><div className="empty-icon">💳</div><p>Aucune facture.</p></div> : (
            <table>
              <thead><tr><th>ID</th><th>Patient</th><th>Service</th><th>Montant HT</th><th>TVA 20%</th><th>Total TTC</th><th>Statut</th><th>Date</th><th>Actions</th></tr></thead>
              <tbody>
                {filtered.map(i => (
                  <tr key={i.id}>
                    <td><span className="badge badge-gray">#{i.id}</span></td>
                    <td>Patient #{i.patient_id}</td>
                    <td style={{color:'var(--text2)'}}>{i.service_type}</td>
                    <td>{fmt(i.amount)}</td>
                    <td style={{color:'var(--text3)'}}>{fmt(i.tax_amount)}</td>
                    <td><strong>{fmt(i.total_amount)}</strong></td>
                    <td><span className={`badge ${i.status==='paid'?'badge-teal':'badge-yellow'}`}>{i.status==='paid'?'Payée':'En attente'}</span></td>
                    <td style={{fontSize:12, color:'var(--text3)'}}>{new Date(i.created_at).toLocaleDateString('fr-FR')}</td>
                    <td>
                      {i.status === 'pending' && <button className="btn btn-success btn-sm" onClick={() => pay(i.id)}>💳 Payer</button>}
                      {i.status === 'paid' && <span style={{fontSize:12, color:'var(--text3)'}}>{i.payment_method}</span>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </div>
  );
}
