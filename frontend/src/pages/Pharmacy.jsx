import React, { useState, useEffect } from 'react';
import { pharmacyAPI, patientAPI } from '../api';

const emptyPrescription = { patient_id:'', patient_name:'', doctor_name:'', diagnosis:'', medications:[], expiry_date:'', notes:'' };

export default function Pharmacy() {
  const [tab, setTab]               = useState('prescriptions');
  const [prescriptions, setPrescriptions] = useState([]);
  const [inventory, setInventory]   = useState([]);
  const [lowStock, setLowStock]     = useState([]);
  const [patients, setPatients]     = useState([]);
  const [modal, setModal]           = useState(false);
  const [form, setForm]             = useState(emptyPrescription);
  const [medInput, setMedInput]     = useState({ name:'', dosage:'', frequency:'', duration:'' });
  const [loading, setLoading]       = useState(false);

  const load = () => {
    pharmacyAPI.getPrescriptions().then(r => setPrescriptions(r.data)).catch(() => {});
    pharmacyAPI.getInventory().then(r => setInventory(r.data)).catch(() => {});
    pharmacyAPI.getLowStock().then(r => setLowStock(r.data)).catch(() => {});
    patientAPI.getAll().then(r => setPatients(r.data)).catch(() => {});
  };
  useEffect(() => { load(); }, []);

  const addMed = () => {
    if (!medInput.name) return;
    setForm(p => ({ ...p, medications: [...p.medications, { ...medInput }] }));
    setMedInput({ name:'', dosage:'', frequency:'', duration:'' });
  };
  const removeMed = idx => setForm(p => ({ ...p, medications: p.medications.filter((_,i) => i !== idx) }));

  const submit = async (e) => {
    e.preventDefault(); setLoading(true);
    try {
      const pt = patients.find(p => p.id === parseInt(form.patient_id));
      await pharmacyAPI.createPrescription({ ...form, patient_id: parseInt(form.patient_id), patient_name: pt ? `${pt.first_name} ${pt.last_name}` : '' });
      setModal(false); setForm(emptyPrescription); load();
    } catch (err) { alert(err.message); }
    setLoading(false);
  };

  const dispense = async id => { await pharmacyAPI.dispense(id); load(); };
  const restock  = async (id) => {
    const qty = window.prompt('Quantité à ajouter:', '50');
    if (!qty) return;
    await pharmacyAPI.updateStock(id, { quantity: parseInt(qty) }); load();
  };

  const f = (k,v) => setForm(p => ({...p, [k]: v}));
  const im = (k,v) => setMedInput(p => ({...p, [k]: v}));

  return (
    <div>
      <div className="page-header page-header-row">
        <div>
          <h2>💊 Pharmacie</h2>
          <p>Prescriptions & gestion des stocks</p>
        </div>
        <div style={{display:'flex', gap:10}}>
          {lowStock.length > 0 && <span className="badge badge-red" style={{padding:'8px 14px'}}>⚠️ {lowStock.length} stock(s) faible(s)</span>}
          <button className="btn btn-primary" onClick={() => setModal(true)}>+ Nouvelle Prescription</button>
        </div>
      </div>

      {/* Tabs */}
      <div style={{display:'flex', gap:2, marginBottom:20, background:'var(--bg2)', borderRadius:10, padding:4, width:'fit-content', border:'1px solid var(--border)'}}>
        {[['prescriptions','📄 Prescriptions'], ['inventory','📦 Inventaire']].map(([t,l]) => (
          <button key={t} onClick={() => setTab(t)} className={`btn ${tab===t ? 'btn-primary' : 'btn-secondary'}`} style={{borderRadius:8}}>{l}</button>
        ))}
      </div>

      {tab === 'prescriptions' && (
        <div className="card">
          <div className="table-wrap">
            {prescriptions.length === 0 ? <div className="empty-state"><div className="empty-icon">📄</div><p>Aucune prescription.</p></div> : (
              <table>
                <thead><tr><th>Patient</th><th>Médecin</th><th>Médicaments</th><th>Diagnostic</th><th>Statut</th><th>Expiration</th><th>Actions</th></tr></thead>
                <tbody>
                  {prescriptions.map(p => {
                    const meds = Array.isArray(p.medications) ? p.medications : [];
                    return (
                      <tr key={p.id}>
                        <td><strong>{p.patient_name || `#${p.patient_id}`}</strong></td>
                        <td style={{color:'var(--text2)'}}>{p.doctor_name}</td>
                        <td>{meds.map((m,i) => <span key={i} className="badge badge-purple" style={{marginRight:4, marginBottom:2}}>{m.name}</span>)}</td>
                        <td style={{color:'var(--text2)'}}>{p.diagnosis || '—'}</td>
                        <td><span className={`badge ${p.status==='dispensed'?'badge-teal':p.status==='active'?'badge-blue':'badge-gray'}`}>{p.status==='dispensed'?'Délivré':p.status==='active'?'Actif':p.status}</span></td>
                        <td style={{fontSize:12, color:'var(--text3)'}}>{p.expiry_date?.slice(0,10) || '—'}</td>
                        <td>{p.status === 'active' && <button className="btn btn-success btn-sm" onClick={() => dispense(p.id)}>✓ Délivrer</button>}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {tab === 'inventory' && (
        <div className="card">
          <div className="table-wrap">
            <table>
              <thead><tr><th>Médicament</th><th>Catégorie</th><th>Dosage</th><th>Stock</th><th>Stock min.</th><th>Prix unit.</th><th>Actions</th></tr></thead>
              <tbody>
                {inventory.map(item => (
                  <tr key={item.id}>
                    <td>
                      <strong>{item.name}</strong>
                      {item.generic_name && <div style={{fontSize:11, color:'var(--text3)'}}>{item.generic_name}</div>}
                    </td>
                    <td><span className="badge badge-blue">{item.category}</span></td>
                    <td style={{color:'var(--text2)'}}>{item.dosage}</td>
                    <td>
                      <span className={`badge ${item.stock <= item.min_stock ? 'badge-red' : 'badge-teal'}`}>
                        {item.stock} {item.unit}
                      </span>
                    </td>
                    <td style={{color:'var(--text3)'}}>{item.min_stock}</td>
                    <td>{item.price ? `${parseFloat(item.price).toFixed(2)} €` : '—'}</td>
                    <td><button className="btn btn-secondary btn-sm" onClick={() => restock(item.id)}>+ Réapprovisionner</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={() => setModal(false)}>
          <div className="modal" onClick={e => e.stopPropagation()}>
            <div className="modal-title">💊 Nouvelle Prescription</div>
            <form onSubmit={submit}>
              <div className="form-grid">
                <div className="form-group"><label>Patient *</label><select required value={form.patient_id} onChange={e=>f('patient_id',e.target.value)}><option value="">--</option>{patients.map(p=><option key={p.id} value={p.id}>{p.first_name} {p.last_name}</option>)}</select></div>
                <div className="form-group"><label>Médecin prescripteur *</label><input required value={form.doctor_name} onChange={e=>f('doctor_name',e.target.value)} /></div>
                <div className="form-group"><label>Diagnostic</label><input value={form.diagnosis} onChange={e=>f('diagnosis',e.target.value)} /></div>
                <div className="form-group"><label>Date d'expiration</label><input type="date" value={form.expiry_date} onChange={e=>f('expiry_date',e.target.value)} /></div>
              </div>

              <div style={{background:'var(--bg3)', borderRadius:10, padding:16, marginBottom:16, border:'1px solid var(--border)'}}>
                <div style={{fontWeight:700, marginBottom:12, fontSize:13}}>💊 Médicaments prescrits</div>
                {form.medications.map((m, i) => (
                  <div key={i} style={{display:'flex', alignItems:'center', gap:8, marginBottom:8, background:'var(--bg2)', borderRadius:8, padding:'8px 12px', border:'1px solid var(--border)'}}>
                    <span style={{flex:1, fontSize:13}}><strong>{m.name}</strong> {m.dosage} — {m.frequency} × {m.duration}</span>
                    <button type="button" className="btn btn-danger btn-sm" onClick={() => removeMed(i)}>✕</button>
                  </div>
                ))}
                <div style={{display:'grid', gridTemplateColumns:'2fr 1fr 1fr 1fr auto', gap:8, marginTop:8}}>
                  <input placeholder="Médicament" value={medInput.name}      onChange={e=>im('name',e.target.value)} />
                  <input placeholder="Dosage"     value={medInput.dosage}    onChange={e=>im('dosage',e.target.value)} />
                  <input placeholder="Fréquence"  value={medInput.frequency} onChange={e=>im('frequency',e.target.value)} />
                  <input placeholder="Durée"      value={medInput.duration}  onChange={e=>im('duration',e.target.value)} />
                  <button type="button" className="btn btn-primary" onClick={addMed}>+</button>
                </div>
              </div>

              <div className="form-group"><label>Notes</label><textarea rows={2} value={form.notes} onChange={e=>f('notes',e.target.value)} /></div>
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
