import React, { useState, useEffect } from 'react';
import { labAPI, patientAPI } from '../api';

const TYPES = ['Biologie','Imagerie','Microbiologie','Anatomopathologie','Génétique','Hématologie'];
const empty = { patient_id:'', doctor_name:'', test_type:'Biologie', test_name:'', results:'{}', unit:'', reference_range:'', priority:'normal', notes:'' };

export default function Laboratory() {
  const [reports, setReports]   = useState([]);
  const [patients, setPatients] = useState([]);
  const [stats, setStats]       = useState({});
  const [modal, setModal]       = useState(false);
  const [form, setForm]         = useState(empty);
  const [loading, setLoading]   = useState(false);

  const load = () => {
    labAPI.getAll().then(r => setReports(r.data)).catch(() => {});
    labAPI.stats().then(r => setStats(r.data)).catch(() => {});
    patientAPI.getAll().then(r => setPatients(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const submit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      let results = {};
      try { results = JSON.parse(form.results); } catch { results = { valeur: form.results }; }
      await labAPI.create({ ...form, patient_id: parseInt(form.patient_id), results });
      setModal(false); setForm(empty); load();
    } catch (err) { alert(err.response?.data?.detail || err.message); }
    setLoading(false);
  };

  const markReady = async id => { await labAPI.update(id, { status: 'ready' }); load(); };
  const f = (k, v) => setForm(p => ({...p, [k]: v}));
  const patName = id => { const p = patients.find(p => p.id === parseInt(id)); return p ? `${p.first_name} ${p.last_name}` : `#${id}`; };

  const STATUS = { pending:{ label:'En cours', cls:'badge-yellow' }, ready:{ label:'Prêt', cls:'badge-teal' }, reviewed:{ label:'Examiné', cls:'badge-blue' } };
  const PRIORITY = { urgent:{ label:'Urgent', cls:'badge-red' }, normal:{ label:'Normal', cls:'badge-gray' } };

  return (
    <div>
      <div className="page-header page-header-row">
        <div><h2>🔬 Laboratoire</h2><p>Rapports d'analyse — base NoSQL MongoDB</p></div>
        <button className="btn btn-primary" onClick={() => setModal(true)}>+ Nouveau Rapport</button>
      </div>

      <div style={{display:'grid', gridTemplateColumns:'repeat(4,1fr)', gap:16, marginBottom:24}}>
        {[
          { label:'Total rapports', value:stats.total||0, color:'blue'  },
          { label:'En cours',       value:stats.pending||0, color:'orange'},
          { label:'Prêts',          value:stats.ready||0,   color:'teal' },
          { label:'Examinés',       value:stats.reviewed||0, color:'purple'},
        ].map(s => (
          <div key={s.label} className={`stat-card ${s.color}`}>
            <div className="stat-value">{s.value}</div>
            <div className="stat-label">{s.label}</div>
          </div>
        ))}
      </div>

      <div className="card">
        <div className="table-wrap">
          {reports.length === 0 ? <div className="empty-state"><div className="empty-icon">🔬</div><p>Aucun rapport.</p></div> : (
            <table>
              <thead><tr><th>Patient</th><th>Médecin</th><th>Type</th><th>Test</th><th>Priorité</th><th>Résultats</th><th>Statut</th><th>Actions</th></tr></thead>
              <tbody>
                {reports.map(r => (
                  <tr key={r._id}>
                    <td><strong>{patName(r.patient_id)}</strong></td>
                    <td style={{color:'var(--text2)'}}>{r.doctor_name}</td>
                    <td><span className="badge badge-purple">{r.test_type}</span></td>
                    <td>{r.test_name}</td>
                    <td><span className={`badge ${PRIORITY[r.priority]?.cls||'badge-gray'}`}>{PRIORITY[r.priority]?.label||r.priority}</span></td>
                    <td><code>{JSON.stringify(r.results).slice(0,30)}...</code></td>
                    <td><span className={`badge ${STATUS[r.status]?.cls||'badge-gray'}`}>{STATUS[r.status]?.label||r.status}</span></td>
                    <td>{r.status==='pending' && <button className="btn btn-success btn-sm" onClick={() => markReady(r._id)}>✓ Prêt</button>}</td>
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
            <div className="modal-title">🔬 Nouveau Rapport de Laboratoire</div>
            <form onSubmit={submit}>
              <div className="form-group">
                <label>Patient *</label>
                <select required value={form.patient_id} onChange={e => f('patient_id', e.target.value)}>
                  <option value="">-- Sélectionner --</option>
                  {patients.map(p => <option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}
                </select>
              </div>
              <div className="form-grid">
                <div className="form-group"><label>Médecin *</label><input required value={form.doctor_name} onChange={e => f('doctor_name', e.target.value)} /></div>
                <div className="form-group"><label>Type</label><select value={form.test_type} onChange={e => f('test_type', e.target.value)}>{TYPES.map(t=><option key={t}>{t}</option>)}</select></div>
                <div className="form-group"><label>Nom du test *</label><input required value={form.test_name} onChange={e => f('test_name', e.target.value)} placeholder="NFS, Glycémie..." /></div>
                <div className="form-group"><label>Priorité</label><select value={form.priority} onChange={e => f('priority', e.target.value)}><option value="normal">Normal</option><option value="urgent">Urgent</option></select></div>
                <div className="form-group"><label>Unité</label><input value={form.unit} onChange={e => f('unit', e.target.value)} placeholder="mg/dL" /></div>
                <div className="form-group"><label>Valeurs ref.</label><input value={form.reference_range} onChange={e => f('reference_range', e.target.value)} placeholder="70-100" /></div>
              </div>
              <div className="form-group"><label>Résultats (JSON)</label><textarea rows={3} value={form.results} onChange={e => f('results', e.target.value)} placeholder='{"glucose": 5.5}' /></div>
              <div className="form-group"><label>Notes</label><textarea rows={2} value={form.notes} onChange={e => f('notes', e.target.value)} /></div>
              <div style={{display:'flex', gap:10, justifyContent:'flex-end'}}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>{loading?'...':'Enregistrer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
