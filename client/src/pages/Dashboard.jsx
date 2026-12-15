import React, { useCallback, useEffect, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import Icon from '../components/Icon.jsx';
import Skeleton from '../components/Skeleton.jsx';
import ExchangeWorkspaceModal from '../components/ExchangeWorkspaceModal.jsx';

function Feedback({ exchange, myId, onDone }) {
  const mine = exchange.feedback.find((f) => String(f.from) === myId);
  const theirs = exchange.feedback.find((f) => String(f.from) !== myId);
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(5);
  const [comment, setComment] = useState('');
  const [error, setError] = useState('');

  const submit = async () => {
    try {
      await api(`/exchanges/${exchange._id}/feedback`, { method: 'POST', body: { rating, comment } });
      onDone();
    } catch (e) {
      setError(e.message);
    }
  };

  return (
    <div className="stack-sm">
      {theirs && (
        <div className="review-box">
          <div className="row" style={{ justifyContent: 'space-between' }}>
            <strong className="small">Partner rated you</strong>
            <span className="badge badge-green" style={{ margin: 0 }}>{theirs.rating} ★</span>
          </div>
          {theirs.comment && <p className="muted small" style={{ margin: '4px 0 0' }}>“{theirs.comment}”</p>}
        </div>
      )}
      {mine ? (
        <div className="muted small">You rated this swap {mine.rating}/5 ★ {mine.comment ? `· “${mine.comment}”` : ''}</div>
      ) : !open ? (
        <button className="btn btn-outline block" onClick={() => setOpen(true)}>Leave feedback</button>
      ) : (
        <div className="stack-sm">
          <select value={rating} onChange={(e) => setRating(Number(e.target.value))}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} ★</option>)}
          </select>
          <input placeholder="Comment (optional)" value={comment} onChange={(e) => setComment(e.target.value)} />
          {error && <p className="error">{error}</p>}
          <button className="btn btn-primary block" onClick={submit}>Submit feedback</button>
        </div>
      )}
    </div>
  );
}

export default function Dashboard() {
  const { user } = useAuth();
  const [list, setList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [view, setView] = useState('board');
  const [workspaceEx, setWorkspaceEx] = useState(null);

  const load = useCallback(() => {
    api('/exchanges')
      .then((d) => setList(d.exchanges || []))
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const act = async (id, action) => {
    setError('');
    try {
      await api(`/exchanges/${id}/${action}`, { method: 'POST' });
      window.dispatchEvent(new Event('skillswap:refresh'));
      load();
    } catch (e) {
      setError(e.message);
    }
  };

  const myId = String(user._id);
  const pending = list.filter((e) => e.status === 'pending');
  const accepted = list.filter((e) => e.status === 'accepted');
  const completed = list.filter((e) => e.status === 'completed');
  const history = list.filter((e) => e.status === 'declined' || e.status === 'cancelled');

  const incomingCount = pending.filter((e) => String(e.recipient._id) === myId).length;
  const totalSessions = list.reduce((sum, e) => sum + (e.sessionsDone || 0), 0);

  const Card = ({ e, children }) => {
    const iAmRequester = String(e.requester._id) === myId;
    const other = iAmRequester ? e.recipient : e.requester;
    const theyTeach = iAmRequester ? e.requestedSkill : e.offeredSkill;
    const iTeach = iAmRequester ? e.offeredSkill : e.requestedSkill;
    const sub =
      e.status === 'pending'
        ? iAmRequester ? 'Sent by you · awaiting reply' : 'Incoming request'
        : e.status === 'accepted'
        ? 'In progress'
        : e.status === 'completed'
        ? 'Completed'
        : e.status === 'declined'
        ? 'Declined'
        : 'Cancelled';

    return (
      <div className="card">
        <div className="row">
          <Avatar name={other.name} />
          <div className="grow">
            <strong>{other.name}</strong>
            <div className="muted small">{sub} · {e.mode || 'Hybrid'}</div>
          </div>
          <button
            type="button"
            className="btn btn-ghost btn-sm"
            title="Open AI Roadmap & Chat Workspace"
            onClick={() => setWorkspaceEx(e)}
          >
            <Icon name="message" size={15} />
            {(e.messages || []).length > 0 && <span className="small">{e.messages.length}</span>}
          </button>
        </div>

        <p><strong>Learn {theyTeach}</strong> for your <strong>{iTeach}</strong></p>
        {e.scheduleNote && <div className="muted small"><Icon name="calendar" size={12} /> {e.scheduleNote}</div>}
        {e.message && <p className="muted small">“{e.message}”</p>}

        {e.status === 'accepted' && (
          <>
            <div className="bar"><span style={{ width: `${(e.sessionsDone / e.totalSessions) * 100}%` }} /></div>
            <div className="muted small">Session {e.sessionsDone} of {e.totalSessions}</div>
          </>
        )}

        {children({ iAmRequester })}

        <button
          type="button"
          className="link small"
          style={{ marginTop: 10, display: 'inline-flex', alignItems: 'center', gap: 5 }}
          onClick={() => setWorkspaceEx(e)}
        >
          <Icon name="spark" size={13} /> Open Workspace (AI Plan & Chat)
        </button>
      </div>
    );
  };

  const Col = ({ title, items, tone, render }) => (
    <section>
      <div className="col-head">
        <h3>{title}</h3>
        <span className={'count ' + tone}>{items.length}</span>
      </div>
      <div className="stack">
        {items.length === 0 && <div className="card muted small">Nothing here yet.</div>}
        {items.map((e) => <Card key={e._id} e={e}>{render(e)}</Card>)}
      </div>
    </section>
  );

  return (
    <main className="container">
      <div className="row" style={{ justifyContent: 'space-between', alignItems: 'flex-end' }}>
        <div>
          <span className="eyebrow">Your exchanges</span><br />
          <h1 className="h1-sm">Exchange Dashboard</h1>
        </div>
        <div className="tabs" style={{ margin: 0 }}>
          <button type="button" className={'tab' + (view === 'board' ? ' active' : '')} onClick={() => setView('board')}>
            Active Board ({pending.length + accepted.length + completed.length})
          </button>
          <button type="button" className={'tab' + (view === 'history' ? ' active' : '')} onClick={() => setView('history')}>
            History ({history.length})
          </button>
        </div>
      </div>

      <div className="kpi-strip dashboard-kpis">
        <div>
          <strong>{incomingCount}</strong>
          <span className="muted small">Incoming requests</span>
        </div>
        <div>
          <strong>{accepted.length}</strong>
          <span className="muted small">Active swaps</span>
        </div>
        <div>
          <strong>{totalSessions}</strong>
          <span className="muted small">Sessions completed</span>
        </div>
        <div>
          <strong>{completed.length}</strong>
          <span className="muted small">Finished exchanges</span>
        </div>
      </div>

      {error && <p className="error">{error}</p>}
      {loading ? <Skeleton n={3} cols="grid3" /> : view === 'board' ? (
        <div className="grid3 board">
          <Col title="Pending" items={pending} tone="indigo" render={(e) => ({ iAmRequester }) =>
            iAmRequester ? (
              <button className="btn btn-outline block" onClick={() => act(e._id, 'cancel')}>Cancel request</button>
            ) : (
              <div className="row" style={{ marginTop: 8 }}>
                <button className="btn btn-primary grow" onClick={() => act(e._id, 'accept')}>Accept</button>
                <button className="btn btn-outline grow" onClick={() => act(e._id, 'decline')}>Decline</button>
              </div>
            )} />
          <Col title="Accepted" items={accepted} tone="indigo" render={(e) => () => (
            <div className="stack-sm" style={{ marginTop: 8 }}>
              <button className="btn btn-outline block" disabled={e.sessionsDone >= e.totalSessions} onClick={() => act(e._id, 'session')}>
                Quick log session ({e.sessionsDone}/{e.totalSessions})
              </button>
              <button className="btn btn-primary block" onClick={() => act(e._id, 'complete')}>Mark complete</button>
            </div>
          )} />
          <Col title="Completed" items={completed} tone="green" render={(e) => () => <Feedback exchange={e} myId={myId} onDone={load} />} />
        </div>
      ) : (
        <div className="grid3" style={{ marginTop: 18 }}>
          {history.length === 0 && <div className="card muted small">No declined or cancelled exchanges.</div>}
          {history.map((e) => <Card key={e._id} e={e}>{() => null}</Card>)}
        </div>
      )}

      {workspaceEx && (
        <ExchangeWorkspaceModal
          exchange={workspaceEx}
          onClose={() => setWorkspaceEx(null)}
          onUpdated={load}
        />
      )}
    </main>
  );
}
