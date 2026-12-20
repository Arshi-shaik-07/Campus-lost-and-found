import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Hero from '../components/Hero';
import ItemCard from '../components/ItemCard';
import api from '../api/axios';

export default function Home() {
  const navigate = useNavigate();
  const [recentLost, setRecentLost]   = useState([]);
  const [recentFound, setRecentFound] = useState([]);
  const [stats, setStats]             = useState({ totalLost: 0, totalFound: 0, recovered: 0 });
  const [loading, setLoading]         = useState(true);
  const [apiError, setApiError]       = useState('');

  useEffect(() => {
    Promise.all([
      api.get('/items/lost'),
      api.get('/items/found'),
    ])
      .then(([lostRes, foundRes]) => {
        const lost  = Array.isArray(lostRes.data)  ? lostRes.data  : [];
        const found = Array.isArray(foundRes.data) ? foundRes.data : [];

        setRecentLost(lost.slice(0, 4));
        setRecentFound(found.slice(0, 4));

        // Dynamic real stats
        setStats({
          totalLost:  lost.length,
          totalFound: found.length,
          recovered:  lost.filter((i) => i.status === 'Recovered').length
                    + found.filter((i) => i.status === 'Returned').length,
        });
      })
      .catch((err) => {
        if (err?.code === 'API_NOT_CONFIGURED') {
          setApiError('Backend API is not connected yet. Set VITE_API_URL in Vercel to load live items and enable login.');
        } else {
          setApiError('Unable to reach the backend server right now.');
        }
      })
      .finally(() => setLoading(false));
  }, []);

  const HOW_IT_WORKS = [
    { icon: '📝', title: '1. Register',     desc: 'Create a free student account to get started.',               path: '/register' },
    { icon: '📢', title: '2. Report',       desc: 'Submit a lost or found item report with details.',            path: '/report-lost' },
    { icon: '🔎', title: '3. Search',       desc: 'Browse reports to find a matching item.',                     path: '/search' },
    { icon: '✅', title: '4. Claim',        desc: 'Submit an ownership claim and get verified by an admin.',     path: '/search' },
  ];

  return (
    <>
      <Hero />

      {apiError && (
        <div className="container" style={{ marginTop: 20 }}>
          <div className="alert alert-info" style={{ marginBottom: 0 }}>
            <strong>Heads up:</strong> {apiError}
          </div>
        </div>
      )}

      {/* Dynamic Stats */}
      <section className="stats-section">
        <div className="stats-grid">
          <div className="stat-card">
            <div className="stat-number">{loading ? '—' : stats.totalLost}</div>
            <div className="stat-label">Items Reported Lost</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{loading ? '—' : stats.totalFound}</div>
            <div className="stat-label">Items Reported Found</div>
          </div>
          <div className="stat-card">
            <div className="stat-number">{loading ? '—' : stats.recovered}</div>
            <div className="stat-label">Items Returned</div>
          </div>
        </div>
      </section>

      {/* How It Works — each card is clickable */}
      <section className="section">
        <div className="container">
          <h2 className="section-title">How It Works</h2>
          <p className="section-sub">Four simple steps to recover your belongings — click any step to get started</p>
          <div className="steps-grid">
            {HOW_IT_WORKS.map((s) => (
              <div
                key={s.title}
                className="step-card step-card-link"
                onClick={() => navigate(s.path)}
                title={`Go to ${s.title}`}
              >
                <div className="step-icon">{s.icon}</div>
                <div className="step-title">{s.title}</div>
                <div className="step-desc">{s.desc}</div>
                <div className="step-arrow">→</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Recent Lost Items */}
      <section className="section section-dark">
        <div className="container">
          <h2 className="section-title">Recently Lost Items</h2>
          <p className="section-sub">These items are still being searched for</p>
          {loading ? (
            <div className="loading">Loading…</div>
          ) : recentLost.length === 0 ? (
            <div className="empty-state"><p>No active lost item reports yet.</p></div>
          ) : (
            <div className="items-list">
              {recentLost.map((item) => (
                <ItemCard key={item._id} item={item} type="lost" />
              ))}
            </div>
          )}
          <div className="text-center mt-24">
            <Link to="/search" className="btn btn-outline">View All Items →</Link>
          </div>
        </div>
      </section>

      {/* Recent Found Items */}
      <section className="section">
        <div className="container">
          <h2 className="section-title">Recently Found Items</h2>
          <p className="section-sub">These items are waiting to be claimed</p>
          {loading ? (
            <div className="loading">Loading…</div>
          ) : recentFound.length === 0 ? (
            <div className="empty-state"><p>No unclaimed found items yet.</p></div>
          ) : (
            <div className="items-list">
              {recentFound.map((item) => (
                <ItemCard key={item._id} item={item} type="found" />
              ))}
            </div>
          )}
          <div className="text-center mt-24">
            <Link to="/search" className="btn btn-outline">Browse Found Items →</Link>
          </div>
        </div>
      </section>
    </>
  );
}
