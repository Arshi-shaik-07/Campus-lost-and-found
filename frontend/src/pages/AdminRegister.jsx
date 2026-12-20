import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function AdminRegister() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '', email: '', password: '', confirm: '', adminSecret: '',
  });
  const [error, setError]     = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);
  const [showSecret, setShowSecret] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccess('');

    if (form.password !== form.confirm) {
      return setError('Passwords do not match.');
    }
    if (form.password.length < 6) {
      return setError('Password must be at least 6 characters.');
    }
    if (!form.adminSecret.trim()) {
      return setError('Admin secret key is required.');
    }

    setLoading(true);
    try {
      await api.post('/auth/register-admin', {
        username:    form.username,
        email:       form.email,
        password:    form.password,
        adminSecret: form.adminSecret,
      });
      setSuccess('Admin account created successfully! You can now log in.');
      setTimeout(() => navigate('/admin-login'), 2000);
    } catch (err) {
      if (err.code === 'API_NOT_CONFIGURED') {
        setError(err.message);
      } else if (err.code === 'ECONNABORTED') {
        setError('Request timed out. The server may be waking up or unreachable — please try again.');
      } else if (!err.response) {
        setError('Cannot connect to the API server. Check your connection or backend configuration.');
      } else {
        setError(err.response.data?.message || 'Registration failed. Please try again.');
      }
    } finally {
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

        <div className="form-title" style={{ textAlign: 'center' }}>Create Admin Account</div>
        <div className="form-subtitle" style={{ textAlign: 'center' }}>
          Restricted — requires the admin secret key issued by the system administrator
        </div>

        {error   && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">Full Name / Admin Username</label>
            <input
              className="form-control"
              type="text"
              name="username"
              placeholder="e.g. Dr. Ramesh Kumar"
              value={form.username}
              onChange={handleChange}
              required
              minLength={3}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Official Email Address</label>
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

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Password</label>
              <input
                className="form-control"
                type="password"
                name="password"
                placeholder="Minimum 6 characters"
                value={form.password}
                onChange={handleChange}
                required
              />
            </div>
            <div className="form-group">
              <label className="form-label">Confirm Password</label>
              <input
                className="form-control"
                type="password"
                name="confirm"
                placeholder="Re-enter password"
                value={form.confirm}
                onChange={handleChange}
                required
              />
            </div>
          </div>

          {/* Secret key field */}
          <div className="form-group">
            <label className="form-label">
              Admin Secret Key
              <span style={{ fontSize: 12, color: 'var(--text-muted)', fontWeight: 400, marginLeft: 6 }}>
                (provided by system administrator)
              </span>
            </label>
            <div style={{ position: 'relative' }}>
              <input
                className="form-control"
                type={showSecret ? 'text' : 'password'}
                name="adminSecret"
                placeholder="Enter the secret key"
                value={form.adminSecret}
                onChange={handleChange}
                required
                style={{ paddingRight: 80 }}
              />
              <button
                type="button"
                onClick={() => setShowSecret((v) => !v)}
                style={{
                  position: 'absolute', right: 10, top: '50%', transform: 'translateY(-50%)',
                  background: 'none', border: 'none', cursor: 'pointer',
                  fontSize: 12, color: 'var(--primary)', fontWeight: 600,
                }}
              >
                {showSecret ? 'Hide' : 'Show'}
              </button>
            </div>
          </div>

          <button
            type="submit"
            className="btn btn-full"
            disabled={loading}
            style={{ background: '#1f2937', color: '#fff', fontWeight: 700 }}
          >
            {loading ? 'Creating account…' : '🛡️ Register as Admin'}
          </button>
        </form>

        <p className="text-center mt-16" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Already have an admin account? <Link to="/admin-login">Sign in →</Link>
        </p>
        <p className="text-center mt-8" style={{ fontSize: 13, color: 'var(--text-muted)' }}>
          Student? <Link to="/register">Register here →</Link>
        </p>
      </div>
    </div>
  );
}
