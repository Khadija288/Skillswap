import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../api.js';
import Skeleton from '../components/Skeleton.jsx';
import StudentCard from '../components/StudentCard.jsx';
import StudentModal from '../components/StudentModal.jsx';
import RequestModal from '../components/RequestModal.jsx';

export default function Matches() {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [inspectTarget, setInspectTarget] = useState(null);
  const [target, setTarget] = useState(null);
  const [toast, setToast] = useState('');

  useEffect(() => {
    api('/users/matches')
      .then((d) => setUsers(d.users || []))
      .catch(() => setUsers([]))
      .finally(() => setLoading(false));
  }, []);

  const mutual = users.filter((u) => u.match.mutual);
  const partial = users.filter((u) => !u.match.mutual);

  return (
    <main className="container">
      <span className="eyebrow">AI Recommended</span><br />
      <h1 className="h1-sm">Your matches</h1>
      <p className="muted">Ranked by mutual skill overlap, semantic similarity, skill level fit, and weekend availability.</p>
      {toast && <div className="toast">{toast}</div>}
      {loading && <Skeleton n={3} cols="grid3" />}
      {!loading && users.length === 0 && (
        <div className="card">
          <p>No matches yet. Add the skills you offer and the ones you want to learn so we can find partners.</p>
          <Link to="/profile" className="btn btn-primary">Update my profile</Link>
        </div>
      )}
      {mutual.length > 0 && (
        <>
          <h3 className="sec">Mutual matches ({mutual.length})</h3>
          <div className="grid3">
            {mutual.map((u) => (
              <StudentCard key={u._id} student={u} highlight onInspect={setInspectTarget} onRequest={setTarget} />
            ))}
          </div>
        </>
      )}
      {partial.length > 0 && (
        <>
          <h3 className="sec">One-way matches ({partial.length})</h3>
          <div className="grid3">
            {partial.map((u) => (
              <StudentCard key={u._id} student={u} onInspect={setInspectTarget} onRequest={setTarget} />
            ))}
          </div>
        </>
      )}
      {inspectTarget && (
        <StudentModal
          student={inspectTarget}
          onClose={() => setInspectTarget(null)}
          onRequest={setTarget}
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
