import React, { useEffect, useState } from 'react';
import { Link, NavLink, useLocation, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Icon from './Icon.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [pendingCount, setPendingCount] = useState(0);

  const isHome = pathname === '/';

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 12);
    on();
    window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);

  useEffect(() => {
    setOpen(false);
  }, [pathname]);

  useEffect(() => {
    if (!user) {
      setPendingCount(0);
      return;
    }
    const fetchSummary = () => {
      api('/exchanges/summary')
        .then((d) => setPendingCount(d.pendingIncoming || 0))
        .catch(() => {});
    };
    fetchSummary();
    const onRefresh = () => fetchSummary();
    window.addEventListener('skillswap:refresh', onRefresh);
    return () => window.removeEventListener('skillswap:refresh', onRefresh);
  }, [user, pathname]);

  return (
    <header className={'nav-wrap' + (scrolled || !isHome ? ' scrolled' : '')}>
      <div className="container nav">
        <Link to="/" className="brand">
          <span className="logo"><Icon name="swap" size={16} stroke={2.4} /></span>
          SkillSwap
        </Link>
        <button className="menu-btn" aria-label="Menu" onClick={() => setOpen(!open)}>
          <Icon name={open ? 'close' : 'menu'} />
        </button>
        <nav className={'nav-links' + (open ? ' open' : '')}>
          <NavLink to="/marketplace">Marketplace</NavLink>
          <NavLink to="/matches">Matches</NavLink>
          <NavLink to="/dashboard" className="nav-dash">
            Dashboard
            {pendingCount > 0 && <span className="nav-badge" title={`${pendingCount} incoming request(s)`}>{pendingCount}</span>}
          </NavLink>
          {user ? (
            <>
              <Link to="/profile" className="btn btn-primary btn-sm">My profile</Link>
              <button className="btn btn-ghost btn-sm" onClick={() => { logout(); nav('/'); }}>Log out</button>
            </>
          ) : (
            <Link to="/auth" className="btn btn-primary btn-sm">Sign in</Link>
          )}
        </nav>
      </div>
    </header>
  );
}
