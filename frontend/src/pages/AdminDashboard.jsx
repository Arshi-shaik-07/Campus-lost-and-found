import React, { useEffect, useState } from 'react';
import api from '../api/axios';

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ── Truth score bar ──────────────────────────────────────────────────────────
function TruthBar({ score }) {
  const pct = score ?? 0;
  const color = pct >= 70 ? '#0e7c4a' : pct >= 40 ? '#b45309' : '#c0392b';
  const label = pct >= 70 ? 'Strong ✅' : pct >= 40 ? 'Partial ⚠️' : 'Weak ❌';
  return (
    <div style={{ minWidth: 130 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 12, marginBottom: 3 }}>
        <span style={{ fontWeight: 700, color }}>{pct}%</span>
        <span style={{ color: '#6b7280' }}>{label}</span>
      </div>
      <div style={{ height: 7, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${pct}%`, height: '100%', background: color, borderRadius: 4 }} />
      </div>
    </div>
  );
}

// ── Claim detail modal (shown when admin clicks a claim row) ─────────────────
function ClaimModal({ claim, onClose, onDecision }) {
  const [status, setStatus]     = useState('');
  const [note, setNote]         = useState('');
  const [submitting, setSubmit] = useState(false);
  const [error, setError]       = useState('');

  const va = claim.verificationAnswers || {};

  const handleDecision = async () => {
    if (!status) { setError('Select Approve or Reject first.'); return; }
    setSubmit(true);
    try {
      await onDecision(claim._id, status, note);
      onClose();
    } catch {
      setError('Failed to update claim.');
      setSubmit(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <h2 className="modal-title" style={{ fontSize: 18 }}>Review Claim</h2>

        {/* Item + claimant */}
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10, marginBottom: 16 }}>
          <div style={{ background: 'var(--surface)', borderRadius: 8, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>ITEM CLAIMED</div>
            <div style={{ fontWeight: 700 }}>{claim.foundItem?.itemName}</div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>📍 {claim.foundItem?.foundLocation}</div>
          </div>
          <div style={{ background: 'var(--surface)', borderRadius: 8, padding: '12px 14px' }}>
            <div style={{ fontSize: 12, color: '#6b7280', marginBottom: 4 }}>CLAIMANT</div>
            <div style={{ fontWeight: 700 }}>{claim.claimant?.username}</div>
            <div style={{ fontSize: 13, color: '#6b7280' }}>{claim.claimant?.email}</div>
          </div>
        </div>

        {/* Truth score */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 6 }}>Truth Match Score</div>
          <TruthBar score={claim.truthScore} />
          <p style={{ fontSize: 12, color: '#6b7280', marginTop: 6 }}>
            Score is calculated by matching the claimant's answers against the item's recorded details.
          </p>
        </div>

        {/* Verification answers */}
        <div style={{ marginBottom: 16 }}>
          <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 8 }}>Claimant's Verification Answers</div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {[
              ['Brand',           va.brand],
              ['Company',         va.company],
              ['Model',           va.model],
              ['Color',           va.color],
              ['Lost At',         va.lostLocation],
              ['Description',     va.description],
              ['Has Stickers',    va.hasStickers],
              ['Wallpaper',       va.wallpaperDescription],
              ['Marks/Scratches', va.hasScratches],
              ['Additional Info', va.additionalDetails],
            ].filter(([, v]) => v).map(([label, value]) => (
              <div key={label} style={{ display: 'flex', gap: 10, fontSize: 13,
                padding: '5px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontWeight: 600, color: '#6b7280', minWidth: 110 }}>{label}</span>
                <span>{value}</span>
              </div>
            ))}
            {Object.values(va).filter(Boolean).length === 0 && (
              <span style={{ fontSize: 13, color: '#6b7280' }}>No answers provided.</span>
            )}
          </div>
        </div>

        {/* Actual item details for comparison */}
        <div style={{ marginBottom: 16, background: '#f0fdf4', border: '1px solid #bbf7d0',
          borderRadius: 8, padding: '12px 14px' }}>
          <div style={{ fontSize: 12, fontWeight: 700, color: '#0e7c4a', marginBottom: 8 }}>
            ITEM DETAILS (for comparison)
          </div>
          {[
            ['Brand',    claim.foundItem?.brand],
            ['Color',    claim.foundItem?.color],
            ['Found At', claim.foundItem?.foundLocation],
            ['Description', claim.foundItem?.description],
          ].filter(([, v]) => v).map(([label, value]) => (
            <div key={label} style={{ display: 'flex', gap: 10, fontSize: 13, marginBottom: 4 }}>
              <span style={{ fontWeight: 600, color: '#0e7c4a', minWidth: 110 }}>{label}</span>
              <span>{value}</span>
            </div>
          ))}
        </div>

        {/* Decision */}
        {claim.status === 'Pending' ? (
          <>
            {error && <div className="alert alert-error">{error}</div>}
            <div style={{ display: 'flex', gap: 10, marginBottom: 12 }}>
              <button
                className={`btn ${status === 'Approved' ? 'btn-success' : 'btn-ghost'} btn-sm`}
                style={{ flex: 1 }}
                onClick={() => setStatus('Approved')}
              >
                ✅ Approve
              </button>
              <button
                className={`btn ${status === 'Rejected' ? 'btn-danger' : 'btn-ghost'} btn-sm`}
                style={{ flex: 1 }}
                onClick={() => setStatus('Rejected')}
              >
                ❌ Reject
              </button>
            </div>
            <div className="form-group">
              <label className="form-label">
                {status === 'Rejected' ? 'Reason for rejection *' : 'Note to claimant (optional)'}
              </label>
              <textarea
                className="form-control"
                rows={2}
                placeholder={status === 'Rejected'
                  ? 'Explain why the claim is rejected…'
                  : 'e.g. Please collect from security office at Block A'}
                value={note}
                onChange={e => setNote(e.target.value)}
              />
            </div>
            <button
              className={`btn btn-full ${status === 'Approved' ? 'btn-success' : status === 'Rejected' ? 'btn-danger' : 'btn-ghost'}`}
              onClick={handleDecision}
              disabled={submitting || !status}
            >
              {submitting ? 'Processing…' : `Confirm ${status || 'Decision'}`}
            </button>
          </>
        ) : (
          <div className={`alert ${claim.status === 'Rejected' ? 'alert-error' : claim.status === 'Approved' || claim.status === 'Returned' ? 'alert-success' : 'alert-info'}`}>
            This claim was already <strong>{claim.status}</strong>.
            {claim.adminNote && <span> Note: {claim.adminNote}</span>}
          </div>
        )}
      </div>
    </div>
  );
}

// ── Mark as Returned modal ────────────────────────────────────────────────────
function ReturnModal({ item, onClose, onReturned }) {
  const [note, setNote]         = useState('');
  const [submitting, setSubmit] = useState(false);
  const [error, setError]       = useState('');

  const handleSubmit = async () => {
    setSubmit(true);
    try {
      await onReturned(item._id, note);
      onClose();
    } catch {
      setError('Failed to mark as returned.');
      setSubmit(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={e => e.stopPropagation()} style={{ maxWidth: 460 }}>
        <button className="modal-close" onClick={onClose}>✕</button>
        <div style={{ textAlign: 'center', marginBottom: 20 }}>
          <div style={{ fontSize: 44 }}>📦</div>
          <h2 className="modal-title" style={{ marginTop: 8 }}>Mark Item as Returned</h2>
          <p style={{ fontSize: 13, color: '#6b7280' }}>
            Confirm that <strong>{item.itemName}</strong> has been handed back to its owner.
            A notification will be sent to the claimant.
          </p>
        </div>

        {error && <div className="alert alert-error">{error}</div>}

        <div className="form-group">
          <label className="form-label">Message to student (optional)</label>
          <textarea
            className="form-control"
            rows={3}
            placeholder="e.g. Your laptop has been returned. Please confirm receipt at the security office."
            value={note}
            onChange={e => setNote(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', gap: 10 }}>
          <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button
            className="btn btn-success"
            style={{ flex: 1 }}
            onClick={handleSubmit}
            disabled={submitting}
          >
            {submitting ? 'Processing…' : '✅ Confirm Return & Notify Student'}
          </button>
        </div>
      </div>
    </div>
  );
}

// ── Admin Dashboard ───────────────────────────────────────────────────────────
export default function AdminDashboard() {
  const [tab, setTab]           = useState('claims');
  const [stats, setStats]       = useState(null);
  const [lostItems, setLostItems]   = useState([]);
  const [foundItems, setFoundItems] = useState([]);
  const [claims, setClaims]     = useState([]);
  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState('');
  const [selectedClaim, setSelectedClaim] = useState(null);
  const [returnItem, setReturnItem]       = useState(null);

  const loadAll = () => {
    setLoading(true);
    Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/lost'),
      api.get('/admin/found'),
      api.get('/admin/claims'),
    ])
      .then(([s, l, f, c]) => {
        setStats(s.data && typeof s.data === 'object' ? s.data : null);
        setLostItems(Array.isArray(l.data) ? l.data : []);
        setFoundItems(Array.isArray(f.data) ? f.data : []);
        setClaims(Array.isArray(c.data) ? c.data : []);
      })
      .catch(() => setError('Failed to load admin data.'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { loadAll(); }, []);

  const refreshStats = () =>
    api.get('/admin/stats').then(({ data }) => setStats(data)).catch(() => {});

  // Approve or reject a claim
  const handleDecision = async (id, status, adminNote) => {
    try {
      await api.put(`/admin/claims/${id}`, { status, adminNote });
      setClaims(prev => prev.map(c => c._id === id ? { ...c, status, adminNote } : c));
      if (status === 'Approved') {
        const claim = claims.find(c => c._id === id);
        if (claim?.foundItem?._id) {
          setFoundItems(prev => prev.map(f =>
            f._id === claim.foundItem._id ? { ...f, status: 'Claimed' } : f
          ));
        }
      }
      refreshStats();
      setError('');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update claim.');
      throw err;
    }
  };

  // Mark found item as returned + update claim & stats + notify
  const handleReturned = async (itemId, returnNote) => {
    await api.put(`/admin/found/${itemId}/mark-returned`, { returnNote });
    setFoundItems(prev => prev.map(f => f._id === itemId ? { ...f, status: 'Returned' } : f));
    setClaims(prev => prev.map(c =>
      c.foundItem?._id === itemId && c.status === 'Approved'
        ? { ...c, status: 'Returned', adminNote: returnNote || c.adminNote }
        : c
    ));
    refreshStats();
  };

  const handleDeleteLost = async (id) => {
    if (!window.confirm('Delete this lost item report?')) return;
    try {
      await api.delete(`/admin/lost/${id}`);
      setLostItems(prev => prev.filter(i => i._id !== id));
      refreshStats();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete lost item.');
    }
  };

  const handleDeleteFound = async (id) => {
    if (!window.confirm('Delete this found item report?')) return;
    try {
      await api.delete(`/admin/found/${id}`);
      setFoundItems(prev => prev.filter(i => i._id !== id));
      setClaims(prev => prev.filter(c => c.foundItem?._id !== id));
      refreshStats();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete found item.');
    }
  };

  const updateLostStatus = async (id, status) => {
    try {
      await api.put(`/admin/lost/${id}/status`, { status });
      setLostItems(prev => prev.map(i => i._id === id ? { ...i, status } : i));
      refreshStats();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to update status.');
    }
  };

  if (loading) return <div className="loading">Loading admin dashboard…</div>;

  const pendingCount = claims.filter(c => c.status === 'Pending').length;

  return (
    <div className="page">
      <div className="dashboard-header">
        <h1>Admin Dashboard</h1>
        <p>Review ownership claims, manage reports, and return items to students.</p>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="tabs">
        <button className={`tab-btn ${tab === 'claims' ? 'active' : ''}`} onClick={() => setTab('claims')}>
          Claims {pendingCount > 0 && <span className="notif-bell-count" style={{ position: 'static', marginLeft: 6 }}>{pendingCount}</span>}
        </button>
        <button className={`tab-btn ${tab === 'stats'  ? 'active' : ''}`} onClick={() => setTab('stats')}>Overview</button>
        <button className={`tab-btn ${tab === 'lost'   ? 'active' : ''}`} onClick={() => setTab('lost')}>Lost Items</button>
        <button className={`tab-btn ${tab === 'found'  ? 'active' : ''}`} onClick={() => setTab('found')}>Found Items</button>
      </div>

      {/* ── Claims tab ── */}
      {tab === 'claims' && (
        claims.length === 0
          ? <div className="empty-state"><h3>No claims yet</h3><p>Claims submitted by students will appear here.</p></div>
          : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr>
                    <th>Item</th>
                    <th>Claimant</th>
                    <th>Truth Score</th>
                    <th>Submitted</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {claims.map((claim) => (
                    <tr key={claim._id}
                      style={{ cursor: 'pointer' }}
                      onClick={() => setSelectedClaim(claim)}
                    >
                      <td>
                        <strong>{claim.foundItem?.itemName || 'Deleted item'}</strong>
                        <br /><span style={{ fontSize: 12, color: '#6b7280' }}>{claim.foundItem?.foundLocation || '—'}</span>
                      </td>
                      <td>
                        {claim.claimant?.username}
                        <br /><span style={{ fontSize: 12, color: '#6b7280' }}>{claim.claimant?.email}</span>
                      </td>
                      <td onClick={e => e.stopPropagation()}>
                        <TruthBar score={claim.truthScore} />
                      </td>
                      <td>{formatDate(claim.createdAt)}</td>
                      <td><span className={`badge badge-${(claim.status || '').toLowerCase().replace(/\s+/g, '-')}`}>{claim.status}</span></td>
                      <td onClick={e => e.stopPropagation()}>
                        {claim.status === 'Pending' ? (
                          <div style={{ display: 'flex', gap: 6 }}>
                            <button className="btn btn-success btn-sm"
                              onClick={() => handleDecision(claim._id, 'Approved', '').catch(() => {})}>
                              ✅ Approve
                            </button>
                            <button className="btn btn-danger btn-sm"
                              onClick={() => setSelectedClaim(claim)}>
                              ❌ Reject
                            </button>
                          </div>
                        ) : (
                          <button className="btn btn-ghost btn-sm"
                            onClick={() => setSelectedClaim(claim)}>
                            View
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      )}

      {/* ── Stats tab ── */}
      {tab === 'stats' && stats && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px,1fr))', gap: 16 }}>
          {[
            { label: 'Lost Reports',    value: stats.totalLost,   color: '#c0392b' },
            { label: 'Found Reports',   value: stats.totalFound,  color: '#0e7c4a' },
            { label: 'Total Claims',    value: stats.totalClaims, color: '#1a56db' },
            { label: 'Students',        value: stats.totalUsers,  color: '#7c3aed' },
            { label: 'Items Recovered', value: stats.recovered,   color: '#0e7c4a' },
          ].map(({ label, value, color }) => (
            <div key={label} className="stat-card" style={{ textAlign: 'left', padding: '20px 18px' }}>
              <div className="stat-number" style={{ color, fontSize: '1.8rem' }}>{value}</div>
              <div className="stat-label">{label}</div>
            </div>
          ))}
        </div>
      )}

      {/* ── Lost Items tab ── */}
      {tab === 'lost' && (
        lostItems.length === 0
          ? <div className="empty-state"><h3>No lost items</h3></div>
          : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Item</th><th>Reporter</th><th>Location</th><th>Date</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {lostItems.map((item) => (
                    <tr key={item._id}>
                      <td><strong>{item.itemName}</strong><br /><span style={{ fontSize: 12, color: '#6b7280' }}>{item.category}</span></td>
                      <td>{item.reporter?.username}</td>
                      <td>{item.lostLocation}</td>
                      <td>{formatDate(item.lostDate)}</td>
                      <td>
                        <select className="filter-select" value={item.status}
                          onChange={(e) => updateLostStatus(item._id, e.target.value)}
                          style={{ fontSize: 13, padding: '4px 8px' }}>
                          <option>Searching</option>
                          <option>Recovered</option>
                          <option>Closed</option>
                        </select>
                      </td>
                      <td>
                        <button className="btn btn-danger btn-sm" onClick={() => handleDeleteLost(item._id)}>Delete</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      )}

      {/* ── Found Items tab ── */}
      {tab === 'found' && (
        foundItems.length === 0
          ? <div className="empty-state"><h3>No found items</h3></div>
          : (
            <div className="table-wrap">
              <table>
                <thead>
                  <tr><th>Item</th><th>Reporter</th><th>Location</th><th>Date</th><th>Status</th><th>Actions</th></tr>
                </thead>
                <tbody>
                  {foundItems.map((item) => (
                    <tr key={item._id}>
                      <td><strong>{item.itemName}</strong><br /><span style={{ fontSize: 12, color: '#6b7280' }}>{item.category}</span></td>
                      <td>{item.reporter?.username}</td>
                      <td>{item.foundLocation}</td>
                      <td>{formatDate(item.foundDate)}</td>
                      <td><span className={`badge badge-${item.status?.toLowerCase()}`}>{item.status}</span></td>
                      <td>
                        <div style={{ display: 'flex', gap: 6 }}>
                          {item.status === 'Claimed' && (
                            <button className="btn btn-success btn-sm"
                              onClick={() => setReturnItem(item)}>
                              📦 Mark Returned
                            </button>
                          )}
                          <button className="btn btn-danger btn-sm" onClick={() => handleDeleteFound(item._id)}>Delete</button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )
      )}

      {/* Modals */}
      {selectedClaim && (
        <ClaimModal
          claim={selectedClaim}
          onClose={() => setSelectedClaim(null)}
          onDecision={handleDecision}
        />
      )}
      {returnItem && (
        <ReturnModal
          item={returnItem}
          onClose={() => setReturnItem(null)}
          onReturned={handleReturned}
        />
      )}
    </div>
  );
}
