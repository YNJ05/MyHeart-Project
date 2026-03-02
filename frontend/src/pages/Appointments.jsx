import React, { useState, useEffect } from 'react';
import { appointmentAPI, patientAPI } from '../api';

const SPECIALTIES = ['Médecine générale','Cardiologie','Neurologie','Pédiatrie','Chirurgie','Orthopédie','Dermatologie','Ophtalmologie','Radiologie','Urgences','Gynécologie'];
const empty = { patient_id:'', patient_name:'', doctor_name:'', specialty:'', date_time:'', duration_min:30, reason:'', room:'' };

const STATUS = {
  scheduled: { label:'Planifié',   cls:'badge-blue' },
  completed:  { label:'Terminé',   cls:'badge-teal' },
  cancelled:  { label:'Annulé',    cls:'badge-red'  },
};

export default function Appointments() {
  const [appts, setAppts]     = useState([]);
  const [patients, setPatients] = useState([]);
  const [modal, setModal]     = useState(false);
  const [form, setForm]       = useState(empty);
  const [filter, setFilter]   = useState('');
  const [loading, setLoading] = useState(false);

  const load = () => {
    const p = filter ? { status: filter } : {};
    appointmentAPI.getAll(p).then(r => setAppts(r.data)).catch(() => {});
    patientAPI.getAll().then(r => setPatients(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, [filter]);

  const submit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const p = patients.find(p => p.id === parseInt(form.patient_id));
      await appointmentAPI.create({ ...form, patient_name: p ? `${p.first_name} ${p.last_name}` : '' });
      setModal(false); setForm(empty); load();
    } catch (err) { alert(err.response?.data?.error || err.message); }
    setLoading(false);
  };

  const complete = async id => { await appointmentAPI.update(id, { status: 'completed' }); load(); };
  const cancel   = async id => { if (window.confirm('Annuler ce rendez-vous ?')) { await appointmentAPI.cancel(id); load(); } };
  const f = (k, v) => setForm(p => ({...p, [k]: v}));

  return (
    <div>
      <div className="page-header page-header-row">
        <div><h2>📅 Rendez-vous</h2><p>{appts.length} rendez-vous</p></div>
        <div style={{display:'flex', gap:10}}>
          <select style={{width:'auto', padding:'9px 14px'}} value={filter} onChange={e => setFilter(e.target.value)}>
            <option value="">Tous les statuts</option>
            <option value="scheduled">Planifiés</option>
            <option value="completed">Terminés</option>
            <option value="cancelled">Annulés</option>
          </select>
          <button className="btn btn-primary" onClick={() => setModal(true)}>+ Nouveau RDV</button>
        </div>
      </div>

      <div className="card">
        <div className="table-wrap">
          {appts.length === 0 ? <div className="empty-state"><div className="empty-icon">📅</div><p>Aucun rendez-vous.</p></div> : (
            <table>
              <thead><tr><th>Patient</th><th>Médecin</th><th>Spécialité</th><th>Date / Heure</th><th>Salle</th><th>Statut</th><th>Actions</th></tr></thead>
              <tbody>
                {appts.map(a => (
                  <tr key={a.id}>
                    <td><strong>{a.patient_name || `#${a.patient_id}`}</strong></td>
                    <td>{a.doctor_name}</td>
                    <td><span className="badge badge-blue">{a.specialty || 'Général'}</span></td>
                    <td style={{fontSize:12}}>{new Date(a.date_time).toLocaleString('fr-FR')}</td>
                    <td style={{color:'var(--text3)'}}>{a.room || '—'}</td>
                    <td><span className={`badge ${STATUS[a.status]?.cls || 'badge-gray'}`}>{STATUS[a.status]?.label || a.status}</span></td>
                    <td>
                      {a.status === 'scheduled' && (
                        <div style={{display:'flex', gap:6}}>
                          <button className="btn btn-success btn-sm" onClick={() => complete(a.id)}>✓ Terminé</button>
                          <button className="btn btn-danger btn-sm"  onClick={() => cancel(a.id)}>✕</button>
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">📅 Nouveau Rendez-vous</div>
            <form onSubmit={submit}>
              <div className="form-group">
                <label>Patient *</label>
                <select required value={form.patient_id} onChange={e => f('patient_id', e.target.value)}>
                  <option value="">-- Sélectionner --</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div className="form-grid">
                <div className="form-group"><label>Médecin *</label><input required value={form.doctor_name} onChange={e => f('doctor_name', e.target.value)} placeholder="Dr. Martin" /></div>
                <div className="form-group"><label>Spécialité</label><select value={form.specialty} onChange={e => f('specialty', e.target.value)}><option value="">--</option>{SPECIALTIES.map(s => <option key={s}>{s}</option>)}</select></div>
                <div className="form-group"><label>Date et heure *</label><input type="datetime-local" required value={form.date_time} onChange={e => f('date_time', e.target.value)} /></div>
                <div className="form-group"><label>Durée (min)</label><input type="number" value={form.duration_min} onChange={e => f('duration_min', e.target.value)} min={15} step={15} /></div>
                <div className="form-group"><label>Salle</label><input value={form.room} onChange={e => f('room', e.target.value)} placeholder="Salle 101" /></div>
              </div>
              <div className="form-group"><label>Motif</label><textarea rows={2} value={form.reason} onChange={e => f('reason', e.target.value)} /></div>
              <div style={{background:'rgba(0,212,170,0.06)', border:'1px solid rgba(0,212,170,0.15)', borderRadius:8, padding:'10px 14px', fontSize:12, color:'var(--text2)', marginBottom:16}}>
                ℹ️ Une facture sera automatiquement générée par le <strong>Billing Service</strong> (communication REST synchrone).
              </div>
              <div style={{display:'flex', gap:10, justifyContent:'flex-end'}}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? '...' : 'Créer le rendez-vous'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
