import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api, { getImageUrl } from '../api/axios';

const CATEGORY_ICONS = {
  Electronics: '💻', Books: '📚', Accessories: '⌚',
  Clothing: '👕', 'ID/Cards': '🪪', Keys: '🔑', Bags: '🎒', Other: '📦',
};

function formatDate(d) {
  if (!d) return '—';
  return new Date(d).toLocaleDateString('en-US', { year: 'numeric', month: 'short', day: 'numeric' });
}

// ── Client-side truth score preview ────────────────────────────────────────
// Mirrors backend logic so the student sees a live estimate before submitting
function calcTruthScore(answers, item) {
  let earned = 0, total = 0;

  const match = (a, b) => a && b &&
    (b.toLowerCase().includes(a.toLowerCase()) || a.toLowerCase().includes(b.toLowerCase()));

  if (answers.brand && item.brand) {
    total += 20;
    if (match(answers.brand, item.brand)) earned += 20;
  }
  if (answers.color && item.color) {
    total += 20;
    if (match(answers.color, item.color)) earned += 20;
  }
  if (answers.lostLocation) {
    total += 25;
    const loc = item.foundLocation || item.lostLocation || '';
    if (match(answers.lostLocation, loc)) earned += 25;
  }
  const answerDesc = [answers.description, answers.additionalDetails].filter(Boolean).join(' ').trim();
  if (answerDesc && item.description) {
    total += 20;
    const words = item.description.toLowerCase().split(/\s+/).filter(w => w.length > 3);
    const ansText = answerDesc.toLowerCase();
    const hits = words.filter(w => ansText.includes(w)).length;
    if (words.length > 0 && hits / words.length >= 0.2) earned += 20;
  }
  // Completeness bonus
  const filled = Object.values(answers).filter(v => typeof v === 'string' && v.trim()).length;
  total += 15;
  if (filled >= 3) earned += 15;

  return total === 0 ? 0 : Math.round((earned / total) * 100);
}

// ── Score bar component ──────────────────────────────────────────────────────
function ScoreBar({ score }) {
  const color = score >= 70 ? '#0e7c4a' : score >= 40 ? '#b45309' : '#c0392b';
  return (
    <div style={{ margin: '14px 0' }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 13, marginBottom: 4 }}>
        <span style={{ fontWeight: 600, color }}>Truth Match: {score}%</span>
        <span style={{ color: 'var(--text-muted)', fontSize: 12 }}>
          {score >= 70 ? 'Strong match ✅' : score >= 40 ? 'Partial match ⚠️' : 'Weak match ❌'}
        </span>
      </div>
      <div style={{ height: 8, background: '#e5e7eb', borderRadius: 4, overflow: 'hidden' }}>
        <div style={{ width: `${score}%`, height: '100%', background: color, borderRadius: 4, transition: 'width 0.4s' }} />
      </div>
    </div>
  );
}

// ── Item Details Modal (lost items & already-claimed/returned found items) ──
function ItemDetailsModal({ item, type, onClose }) {
  const isLost = type === 'lost';
  const icon = CATEGORY_ICONS[item.category] || '📦';
  const statusClass = (item.status || '').toLowerCase().replace(/\s+/g, '-');

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        <div className="modal-header">
          <span className={`badge badge-${isLost ? 'lost' : 'found'}`}>{isLost ? 'Lost' : 'Found'}</span>
          <span className={`badge badge-${statusClass}`} style={{ marginLeft: 6 }}>{item.status}</span>
        </div>

        {item.image
          ? <img src={getImageUrl(item.image)} alt={item.itemName} className="modal-image" />
          : <div className="modal-image-placeholder">{icon}</div>
        }

        <h2 className="modal-title">{item.itemName}</h2>

        <div className="modal-details">
          <div className="modal-detail-row">
            <span className="modal-detail-label">Category</span>
            <span>{item.category}</span>
          </div>
          {item.brand && (
            <div className="modal-detail-row">
              <span className="modal-detail-label">Brand</span>
              <span>{item.brand}</span>
            </div>
          )}
          {item.color && (
            <div className="modal-detail-row">
              <span className="modal-detail-label">Color</span>
              <span>{item.color}</span>
            </div>
          )}
          <div className="modal-detail-row">
            <span className="modal-detail-label">{isLost ? 'Lost At' : 'Found At'}</span>
            <span>{isLost ? item.lostLocation : item.foundLocation}</span>
          </div>
          <div className="modal-detail-row">
            <span className="modal-detail-label">{isLost ? 'Date Lost' : 'Date Found'}</span>
            <span>{formatDate(isLost ? item.lostDate : item.foundDate)}</span>
          </div>
          {item.description && (
            <div className="modal-detail-row modal-detail-full">
              <span className="modal-detail-label">Description</span>
              <span>{item.description}</span>
            </div>
          )}
          {item.reporter?.username && (
            <div className="modal-detail-row">
              <span className="modal-detail-label">Reported By</span>
              <span>{item.reporter.username}</span>
            </div>
          )}
          {item.contactInfo && (
            <div className="modal-detail-row">
              <span className="modal-detail-label">Contact</span>
              <span>{item.contactInfo}</span>
            </div>
          )}
        </div>

        <button className="btn btn-primary btn-full mt-16" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}

// ── Verification Modal (unclaimed found items only) ──────────────────────────
function VerifyModal({ item, type, onClose }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const isLost = type === 'lost';

  const [step, setStep] = useState('verify'); // 'verify' | 'done'
  const [answers, setAnswers] = useState({
    brand: '', model: '', color: '', company: '',
    lostLocation: '', description: '', hasStickers: '', hasScratches: '', additionalDetails: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [scorePreview, setScorePreview] = useState(null);

  useEffect(() => {
    const onKey = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  const handleChange = (e) => {
    const updated = { ...answers, [e.target.name]: e.target.value };
    setAnswers(updated);
    setScorePreview(calcTruthScore(updated, item));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) { navigate('/login'); return; }

    const filled = Object.values(answers).filter(v => v && v.trim()).length;
    if (filled < 2) {
      setError('Please fill in at least 2 fields to verify ownership.');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      await api.post('/claims', {
        foundItemId: item._id,
        verificationAnswers: answers,
        proofDescription: answers.additionalDetails || answers.description,
      });
      setStep('done');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit claim.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal-box" onClick={(e) => e.stopPropagation()}>
        <button className="modal-close" onClick={onClose}>✕</button>

        {step === 'verify' && (
          <>
            {/* Item summary — no sensitive details exposed */}
            <div className="modal-header" style={{ marginBottom: 12 }}>
              <span className={`badge badge-${isLost ? 'lost' : 'found'}`}>{isLost ? 'Lost' : 'Found'}</span>
              <span className={`badge badge-${item.status?.toLowerCase()}`} style={{ marginLeft: 6 }}>{item.status}</span>
            </div>

            <div style={{ display: 'flex', gap: 14, alignItems: 'center', marginBottom: 20,
              background: 'var(--surface)', borderRadius: 8, padding: '12px 14px' }}>
              <div style={{ fontSize: 36 }}>{CATEGORY_ICONS[item.category] || '📦'}</div>
              <div>
                <div style={{ fontWeight: 700, fontSize: 17 }}>{item.itemName}</div>
                <div style={{ fontSize: 13, color: 'var(--text-muted)' }}>{item.category}</div>
              </div>
            </div>

            <h2 className="modal-title" style={{ fontSize: 17 }}>Ownership Verification Form</h2>
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 16 }}>
              Prove this item belongs to you by answering as many questions below as you can (at least 2 required).
              The system calculates a <strong>truth match score</strong> sent to the admin for review.
            </p>

            {/* Live score bar */}
            {scorePreview !== null && <ScoreBar score={scorePreview} />}

            {error && <div className="alert alert-error">{error}</div>}

            {!user ? (
              <button className="btn btn-primary btn-full" onClick={() => navigate('/login')}>
                Login to Claim This Item
              </button>
            ) : (
              <form onSubmit={handleSubmit}>
                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Brand</label>
                    <input className="form-control" name="brand" placeholder="e.g. Dell, Apple, HP"
                      value={answers.brand} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Company / Manufacturer</label>
                    <input className="form-control" name="company" placeholder="e.g. Samsung, Sony"
                      value={answers.company} onChange={handleChange} />
                  </div>
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Model</label>
                    <input className="form-control" name="model" placeholder="e.g. Inspiron 15, iPhone 13"
                      value={answers.model} onChange={handleChange} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Color</label>
                    <input className="form-control" name="color" placeholder="e.g. Black, Silver"
                      value={answers.color} onChange={handleChange} />
                  </div>
                </div>

                <div className="form-group">
                  <label className="form-label">Where did you lose it?</label>
                  <input className="form-control" name="lostLocation"
                    placeholder="e.g. C Block Ground Floor, Library 2nd floor"
                    value={answers.lostLocation} onChange={handleChange} />
                </div>

                <div className="form-group">
                  <label className="form-label">Description of the item</label>
                  <textarea className="form-control" name="description" rows={3}
                    placeholder="Describe the item in detail — stickers, scratches, markings, what was inside, etc."
                    value={answers.description} onChange={handleChange} />
                </div>

                <div className="form-row">
                  <div className="form-group">
                    <label className="form-label">Does it have stickers?</label>
                    <select className="form-control" name="hasStickers" value={answers.hasStickers} onChange={handleChange}>
                      <option value="">Select…</option>
                      <option value="Yes">Yes</option>
                      <option value="No">No</option>
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">Any scratches or marks?</label>
                    <input className="form-control" name="hasScratches"
                      placeholder="e.g. Small scratch on the lid"
                      value={answers.hasScratches} onChange={handleChange} />
                  </div>
                </div>

                <div style={{ display: 'flex', gap: 10, marginTop: 8 }}>
                  <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
                  <button type="submit" className="btn btn-primary" style={{ flex: 1 }} disabled={submitting}>
                    {submitting ? 'Submitting…' : '🔐 Submit Ownership Claim'}
                  </button>
                </div>

                <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 10, textAlign: 'center' }}>
                  Your answers are verified by an admin before the item is returned.
                </p>
              </form>
            )}
          </>
        )}

        {step === 'done' && (
          <div style={{ textAlign: 'center', padding: '20px 0' }}>
            <div style={{ fontSize: 52, marginBottom: 16 }}>✅</div>
            <h2 className="modal-title">Claim Submitted!</h2>
            <p style={{ color: 'var(--text-muted)', marginBottom: 8 }}>
              Your ownership claim has been sent to the admin for review.
            </p>
            <p style={{ color: 'var(--text-muted)', fontSize: 13, marginBottom: 24 }}>
              You will receive a <strong>notification</strong> once the admin approves or rejects your claim.
            </p>
            <button className="btn btn-primary" onClick={onClose}>Close</button>
          </div>
        )}
      </div>
    </div>
  );
}

// ── ItemCard ─────────────────────────────────────────────────────────────────
export default function ItemCard({ item, type }) {
  const [showModal, setShowModal] = useState(false);
  const isLost = type === 'lost';
  const icon = CATEGORY_ICONS[item.category] || '📦';

  return (
    <>
      <div className="item-card-h" onClick={() => setShowModal(true)}>
        <div className="item-card-h-img">
          {item.image
            ? <img src={getImageUrl(item.image)} alt={item.itemName} />
            : <span className="item-card-h-icon">{icon}</span>
          }
        </div>

        <div className="item-card-h-body">
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 4 }}>
            <span className={`badge badge-${isLost ? 'lost' : 'found'}`}>{isLost ? 'Lost' : 'Found'}</span>
            <span className={`badge badge-${item.status?.toLowerCase()}`}>{item.status}</span>
          </div>
          <div className="item-card-h-title">{item.itemName}</div>
          <div className="item-card-h-cat">{item.category}</div>
          <div className="item-card-h-hint">
            {!isLost && item.status === 'Unclaimed' ? '🔐 Click to verify & claim' : 'Click to view details'}
          </div>
        </div>

        <div className="item-card-h-arrow">›</div>
      </div>

      {showModal && (
        !isLost && item.status === 'Unclaimed'
          ? <VerifyModal item={item} type={type} onClose={() => setShowModal(false)} />
          : <ItemDetailsModal item={item} type={type} onClose={() => setShowModal(false)} />
      )}
    </>
  );
}
