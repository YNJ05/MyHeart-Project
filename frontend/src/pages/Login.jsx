import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';

export default function Login() {
  const { login } = useAuth();
  const [form, setForm] = useState({ email: 'admin@myheart.com', password: 'Admin@1234' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    setLoading(true); setError('');
    try {
      await login(form.email, form.password);
    } catch (err) {
      setError(err.response?.data?.error || 'Connexion impossible. Vérifiez vos identifiants.');
    }
    setLoading(false);
  };

  return (
    <div className="login-page">
      <div className="login-box">
        <div className="login-logo">
          <div className="icon">❤️</div>
          <h1>MyHeart</h1>
          <p>Système de gestion hospitalière</p>
        </div>

        <div className="login-hint">
          <strong>Accès démo :</strong><br />
          Email : <code>admin@myheart.com</code><br />
          Mot de passe : <code>Admin@1234</code>
        </div>

        {error && <div className="error-msg">⚠️ {error}</div>}

        <form onSubmit={submit}>
          <div className="form-group">
            <label>Email</label>
            <input type="email" required value={form.email}
              onChange={e => setForm({...form, email: e.target.value})}
              placeholder="votre@email.com" />
          </div>
          <div className="form-group">
            <label>Mot de passe</label>
            <input type="password" required value={form.password}
              onChange={e => setForm({...form, password: e.target.value})}
              placeholder="••••••••" />
          </div>
          <button type="submit" className="btn btn-primary" disabled={loading}
            style={{ width: '100%', justifyContent: 'center', padding: '12px', marginTop: 8 }}>
            {loading ? '⏳ Connexion...' : '→ Se connecter'}
          </button>
        </form>

        <div style={{ marginTop: 24, textAlign: 'center' }}>
          <div style={{ fontSize: 11, color: 'var(--text3)', lineHeight: 1.8 }}>
            Architecture Microservices · SOA · Docker
          </div>
        </div>
      </div>
    </div>
  );
}
