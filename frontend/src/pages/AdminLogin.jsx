import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function AdminLogin() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [form, setForm]     = useState({ email: '', password: '' });
  const [error, setError]   = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const { data } = await api.post('/auth/login', form);
      if (data.user.role !== 'admin') {
        setError('This account does not have admin privileges.');
        setLoading(false);
        return;
      }
      login(data.token, data.user);
      navigate('/admin', { replace: true });
    } catch (err) {
      if (err.code === 'API_NOT_CONFIGURED') {
        setError(err.message);
      } else if (err.code === 'ECONNABORTED') {
        setError('Request timed out. The server may be waking up or unreachable — please try again.');
      } else if (!err.response) {
        setError('Cannot connect to the API server. Check your connection or backend configuration.');
      } else {
        setError(err.response.data?.message || 'Login failed.');
      }
      setLoading(false);
    }
  };

  return (
    <div className="page-narrow">
      <div className="form-card">
        {/* Admin badge */}
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{
            display: 'inline-flex', alignItems: 'center', gap: 8,
            background: '#1f2937', color: '#fff',
            padding: '6px 16px', borderRadius: 20, fontSize: 13, fontWeight: 600,
          }}>
            🛡️ Admin Portal
          </div>
        </div>

        <div className="form-title" style={{ textAlign: 'center' }}>Admin Sign In</div>
        <div className="form-subtitle" style={{ textAlign: 'center' }}>
          Restricted access — authorised administrators only
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Admin Email</label>
            <input
              className="form-control"
              type="email"
              name="email"
              placeholder="admin@campus.edu"
              value={form.email}
              onChange={handleChange}
              required
            />
          </div>
          <div className="form-group">
            <label className="form-label">Password</label>
            <input
              className="form-control"
              type="password"
              name="password"
              placeholder="Admin password"
              value={form.password}
              onChange={handleChange}
              required
            />
          </div>
          <button
            type="submit"
            className="btn btn-full"
            disabled={loading}
            style={{ background: '#1f2937', color: '#fff', fontWeight: 700 }}
          >
            {loading ? 'Signing in…' : '🔐 Sign In as Admin'}
          </button>
        </form>

        <p className="text-center mt-16" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          New admin? <Link to="/admin-register">Create admin account →</Link>
        </p>
        <p className="text-center mt-8" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Not an admin? <Link to="/login">Student login →</Link>
        </p>
      </div>
    </div>
  );
}
