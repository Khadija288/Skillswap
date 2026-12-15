import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../AuthContext.jsx';
import Icon from '../components/Icon.jsx';

export default function Auth() {
  const { user, login, register } = useAuth();
  const nav = useNavigate();
  const [mode, setMode] = useState('login');
  const [form, setForm] = useState({ name: '', email: '', password: '', department: '', semester: 1 });
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  if (user) return <Navigate to="/marketplace" replace />;
  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  const demoLogin = async (email) => {
    setBusy(true);
    setError('');
    try {
      await login(email, 'password123');
      nav('/matches');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      if (mode === 'login') await login(form.email, form.password);
      else {
        await register({ ...form, semester: Number(form.semester) });
        nav('/profile');
        return;
      }
      nav('/marketplace');
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <main className="container auth">
      <aside className="auth-art">
        <span className="orb o1" /><span className="orb o3" />
        <span className="pill pill-dark"><span className="dot" /> SkillSwap · Air University</span>
        <h2>Your skills are <span className="gold-text">worth more</span> than money.</h2>
        <ul>
          <li><Icon name="spark" size={18} /> AI-ranked mutual skill matching</li>
          <li><Icon name="swap" size={18} /> Collaborative 4-session roadmaps & swap chat</li>
          <li><Icon name="shield" size={18} /> 100% free. No monetary transactions, ever</li>
        </ul>

        <div className="demo-box">
          <div className="label" style={{ color: 'var(--gold-hi)', marginTop: 0 }}>Quick Demo Login (Challenge Scenario)</div>
          <div className="stack-sm">
            <button type="button" className="btn btn-glass btn-sm block" disabled={busy} onClick={() => demoLogin('ayesha@example.com')}>
              Student A · Ayesha (Graphic Design ↔ Python)
            </button>
            <button type="button" className="btn btn-glass btn-sm block" disabled={busy} onClick={() => demoLogin('hamza@example.com')}>
              Student B · Hamza (Python ↔ Graphic Design)
            </button>
          </div>
        </div>
      </aside>

      <form className="card auth-form" onSubmit={submit}>
        <h2>{mode === 'login' ? 'Welcome back' : 'Create your profile'}</h2>
        <p className="muted">{mode === 'login' ? 'Sign in to continue swapping.' : 'Join in under a minute.'}</p>
        {mode === 'register' && (
          <>
            <label className="label">Full name</label>
            <input required value={form.name} onChange={set('name')} placeholder="Ayesha Khan" />
            <div className="two">
              <div>
                <label className="label">Department</label>
                <input value={form.department} onChange={set('department')} placeholder="Computer Science" />
              </div>
              <div>
                <label className="label">Semester</label>
                <input type="number" min="1" max="12" value={form.semester} onChange={set('semester')} />
              </div>
            </div>
          </>
        )}
        <label className="label">University email</label>
        <input type="email" required value={form.email} onChange={set('email')} placeholder="ayesha@example.com" />
        <label className="label">Password</label>
        <input type="password" required minLength="6" value={form.password} onChange={set('password')} placeholder="••••••••" />
        {error && <p className="error">{error}</p>}
        <button className="btn btn-primary block btn-lg" disabled={busy}>
          {busy ? 'Signing in…' : mode === 'login' ? 'Sign in' : 'Create account'}
        </button>
        <p className="muted small center">
          {mode === 'login' ? 'New here?' : 'Already have an account?'}{' '}
          <button type="button" className="link" onClick={() => setMode(mode === 'login' ? 'register' : 'login')}>
            {mode === 'login' ? 'Create profile' : 'Sign in'}
          </button>
        </p>
      </form>
    </main>
  );
}
