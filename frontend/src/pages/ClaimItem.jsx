import React, { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';

export default function ClaimItem() {
  const { foundItemId } = useParams();
  const navigate = useNavigate();

  const [foundItem, setFoundItem] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [answers, setAnswers] = useState({
    brand: '', model: '', color: '', hasStickers: '',
    wallpaperDescription: '', hasScratches: '', lostLocation: '', additionalDetails: '',
  });
  const [proof, setProof] = useState('');

  useEffect(() => {
    api.get(`/items/found/${foundItemId}`)
      .then(({ data }) => setFoundItem(data))
      .catch(() => setError('Could not load item details.'))
      .finally(() => setLoading(false));
  }, [foundItemId]);

  const handleChange = (e) =>
    setAnswers({ ...answers, [e.target.name]: e.target.value });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      await api.post('/claims', {
        foundItemId,
        verificationAnswers: answers,
        proofDescription: proof,
      });
      setSuccess('Your claim has been submitted! An admin will review it shortly.');
      setTimeout(() => navigate('/dashboard'), 2000);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit claim.');
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) return <div className="loading">Loading item…</div>;
  if (!foundItem) return <div className="page-narrow"><div className="alert alert-error">{error || 'Item not found.'}</div></div>;

  return (
    <div className="page-narrow">
      <div className="form-card">
        <div className="form-title">Claim an Item</div>
        <div className="form-subtitle">
          Answer the questions below to verify ownership of <strong>{foundItem.itemName}</strong>.
          Only the rightful owner should know these details.
        </div>

        {/* Found item summary */}
        <div style={{
          background: 'var(--surface)', border: '1px solid var(--border)',
          borderRadius: 8, padding: '14px 16px', marginBottom: 24,
        }}>
          <div style={{ fontWeight: 700 }}>{foundItem.itemName}</div>
          <div style={{ fontSize: 13, color: '#6b7280', marginTop: 4 }}>
            Found at: {foundItem.foundLocation} &nbsp;·&nbsp;
            Category: {foundItem.category}
          </div>
          {foundItem.description && (
            <div style={{ fontSize: 13, marginTop: 6 }}>{foundItem.description}</div>
          )}
        </div>

        {error   && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <p style={{ fontWeight: 600, marginBottom: 16, color: 'var(--text)' }}>
            Ownership Verification Questions
          </p>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Brand</label>
              <input className="form-control" name="brand" placeholder="e.g. HP" value={answers.brand} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Model</label>
              <input className="form-control" name="model" placeholder="e.g. EliteBook 840" value={answers.model} onChange={handleChange} />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Color</label>
              <input className="form-control" name="color" placeholder="e.g. Black" value={answers.color} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Does it have stickers?</label>
              <select className="form-control" name="hasStickers" value={answers.hasStickers} onChange={handleChange}>
                <option value="">Select…</option>
                <option value="Yes">Yes</option>
                <option value="No">No</option>
              </select>
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Describe the wallpaper / screen lock background</label>
            <input className="form-control" name="wallpaperDescription" placeholder="e.g. Nature scenery with mountains" value={answers.wallpaperDescription} onChange={handleChange} />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Does it have scratches or marks?</label>
              <input className="form-control" name="hasScratches" placeholder="e.g. Small scratch on the bottom corner" value={answers.hasScratches} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Where did you lose it?</label>
              <input className="form-control" name="lostLocation" placeholder="e.g. Library, 2nd floor" value={answers.lostLocation} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Additional identifying details</label>
            <textarea
              className="form-control"
              name="additionalDetails"
              placeholder="Any other details only you would know (accessories in the bag, charger type, data in the device, etc.)"
              value={answers.additionalDetails}
              onChange={handleChange}
            />
          </div>

          <div className="form-group">
            <label className="form-label">Proof of ownership (optional)</label>
            <textarea
              className="form-control"
              placeholder="Describe any proof you can provide (receipt, serial number, photos, etc.)"
              value={proof}
              onChange={(e) => setProof(e.target.value)}
            />
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={submitting}>
            {submitting ? 'Submitting claim…' : 'Submit Ownership Claim'}
          </button>
        </form>
      </div>
    </div>
  );
}
