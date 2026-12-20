import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';

const CATEGORIES = ['Electronics', 'Books', 'Accessories', 'Clothing', 'ID/Cards', 'Keys', 'Bags', 'Other'];

export default function ReportLost() {
  const navigate = useNavigate();
  const [form, setForm] = useState({
    itemName: '', category: '', description: '', color: '',
    brand: '', lostLocation: '', lostDate: '', contactInfo: '',
  });
  const [image, setImage] = useState(null);
  const [preview, setPreview] = useState('');
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  useEffect(() => {
    return () => { if (preview) URL.revokeObjectURL(preview); };
  }, [preview]);

  const handleImage = (e) => {
    const file = e.target.files[0];
    if (file) {
      if (preview) URL.revokeObjectURL(preview);
      setImage(file);
      setPreview(URL.createObjectURL(file));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      const data = new FormData();
      Object.entries(form).forEach(([k, v]) => data.append(k, v));
      if (image) data.append('image', image);

      await api.post('/items/lost', data);

      setSuccess('Your lost item report has been submitted!');
      setTimeout(() => navigate('/dashboard'), 1800);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to submit report. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="page-narrow">
      <div className="form-card">
        <div className="form-title">Report a Lost Item</div>
        <div className="form-subtitle">
          Provide as much detail as possible to help others identify your item.
        </div>

        {error   && <div className="alert alert-error">{error}</div>}
        {success && <div className="alert alert-success">{success}</div>}

        <form onSubmit={handleSubmit}>
          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Item Name *</label>
              <input className="form-control" name="itemName" placeholder="e.g. Laptop" value={form.itemName} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Category *</label>
              <select className="form-control" name="category" value={form.category} onChange={handleChange} required>
                <option value="">Select category</option>
                {CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Brand</label>
              <input className="form-control" name="brand" placeholder="e.g. HP, Apple" value={form.brand} onChange={handleChange} />
            </div>
            <div className="form-group">
              <label className="form-label">Color</label>
              <input className="form-control" name="color" placeholder="e.g. Black" value={form.color} onChange={handleChange} />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Description *</label>
            <textarea className="form-control" name="description" placeholder="Describe the item in detail — distinguishing marks, stickers, model, etc." value={form.description} onChange={handleChange} required />
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="form-label">Lost Location *</label>
              <input className="form-control" name="lostLocation" placeholder="e.g. College Library" value={form.lostLocation} onChange={handleChange} required />
            </div>
            <div className="form-group">
              <label className="form-label">Date Lost *</label>
              <input className="form-control" type="date" name="lostDate" value={form.lostDate} onChange={handleChange} required />
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">Contact Information</label>
            <input className="form-control" name="contactInfo" placeholder="Phone number or email" value={form.contactInfo} onChange={handleChange} />
          </div>

          <div className="form-group">
            <label className="form-label">Item Photo (optional)</label>
            <input className="form-control" type="file" accept="image/*" onChange={handleImage} />
            {preview && <img src={preview} alt="preview" style={{ marginTop: 10, borderRadius: 6, maxHeight: 180 }} />}
          </div>

          <button type="submit" className="btn btn-primary btn-full" disabled={loading}>
            {loading ? 'Submitting…' : 'Submit Lost Item Report'}
          </button>
        </form>
      </div>
    </div>
  );
}
