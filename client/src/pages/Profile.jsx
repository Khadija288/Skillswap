import React, { useEffect, useState } from 'react';
import { api, CATEGORIES, LEVELS } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import Icon from '../components/Icon.jsx';

function SkillList({ title, type, skills, chipClass, onEdit, onRemove }) {
  const [editingId, setEditingId] = useState(null);
  const [editVal, setEditVal] = useState({ category: 'Other', level: 'Beginner' });

  const startEdit = (s) => {
    setEditingId(s._id);
    setEditVal({ category: s.category, level: s.level });
  };

  const saveEdit = async (s) => {
    await onEdit(type, s._id, editVal);
    setEditingId(null);
  };

  return (
    <div className="card">
      <h3>{title}</h3>
      {skills.length === 0 && <p className="muted small">None yet. Add one on the right.</p>}
      {skills.map((s) => (
        <div key={s._id}>
          <div className="skill-row">
            <div>
              <strong>{s.name}</strong>
              <div className="muted small">{s.category}</div>
            </div>
            <span className="row" style={{ gap: 6 }}>
              <span className={'chip ' + chipClass}>{s.level}</span>
              <button type="button" className="x" style={{ fontSize: 15 }} title="Edit level/category" onClick={() => (editingId === s._id ? setEditingId(null) : startEdit(s))}>
                <Icon name="edit" size={14} />
              </button>
              <button type="button" className="x" title="Remove" onClick={() => onRemove(type, s._id)}>×</button>
            </span>
          </div>
          {editingId === s._id && (
            <div className="row" style={{ padding: '8px 0 12px', gap: 8 }}>
              <select style={{ margin: 0, flex: 1 }} value={editVal.category} onChange={(e) => setEditVal({ ...editVal, category: e.target.value })}>
                {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
              </select>
              <select style={{ margin: 0, flex: 1 }} value={editVal.level} onChange={(e) => setEditVal({ ...editVal, level: e.target.value })}>
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </select>
              <button type="button" className="btn btn-primary btn-sm" onClick={() => saveEdit(s)}>Save</button>
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export default function Profile() {
  const { user, setUser } = useAuth();
  const [form, setForm] = useState({
    name: user.name,
    department: user.department || '',
    semester: user.semester || 1,
    bio: user.bio || '',
    weekends: !!user.weekends,
    preferredMode: user.preferredMode || 'Both',
  });
  const [skill, setSkill] = useState({ type: 'offered', name: '', category: 'Programming', level: 'Beginner' });
  const [insights, setInsights] = useState(null);
  const [reputation, setReputation] = useState({ completedSwaps: 0, ratingCount: 0, avgRating: null, reviews: [] });
  const [msg, setMsg] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    setForm({
      name: user.name,
      department: user.department || '',
      semester: user.semester || 1,
      bio: user.bio || '',
      weekends: !!user.weekends,
      preferredMode: user.preferredMode || 'Both',
    });
    api('/ai/profile-insights').then((d) => setInsights(d.insights)).catch(() => {});
  }, [user]);

  useEffect(() => {
    api('/users/me/reputation').then((d) => setReputation(d.reputation)).catch(() => {});
  }, []);

  const flash = (m) => {
    setMsg(m);
    setTimeout(() => setMsg(''), 2500);
  };

  const save = async (e) => {
    if (e) e.preventDefault();
    setError('');
    try {
      const d = await api('/users/me', { method: 'PUT', body: { ...form, semester: Number(form.semester) } });
      setUser(d.user);
      flash('Profile saved');
    } catch (err) {
      setError(err.message);
    }
  };

  const addSkill = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const d = await api('/users/me/skills', { method: 'POST', body: skill });
      setUser(d.user);
      setSkill({ ...skill, name: '' });
      flash('Skill added');
    } catch (err) {
      setError(err.message);
    }
  };

  const quickAdd = async (type, name) => {
    setError('');
    try {
      const d = await api('/users/me/skills', {
        method: 'POST',
        body: { type, name, category: 'Other', level: type === 'offered' ? 'Intermediate' : 'Beginner' },
      });
      setUser(d.user);
      flash(`Added "${name}"`);
    } catch (err) {
      setError(err.message);
    }
  };

  const editSkill = async (type, id, updates) => {
    const d = await api(`/users/me/skills/${type}/${id}`, { method: 'PATCH', body: updates });
    setUser(d.user);
    flash('Skill updated');
  };

  const removeSkill = async (type, id) => {
    const d = await api(`/users/me/skills/${type}/${id}`, { method: 'DELETE' });
    setUser(d.user);
  };

  return (
    <main className="container">
      <div className="card profile-head">
        <div className="banner" />
        <div className="head-row">
          <Avatar name={user.name} size={92} />
          <div className="grow">
            <h2>{user.name}</h2>
            <div className="muted">
              {user.department || 'Department'} · Semester {user.semester} · {user.preferredMode || 'Both'} · Air University Karachi
            </div>
          </div>
          <div className="row">
            {reputation.avgRating && (
              <span className="badge badge-green" style={{ marginBottom: 0 }}>
                ★ {reputation.avgRating} ({reputation.completedSwaps} swaps)
              </span>
            )}
            <button className="btn btn-primary" onClick={save}>Save changes</button>
          </div>
        </div>
      </div>

      {msg && <div className="toast">{msg}</div>}
      {error && <p className="error">{error}</p>}

      {insights && (
        <div className="card ai-advisor" style={{ marginTop: 22 }}>
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <div className="row">
              <span className="ico" style={{ marginBottom: 0, width: 42, height: 42 }}><Icon name="spark" size={20} /></span>
              <div>
                <h3 style={{ margin: 0 }}>AI Profile Advisor</h3>
                <div className="muted small">Profile completeness: <strong>{insights.completeness}%</strong></div>
              </div>
            </div>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => { setForm({ ...form, bio: insights.suggestedBio }); flash('AI bio drafted in Edit Profile!'); }}
            >
              ✨ Polish Bio with AI
            </button>
          </div>
          <div className="bar" style={{ marginTop: 12 }}><span style={{ width: `${insights.completeness}%` }} /></div>
          {insights.tips.length > 0 && (
            <ul className="muted small" style={{ margin: '10px 0 0', paddingLeft: 18 }}>
              {insights.tips.map((t, i) => <li key={i}>{t}</li>)}
            </ul>
          )}
          {insights.suggestedToOffer.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <span className="label">High demand on campus (click to add to skills you offer):</span>
              <div className="chips">
                {insights.suggestedToOffer.map((s) => (
                  <button key={s.name} type="button" className="chip chip-btn" onClick={() => quickAdd('offered', s.name)}>
                    + {s.name} ({s.demand} seeking)
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      <div className="grid2 top">
        <div className="stack">
          <div className="card">
            <h3>About</h3>
            <p className="muted">{user.bio || 'Add a short bio so others know what you are looking for.'}</p>
          </div>
          <SkillList title="Skills I offer" type="offered" skills={user.offered} chipClass="chip-indigo" onEdit={editSkill} onRemove={removeSkill} />
          <SkillList title="Skills I want to learn" type="wanted" skills={user.wanted} chipClass="chip-green" onEdit={editSkill} onRemove={removeSkill} />

          <div className="card">
            <h3>Reputation & Peer Reviews</h3>
            <div className="muted small" style={{ marginBottom: 10 }}>
              {reputation.completedSwaps} completed swap(s) · {reputation.avgRating ? `${reputation.avgRating}/5 ★ average` : 'No ratings yet'}
            </div>
            {reputation.reviews.length === 0 ? (
              <p className="muted small">Complete a swap on your Dashboard to earn peer reviews.</p>
            ) : (
              <div className="stack-sm">
                {reputation.reviews.map((r, i) => (
                  <div key={i} className="review-box">
                    <div className="row" style={{ justifyContent: 'space-between' }}>
                      <strong>{r.fromName} <span className="muted small">({r.skillTaught})</span></strong>
                      <span className="badge badge-green" style={{ margin: 0 }}>{r.rating} ★</span>
                    </div>
                    {r.comment && <p className="muted small" style={{ margin: '4px 0 0' }}>“{r.comment}”</p>}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="stack">
          <form className="card" onSubmit={save}>
            <h3>Edit profile</h3>
            <label className="label">Full name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <div className="two">
              <div>
                <label className="label">Department</label>
                <input value={form.department} onChange={(e) => setForm({ ...form, department: e.target.value })} />
              </div>
              <div>
                <label className="label">Semester</label>
                <input type="number" min="1" max="12" value={form.semester} onChange={(e) => setForm({ ...form, semester: e.target.value })} />
              </div>
            </div>
            <label className="label">Preferred swap mode</label>
            <select value={form.preferredMode} onChange={(e) => setForm({ ...form, preferredMode: e.target.value })}>
              <option value="Both">Both (Online & On-Campus)</option>
              <option value="On-Campus">On-Campus</option>
              <option value="Online">Online</option>
            </select>
            <label className="label">Bio</label>
            <textarea rows="4" maxLength="400" value={form.bio} onChange={(e) => setForm({ ...form, bio: e.target.value })} />
            <label className="check"><input type="checkbox" checked={form.weekends} onChange={(e) => setForm({ ...form, weekends: e.target.checked })} /> Available on weekends</label>
            <button className="btn btn-outline">Save</button>
          </form>

          <form className="card" onSubmit={addSkill}>
            <h3>Add a skill</h3>
            <div className="two">
              <select value={skill.type} onChange={(e) => setSkill({ ...skill, type: e.target.value })}>
                <option value="offered">I can teach</option>
                <option value="wanted">I want to learn</option>
              </select>
              <select value={skill.level} onChange={(e) => setSkill({ ...skill, level: e.target.value })}>
                {LEVELS.map((l) => <option key={l}>{l}</option>)}
              </select>
            </div>
            <select value={skill.category} onChange={(e) => setSkill({ ...skill, category: e.target.value })}>
              {CATEGORIES.map((c) => <option key={c}>{c}</option>)}
            </select>
            <div className="searchbar">
              <input required placeholder="e.g. Python Programming" value={skill.name} onChange={(e) => setSkill({ ...skill, name: e.target.value })} />
              <button className="btn btn-outline">Add</button>
            </div>
          </form>
        </div>
      </div>
    </main>
  );
}
