import React, { useState, useEffect } from 'react';
import { recordsAPI, patientAPI } from '../api';

const TYPES = ['Consultation','Hospitalisation','Urgences','Chirurgie','Suivi','Téléconsultation'];
const empty = { patient_id:'', doctor_name:'', record_type:'Consultation', diagnosis:'', symptoms:'', treatment:'', medications:'', follow_up_date:'', notes:'' };

export default function MedicalRecords() {
  const [records, setRecords]   = useState([]);
  const [patients, setPatients] = useState([]);
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState(empty);
  const [view, setView]         = useState(null);
  const [loading, setLoading]   = useState(false);

  const load = () => {
    recordsAPI.getAll().then(r => setRecords(r.data)).catch(() => {});
    patientAPI.getAll().then(r => setPatients(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      await recordsAPI.create({ ...form, patient_id: parseInt(form.patient_id) });
      setModal(false); setForm(empty); load();
    } catch (err) { alert(err.message); }
    setLoading(false);
  };

  const f = (k, v) => setForm(p => ({...p, [k]: v}));
  const patName = id => { const p = patients.find(p => p.id === parseInt(id)); return p ? `${p.first_name} ${p.last_name}` : `#${id}`; };

  return (
    <div>
      <div className="page-header page-header-row">
        <div><h2>📋 Dossiers Médicaux</h2><p>{records.length} dossier(s) médical(aux)</p></div>
        <button className="btn btn-primary" onClick={() => setModal(true)}>+ Nouveau Dossier</button>
      </div>

      <div className="card">
        <div className="table-wrap">
          {records.length === 0 ? <div className="empty-state"><div className="empty-icon">📋</div><p>Aucun dossier médical.</p></div> : (
            <table>
              <thead><tr><th>Patient</th><th>Médecin</th><th>Type</th><th>Diagnostic</th><th>Traitement</th><th>Suivi</th><th>Actions</th></tr></thead>
              <tbody>
                {records.map(r => (
                  <tr key={r.id}>
                    <td><strong>{patName(r.patient_id)}</strong></td>
                    <td style={{color:'var(--text2)'}}>{r.doctor_name}</td>
                    <td><span className="badge badge-blue">{r.record_type}</span></td>
                    <td style={{maxWidth:200, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{r.diagnosis || '—'}</td>
                    <td style={{color:'var(--text2)', maxWidth:150, overflow:'hidden', textOverflow:'ellipsis', whiteSpace:'nowrap'}}>{r.treatment || '—'}</td>
                    <td style={{fontSize:12, color:r.follow_up_date ? 'var(--warning)' : 'var(--text3)'}}>{r.follow_up_date?.slice(0,10) || '—'}</td>
                    <td><button className="btn btn-secondary btn-sm" onClick={() => setView(r)}>👁 Voir</button></td>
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
            <div className="modal-title">📋 Nouveau Dossier Médical</div>
            <form onSubmit={submit}>
              <div className="form-grid">
                <div className="form-group"><label>Patient *</label><select required value={form.patient_id} onChange={e=>f('patient_id',e.target.value)}><option value="">--</option>{patients.map(p=><option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
                <div className="form-group"><label>Médecin *</label><input required value={form.doctor_name} onChange={e=>f('doctor_name',e.target.value)} /></div>
                <div className="form-group"><label>Type de visite</label><select value={form.record_type} onChange={e=>f('record_type',e.target.value)}>{TYPES.map(t=><option key={t}>{t}</option>)}</select></div>
                <div className="form-group"><label>Suivi prévu</label><input type="date" value={form.follow_up_date} onChange={e=>f('follow_up_date',e.target.value)} /></div>
              </div>
              <div className="form-group"><label>Symptômes</label><textarea rows={2} value={form.symptoms} onChange={e=>f('symptoms',e.target.value)} /></div>
              <div className="form-group"><label>Diagnostic</label><textarea rows={2} value={form.diagnosis} onChange={e=>f('diagnosis',e.target.value)} /></div>
              <div className="form-group"><label>Traitement prescrit</label><textarea rows={2} value={form.treatment} onChange={e=>f('treatment',e.target.value)} /></div>
              <div className="form-group"><label>Médicaments</label><input value={form.medications} onChange={e=>f('medications',e.target.value)} placeholder="Amoxicilline 500mg, Paracétamol 1g..." /></div>
              <div className="form-group"><label>Notes</label><textarea rows={2} value={form.notes} onChange={e=>f('notes',e.target.value)} /></div>
              <div style={{display:'flex', gap:10, justifyContent:'flex-end'}}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>{loading?'...':'Enregistrer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {view && (
        <div className="modal-overlay" onClick={() => setView(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">📋 Dossier — {patName(view.patient_id)}</div>
            <div style={{display:'grid', gap:14}}>
              {[['Médecin', view.doctor_name], ['Type', view.record_type], ['Symptômes', view.symptoms], ['Diagnostic', view.diagnosis], ['Traitement', view.treatment], ['Médicaments', view.medications], ['Suivi', view.follow_up_date?.slice(0,10)], ['Notes', view.notes]].map(([k, v]) => v ? (
                <div key={k} style={{borderBottom:'1px solid var(--border)', paddingBottom:10}}>
                  <div style={{fontSize:11, color:'var(--text3)', textTransform:'uppercase', marginBottom:4}}>{k}</div>
                  <div>{v}</div>
                </div>
              ) : null)}
            </div>
            <div style={{display:'flex', justifyContent:'flex-end', marginTop:16}}>
              <button className="btn btn-secondary" onClick={() => setView(null)}>Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
