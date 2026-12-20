import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

export default function StudentDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('lost');
  const [lostItems, setLostItems] = useState([]);
  const [foundItems, setFoundItems] = useState([]);
  const [claims, setClaims] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/items/my-reports'),
      api.get('/claims/my-claims'),
    ])
      .then(([reportsRes, claimsRes]) => {
        setLostItems(Array.isArray(reportsRes.data?.lostItems) ? reportsRes.data.lostItems : []);
        setFoundItems(Array.isArray(reportsRes.data?.foundItems) ? reportsRes.data.foundItems : []);
        setClaims(Array.isArray(claimsRes.data) ? claimsRes.data : []);
      })
      .catch(() => setError('Failed to load your reports.'))
      .finally(() => setLoading(false));
  }, []);

  const handleMarkRecovered = async (id) => {
    try {
      const { data } = await api.put(`/items/lost/${id}`, { status: 'Recovered' });
      setLostItems((prev) => prev.map((i) => (i._id === id ? data : i)));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update report status.');
    }
  };

  const handleDeleteLost = async (id) => {
    if (!window.confirm('Delete this lost item report?')) return;
    try {
      await api.delete(`/items/lost/${id}`);
      setLostItems((prev) => prev.filter((i) => i._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete report.');
    }
  };

  const handleDeleteFound = async (id) => {
    if (!window.confirm('Delete this found item report?')) return;
    try {
      await api.delete(`/items/found/${id}`);
      setFoundItems((prev) => prev.filter((i) => i._id !== id));
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete report.');
    }
  };

  if (loading) return <div className="loading">Loading dashboard…</div>;

  return (
    <div className="page">
      <div className="dashboard-header">
        <h1>My Dashboard</h1>
        <p>Welcome back, <strong>{user?.username}</strong></p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {/* Quick actions */}
      <div style={{ display: 'flex', gap: 12, marginBottom: 28, flexWrap: 'wrap' }}>
        <Link to="/report-lost"  className="btn btn-primary">+ Report Lost Item</Link>
        <Link to="/report-found" className="btn btn-outline">+ Report Found Item</Link>
      </div>

      {/* Summary */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px,1fr))', gap: 16, marginBottom: 32 }}>
        {[
          { label: 'Lost Reports',  value: lostItems.length,  color: '#c0392b' },
          { label: 'Found Reports', value: foundItems.length, color: '#0e7c4a' },
          { label: 'Claims Filed',  value: claims.length,     color: '#1a56db' },
        ].map(({ label, value, color }) => (
          <div key={label} className="stat-card" style={{ textAlign: 'left', padding: '20px 18px' }}>
            <div className="stat-number" style={{ color, fontSize: '1.6rem' }}>{value}</div>
            <div className="stat-label">{label}</div>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="tabs">
        <button className={`tab-btn ${tab === 'lost'  ? 'active' : ''}`} onClick={() => setTab('lost')}>My Lost Reports</button>
        <button className={`tab-btn ${tab === 'found' ? 'active' : ''}`} onClick={() => setTab('found')}>My Found Reports</button>
        <button className={`tab-btn ${tab === 'claims'? 'active' : ''}`} onClick={() => setTab('claims')}>My Claims</button>
      </div>

      {/* Lost Items Table */}
      {tab === 'lost' && (
        lostItems.length === 0
          ? <div className="empty-state"><h3>No lost reports yet</h3><p>Report a missing item to get started.</p></div>
          : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Item</th><th>Category</th><th>Location</th><th>Date</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {lostItems.map((item) => (
                    <tr key={item._id}>
                      <td><strong>{item.itemName}</strong></td>
                      <td>{item.category}</td>
                      <td>{item.lostLocation}</td>
                      <td>{formatDate(item.lostDate)}</td>
                      <td><span className={`badge badge-${item.status?.toLowerCase()}`}>{item.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
                          {item.status === 'Searching' && (
                            <button className="btn btn-success btn-sm" onClick={() => handleMarkRecovered(item._id)}>
                              Mark Recovered
                            </button>
                          )}
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteLost(item._id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      )}

      {/* Found Items Table */}
      {tab === 'found' && (
        foundItems.length === 0
          ? <div className="empty-state"><h3>No found reports yet</h3><p>Report an item you've found on campus.</p></div>
          : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Item</th><th>Category</th><th>Location</th><th>Date</th><th>Status</th><th>Action</th></tr>
                </thead>
                <tbody>
                  {foundItems.map((item) => (
                    <tr key={item._id}>
                      <td><strong>{item.itemName}</strong></td>
                      <td>{item.category}</td>
                      <td>{item.foundLocation}</td>
                      <td>{formatDate(item.foundDate)}</td>
                      <td><span className={`badge badge-${item.status?.toLowerCase()}`}>{item.status}</span></td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteFound(item._id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      )}

      {/* Claims Table */}
      {tab === 'claims' && (
        claims.length === 0
          ? <div className="empty-state"><h3>No claims filed yet</h3><p>Find a found item and submit a claim.</p></div>
          : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Item Claimed</th><th>Location</th><th>Submitted</th><th>Status</th><th>Admin Note</th></tr>
                </thead>
                <tbody>
                  {claims.map((claim) => (
                    <tr key={claim._id}>
                      <td><strong>{claim.foundItem?.itemName || 'Deleted item'}</strong></td>
                      <td>{claim.foundItem?.foundLocation || '—'}</td>
                      <td>{formatDate(claim.createdAt)}</td>
                      <td><span className={`badge badge-${(claim.status || '').toLowerCase().replace(/\s+/g, '-')}`}>{claim.status}</span></td>
                      <td>{claim.adminNote || '—'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      )}
    </div>
  );
}
