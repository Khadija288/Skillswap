import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { api, CATEGORIES, LEVELS } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import StudentCard from '../components/StudentCard.jsx';
import StudentModal from '../components/StudentModal.jsx';
import RequestModal from '../components/RequestModal.jsx';
import Skeleton from '../components/Skeleton.jsx';

export default function Marketplace() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [params] = useSearchParams();
  const initialCat = params.get('category');

  const [q, setQ] = useState('');
  const [search, setSearch] = useState('');
  const [cats, setCats] = useState(initialCat ? [initialCat] : []);
  const [level, setLevel] = useState('');
  const [weekends, setWeekends] = useState(false);
  const [mutualOnly, setMutualOnly] = useState(false);
  const [sort, setSort] = useState('match');
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inspectTarget, setInspectTarget] = useState(null);
  const [target, setTarget] = useState(null);
  const [toast, setToast] = useState('');

  // Live debounced search
  useEffect(() => {
    const t = setTimeout(() => setSearch(q), 250);
    return () => clearTimeout(t);
  }, [q]);

  useEffect(() => {
    setLoading(true);
    const qs = new URLSearchParams({
      q: search,
      categories: cats.join(','),
      level,
      weekends,
      mutualOnly,
      sort,
    });
    api('/users?' + qs.toString())
      .then((d) => setUsers(d.users || []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, [search, cats, level, weekends, mutualOnly, sort, user]);

  const toggleCat = (c) => setCats((cur) => (cur.includes(c) ? cur.filter((x) => x !== c) : [...cur, c]));
  const clearAll = () => {
    setQ('');
    setSearch('');
    setCats([]);
    setLevel('');
    setWeekends(false);
    setMutualOnly(false);
    setSort('match');
  };

  const handleRequest = (student) => {
    if (!user) {
      nav('/auth');
      return;
    }
    setTarget(student);
  };

  const best = users.filter((u) => u.match.mutual);
  const rest = users.filter((u) => !u.match.mutual);

  return (
    <main className="container">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <span className="eyebrow">Discover</span><br />
          <h1 className="h1-sm">Skill Marketplace</h1>
        </div>
        <div className="muted small">
          {!loading && `${users.length} student${users.length === 1 ? '' : 's'} found · 100% free swaps`}
        </div>
      </div>

      {!user && (
        <div className="toast" style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', flexWrap: 'wrap', gap: 12 }}>
          <span>Browsing as guest — sign in to unlock personalized mutual match % and send swap requests.</span>
          <Link to="/auth" className="btn btn-primary btn-sm">Sign in / Demo</Link>
        </div>
      )}

      <form className="searchbar" onSubmit={(e) => { e.preventDefault(); setSearch(q); }}>
        <input
          placeholder="Search skills (e.g. Python, Graphic Design), department, or student…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
        />
        <select style={{ width: 'auto', minWidth: 165, margin: 0 }} value={sort} onChange={(e) => setSort(e.target.value)}>
          <option value="match">Sort: Best match</option>
          <option value="rating">Sort: Highest rated</option>
          <option value="swaps">Sort: Most swaps</option>
        </select>
        <button className="btn btn-primary">Search</button>
      </form>

      <div className="chips pad">
        <button className={'chip chip-btn' + (cats.length === 0 ? ' active' : '')} onClick={() => setCats([])}>All</button>
        {CATEGORIES.map((c) => (
          <button key={c} className={'chip chip-btn' + (cats.includes(c) ? ' active' : '')} onClick={() => toggleCat(c)}>{c}</button>
        ))}
      </div>

      <div className="layout">
        <aside className="card filters">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <h3 style={{ margin: 0 }}>Filters</h3>
            {(cats.length > 0 || level || weekends || mutualOnly || q) && (
              <button type="button" className="link small" onClick={clearAll}>Reset</button>
            )}
          </div>
          <div className="label">Category</div>
          {CATEGORIES.map((c) => (
            <label key={c} className="check"><input type="checkbox" checked={cats.includes(c)} onChange={() => toggleCat(c)} /> {c}</label>
          ))}
          <div className="label">Level offered</div>
          <div className="chips">
            {LEVELS.map((l) => (
              <button key={l} type="button" className={'chip chip-btn' + (level === l ? ' active' : '')} onClick={() => setLevel(level === l ? '' : l)}>{l}</button>
            ))}
          </div>
          <div className="label">Preferences</div>
          <label className="check"><input type="checkbox" checked={weekends} onChange={(e) => setWeekends(e.target.checked)} /> Weekends only</label>
          {user && (
            <label className="check"><input type="checkbox" checked={mutualOnly} onChange={(e) => setMutualOnly(e.target.checked)} /> Mutual matches only</label>
          )}
        </aside>

        <section>
          {toast && <div className="toast">{toast}</div>}
          {loading && <Skeleton n={4} />}
          {!loading && users.length === 0 && (
            <div className="card">
              <p className="muted">No students match these filters yet.</p>
              <button type="button" className="btn btn-outline btn-sm" onClick={clearAll}>Clear filters</button>
            </div>
          )}
          {best.length > 0 && (
            <>
              <h3 className="sec">Best mutual matches for you</h3>
              <div className="grid2">
                {best.map((u) => (
                  <StudentCard
                    key={u._id}
                    student={u}
                    highlight
                    isGuest={!user}
                    onInspect={setInspectTarget}
                    onRequest={handleRequest}
                  />
                ))}
              </div>
            </>
          )}
          {rest.length > 0 && (
            <>
              <h3 className="sec">{best.length > 0 ? 'More students offering skills' : 'Students offering skills'}</h3>
              <div className="grid2">
                {rest.map((u) => (
                  <StudentCard
                    key={u._id}
                    student={u}
                    isGuest={!user}
                    onInspect={setInspectTarget}
                    onRequest={handleRequest}
                  />
                ))}
              </div>
            </>
          )}
        </section>
      </div>

      {inspectTarget && (
        <StudentModal
          student={inspectTarget}
          isGuest={!user}
          onClose={() => setInspectTarget(null)}
          onRequest={handleRequest}
        />
      )}

      {target && (
        <RequestModal
          target={target}
          onClose={() => setTarget(null)}
          onSent={() => {
            setTarget(null);
            setToast('Request sent with an AI learning roadmap! Track it on your dashboard.');
            setTimeout(() => setToast(''), 4500);
          }}
        />
      )}
    </main>
  );
}
