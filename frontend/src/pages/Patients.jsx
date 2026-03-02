import React, { useState, useEffect, useCallback } from 'react';
import { patientAPI } from '../api';

const BLOOD = ['A+','A-','B+','B-','AB+','AB-','O+','O-'];
const empty = { first_name:'', last_name:'', email:'', phone:'', birth_date:'', gender:'', address:'', blood_type:'', allergies:'', emergency_contact:'', insurance_number:'' };

export default function Patients() {
  const [patients, setPatients] = useState([]);
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(empty);
  const [editing, setEditing] = useState(null);
  const [loading, setLoading] = useState(false);
  const [view, setView] = useState(null);

  const load = useCallback(() => {
    patientAPI.getAll(search).then(r => setPatients(r.data)).catch(() => {});
  }, [search]);

  useEffect(() => { load(); }, [load]);

  const submit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      if (editing) await patientAPI.update(editing, form);
      else         await patientAPI.create(form);
      setModal(false); setForm(empty); setEditing(null); load();
    } catch (err) { alert(err.response?.data?.error || err.message); }
    setLoading(false);
  };

  const del = async (id) => {
    if (!window.confirm('Supprimer ce patient ?')) return;
    await patientAPI.delete(id); load();
  };

  const openEdit = (p) => { setForm({...p, birth_date: p.birth_date?.slice(0,10) || ''}); setEditing(p.id); setModal(true); };
  const f = (k, v) => setForm(prev => ({...prev, [k]: v}));

  const bloodBadge = (b) => b ? <span className="badge badge-red">{b}</span> : <span style={{color:'var(--text3)'}}>—</span>;

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h2>👥 Patients</h2>
          <p>{patients.length} patient(s) enregistré(s)</p>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm(empty); setEditing(null); setModal(true); }}>
          + Nouveau Patient
        </button>
      </div>

      <div className="card">
        <div className="card-header">
          <span className="card-title">Liste des patients</span>
          <div className="search-wrap">
            <input className="search-input" placeholder="Rechercher..." value={search}
              onChange={e => setSearch(e.target.value)} />
          </div>
        </div>
        <div className="table-wrap">
          {patients.length === 0 ? (
            <div className="empty-state"><div className="empty-icon">👥</div><p>Aucun patient trouvé.</p></div>
          ) : (
            <table>
              <thead><tr>
                <th>ID</th><th>Nom complet</th><th>Email</th><th>Téléphone</th>
                <th>Groupe sanguin</th><th>Date création</th><th>Actions</th>
              </tr></thead>
              <tbody>
                {patients.map(p => (
                  <tr key={p.id}>
                    <td><span className="badge badge-gray">#{p.id}</span></td>
                    <td><strong>{p.first_name} {p.last_name}</strong></td>
                    <td style={{color:'var(--text2)'}}>{p.email}</td>
                    <td style={{color:'var(--text2)'}}>{p.phone || '—'}</td>
                    <td>{bloodBadge(p.blood_type)}</td>
                    <td style={{color:'var(--text3)', fontSize:12}}>{new Date(p.created_at).toLocaleDateString('fr-FR')}</td>
                    <td>
                      <div style={{display:'flex', gap:6}}>
                        <button className="btn btn-secondary btn-sm" onClick={() => setView(p)}>👁 Voir</button>
                        <button className="btn btn-secondary btn-sm" onClick={() => openEdit(p)}>✏️</button>
                        <button className="btn btn-danger btn-sm" onClick={() => del(p.id)}>🗑</button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>

      {/* Create/Edit Modal */}
      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">{editing ? '✏️ Modifier Patient' : '➕ Nouveau Patient'}</div>
            <form onSubmit={submit}>
              <div className="form-grid">
                <div className="form-group"><label>Prénom *</label><input required value={form.first_name} onChange={e=>f('first_name',e.target.value)} /></div>
                <div className="form-group"><label>Nom *</label><input required value={form.last_name} onChange={e=>f('last_name',e.target.value)} /></div>
                <div className="form-group"><label>Email *</label><input type="email" required value={form.email} onChange={e=>f('email',e.target.value)} /></div>
                <div className="form-group"><label>Téléphone</label><input value={form.phone} onChange={e=>f('phone',e.target.value)} /></div>
                <div className="form-group"><label>Date de naissance</label><input type="date" value={form.birth_date} onChange={e=>f('birth_date',e.target.value)} /></div>
                <div className="form-group">
                  <label>Genre</label>
                  <select value={form.gender} onChange={e=>f('gender',e.target.value)}>
                    <option value="">--</option><option value="M">Masculin</option><option value="F">Féminin</option>
                  </select>
                </div>
                <div className="form-group">
                  <label>Groupe sanguin</label>
                  <select value={form.blood_type} onChange={e=>f('blood_type',e.target.value)}>
                    <option value="">--</option>{BLOOD.map(b=><option key={b}>{b}</option>)}
                  </select>
                </div>
                <div className="form-group"><label>N° Assurance</label><input value={form.insurance_number} onChange={e=>f('insurance_number',e.target.value)} /></div>
              </div>
              <div className="form-group"><label>Allergies</label><input value={form.allergies} onChange={e=>f('allergies',e.target.value)} placeholder="Pénicilline, Aspirine..." /></div>
              <div className="form-group"><label>Contact d'urgence</label><input value={form.emergency_contact} onChange={e=>f('emergency_contact',e.target.value)} /></div>
              <div className="form-group"><label>Adresse</label><textarea rows={2} value={form.address} onChange={e=>f('address',e.target.value)} /></div>
              <div style={{display:'flex', gap:10, justifyContent:'flex-end', marginTop:8}}>
                <button type="button" className="btn btn-secondary" onClick={() => setModal(false)}>Annuler</button>
                <button type="submit" className="btn btn-primary" disabled={loading}>{loading ? '...' : 'Enregistrer'}</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* View Modal */}
      {view && (
        <div className="modal-overlay" onClick={() => setView(null)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">👁 Dossier Patient — {view.first_name} {view.last_name}</div>
            <div style={{display:'grid', gridTemplateColumns:'1fr 1fr', gap:12}}>
              {[['Email', view.email], ['Téléphone', view.phone], ['Naissance', view.birth_date?.slice(0,10)],
                ['Genre', view.gender], ['Groupe sanguin', view.blood_type], ['N° Assurance', view.insurance_number],
                ['Allergies', view.allergies], ['Contact urgence', view.emergency_contact]].map(([k,v]) => (
                <div key={k}>
                  <div style={{fontSize:11, color:'var(--text3)', textTransform:'uppercase', letterSpacing:'0.5px'}}>{k}</div>
                  <div style={{color:'var(--text)', marginTop:2}}>{v || '—'}</div>
                </div>
              ))}
            </div>
            {view.address && <div style={{marginTop:12}}><div style={{fontSize:11, color:'var(--text3)', textTransform:'uppercase'}}>Adresse</div><div style={{marginTop:2}}>{view.address}</div></div>}
            <div style={{display:'flex', justifyContent:'flex-end', marginTop:20}}>
              <button className="btn btn-secondary" onClick={() => setView(null)}>Fermer</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
