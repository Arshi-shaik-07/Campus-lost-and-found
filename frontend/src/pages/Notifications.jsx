import React, { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Notifications() {
  const { user } = useAuth();
  const [notifications, setNotifications] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(() => {
    api.get('/notifications')
      .then(({ data }) => setNotifications(Array.isArray(data?.notifications) ? data.notifications : []))
      .catch(() => setNotifications([]))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => { load(); }, [load]);

  const markAllRead = async () => {
    await api.put('/notifications/mark-all-read');
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const markRead = async (id) => {
    await api.put(`/notifications/${id}/read`);
    setNotifications((prev) => prev.map((n) => n._id === id ? { ...n, read: true } : n));
  };

  const unread = notifications.filter((n) => !n.read).length;

  const typeColor = (type) => {
    if (type === 'claim_approved') return 'var(--success)';
    if (type === 'claim_rejected') return 'var(--danger)';
    return 'var(--primary)';
  };

  return (
    <div className="page-narrow">
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 24 }}>
        <div>
          <h1 style={{ fontSize: 22, fontWeight: 700 }}>Notifications</h1>
          {unread > 0 && (
            <p style={{ fontSize: 13, color: 'var(--text-muted)', marginTop: 2 }}>
              {unread} unread notification{unread !== 1 ? 's' : ''}
            </p>
          )}
        </div>
        {unread > 0 && (
          <button className="btn btn-ghost btn-sm" onClick={markAllRead}>
            Mark all as read
          </button>
        )}
      </div>

      {loading ? (
        <div className="loading">Loading…</div>
      ) : notifications.length === 0 ? (
        <div className="empty-state">
          <h3>No notifications yet</h3>
          <p>You'll be notified when your claim is approved or rejected.</p>
          <Link to="/search" className="btn btn-primary" style={{ marginTop: 16 }}>Browse Items</Link>
        </div>
      ) : (
        <div className="notif-list">
          {notifications.map((n) => (
            <div
              key={n._id}
              className={`notif-item ${n.read ? 'notif-read' : 'notif-unread'}`}
              onClick={() => !n.read && markRead(n._id)}
            >
              <div
                className="notif-dot"
                style={{ background: n.read ? 'var(--border)' : typeColor(n.type) }}
              />
              <div className="notif-content">
                <p className="notif-message">{n.message}</p>
                <p className="notif-time">
                  {new Date(n.createdAt).toLocaleString('en-US', {
                    month: 'short', day: 'numeric',
                    hour: '2-digit', minute: '2-digit',
                  })}
                  {!n.read && <span className="notif-new-badge">NEW</span>}
                </p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
