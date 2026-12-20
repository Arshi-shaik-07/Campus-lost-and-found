import React, { useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api/axios';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [unread, setUnread] = useState(0);

  // Poll for unread notifications every 30 seconds
  useEffect(() => {
    if (!user) { setUnread(0); return; }

    const fetch = () =>
      api.get('/notifications')
        .then(({ data }) => setUnread(data.unreadCount || 0))
        .catch(() => {});

    fetch();
    const interval = setInterval(fetch, 30000);
    return () => clearInterval(interval);
  }, [user]);

  const handleLogout = () => {
    logout();
    setUnread(0);
    navigate('/');
  };

  return (
    <nav className="navbar">
      <div className="navbar-inner">
        <Link to="/" className="navbar-brand">🎓 Campus Lost &amp; Found</Link>

        <div className="navbar-links">
          <NavLink to="/" end>Home</NavLink>
          <NavLink to="/search">Search Items</NavLink>
          {user && <NavLink to="/report-lost">Report Lost</NavLink>}
          {user && <NavLink to="/report-found">Report Found</NavLink>}
        </div>

        <div className="navbar-actions">
          {user ? (
            <>
              {/* Notification Bell */}
              <NavLink to="/notifications" className="notif-bell" title="Notifications">
                🔔
                {unread > 0 && (
                  <span className="notif-bell-count">{unread > 9 ? '9+' : unread}</span>
                )}
              </NavLink>

              {user.role === 'admin' && (
                <NavLink to="/admin" className="btn btn-sm" style={{ background: '#1f2937', color: '#fff' }}>
                  🛡️ Admin
                </NavLink>
              )}

              <NavLink to="/dashboard" className="btn btn-outline btn-sm">
                {user.username}
              </NavLink>
              <button className="btn btn-ghost btn-sm" onClick={handleLogout}>
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-ghost btn-sm">Login</Link>
              <Link to="/register" className="btn btn-primary btn-sm">Register</Link>
              <Link to="/admin-login" className="btn btn-sm" style={{ background: '#1f2937', color: '#fff' }}>
                🛡️ Admin
              </Link>
            </>
          )}
        </div>
      </div>
    </nav>
  );
}
