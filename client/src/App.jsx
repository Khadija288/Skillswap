import React, { useEffect } from 'react';
import { Routes, Route, Navigate, Link, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext.jsx';
import Navbar from './components/Navbar.jsx';
import AIConcierge from './components/AIConcierge.jsx';
import Icon from './components/Icon.jsx';
import Home from './pages/Home.jsx';
import Auth from './pages/Auth.jsx';
import Marketplace from './pages/Marketplace.jsx';
import Matches from './pages/Matches.jsx';
import Profile from './pages/Profile.jsx';
import Dashboard from './pages/Dashboard.jsx';

function Protected({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <div className="container muted">Loading…</div>;
  return user ? children : <Navigate to="/auth" replace />;
}

export default function App() {
  const { pathname } = useLocation();
  const home = pathname === '/';

  // Cursor-follow golden spotlight on any element with the "spot" class.
  useEffect(() => {
    const move = (e) => {
      const el = e.target.closest && e.target.closest('.spot');
      if (!el) return;
      const r = el.getBoundingClientRect();
      el.style.setProperty('--mx', e.clientX - r.left + 'px');
      el.style.setProperty('--my', e.clientY - r.top + 'px');
    };
    document.addEventListener('mousemove', move, { passive: true });
    return () => document.removeEventListener('mousemove', move);
  }, []);

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [pathname]);

  return (
    <>
      <Navbar />
      <div key={pathname} className={'page-anim' + (home ? '' : ' page-pad')}>
        <Routes>
          <Route path="/" element={<Home />} />
          <Route path="/auth" element={<Auth />} />
          <Route path="/marketplace" element={<Marketplace />} />
          <Route path="/matches" element={<Protected><Matches /></Protected>} />
          <Route path="/dashboard" element={<Protected><Dashboard /></Protected>} />
          <Route path="/profile" element={<Protected><Profile /></Protected>} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </div>
      <AIConcierge />
      <footer className="footer">
        <div className="container foot">
          <div>
            <Link to="/" className="brand"><span className="logo"><Icon name="swap" size={16} stroke={2.4} /></span>SkillSwap</Link>
            <p>A non-monetary skill exchange for university students. Teach what you know, learn what you love.</p>
          </div>
          <div className="foot-links">
            <Link to="/marketplace">Marketplace</Link>
            <Link to="/matches">Matches</Link>
            <Link to="/dashboard">Dashboard</Link>
            <Link to="/profile">My profile</Link>
          </div>
        </div>
        <div className="container foot-bottom">© 2026 SkillSwap · Built at Air University Karachi · No payments, ever.</div>
      </footer>
    </>
  );
}
