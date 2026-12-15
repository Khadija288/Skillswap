import React, { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';

export default function ExchangeWorkspaceModal({ exchange, onClose, onUpdated }) {
  const { user } = useAuth();
  const [ex, setEx] = useState(exchange);
  const [tab, setTab] = useState('roadmap');
  const [topic, setTopic] = useState('');
  const [notes, setNotes] = useState('');
  const [msgText, setMsgText] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  const myId = String(user._id);
  const iAmRequester = String(ex.requester._id) === myId;
  const other = iAmRequester ? ex.recipient : ex.requester;
  const theyTeach = iAmRequester ? ex.requestedSkill : ex.offeredSkill;
  const iTeach = iAmRequester ? ex.offeredSkill : ex.requestedSkill;

  const run = async (fn) => {
    setBusy(true);
    setError('');
    try {
      const d = await fn();
      setEx(d.exchange);
      onUpdated();
    } catch (e) {
      setError(e.message);
    } finally {
      setBusy(false);
    }
  };

  const logSession = (e) => {
    e.preventDefault();
    run(() => api(`/exchanges/${ex._id}/session`, { method: 'POST', body: { topic, notes } })).then(() => {
      setTopic('');
      setNotes('');
    });
  };

  const sendMessage = (e) => {
    e.preventDefault();
    if (!msgText.trim()) return;
    run(() => api(`/exchanges/${ex._id}/messages`, { method: 'POST', body: { text: msgText } })).then(() => {
      setMsgText('');
    });
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="row">
          <Avatar name={other.name} size={50} />
          <div className="grow">
            <h3 style={{ margin: 0 }}>Swap Workspace · {other.name}</h3>
            <div className="muted small">
              Learning <b>{theyTeach}</b> ↔ Teaching <b>{iTeach}</b> · {ex.mode || 'Hybrid'}
              {ex.scheduleNote ? ` · ${ex.scheduleNote}` : ''}
            </div>
          </div>
          <button type="button" className="x" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="tabs">
          <button type="button" className={'tab' + (tab === 'roadmap' ? ' active' : '')} onClick={() => setTab('roadmap')}>
            <Icon name="spark" size={14} /> AI Roadmap & Sessions ({ex.sessionsDone}/{ex.totalSessions})
          </button>
          <button type="button" className={'tab' + (tab === 'chat' ? ' active' : '')} onClick={() => setTab('chat')}>
            <Icon name="message" size={14} /> Chat ({(ex.messages || []).length})
          </button>
        </div>

        {error && <p className="error">{error}</p>}

        {tab === 'roadmap' && (
          <div className="stack-sm">
            <div className="row" style={{ justifyContent: 'space-between' }}>
              <span className="label" style={{ margin: 0 }}>Collaborative AI Learning Plan</span>
              {ex.status !== 'completed' && (
                <button
                  type="button"
                  className="link small"
                  disabled={busy}
                  onClick={() => run(() => api(`/exchanges/${ex._id}/roadmap/regenerate`, { method: 'POST' }))}
                >
                  Regenerate AI Plan
                </button>
              )}
            </div>

            <div className="roadmap-box">
              {(ex.roadmap || []).length === 0 && <p className="muted small">No roadmap steps yet. Click Regenerate AI Plan.</p>}
              {(ex.roadmap || []).map((item) => (
                <label key={item._id || item.session} className={'roadmap-check' + (item.done ? ' done' : '')}>
                  <input
                    type="checkbox"
                    checked={!!item.done}
                    disabled={busy || ex.status === 'completed' || ex.status === 'declined' || ex.status === 'cancelled'}
                    onChange={() => run(() => api(`/exchanges/${ex._id}/roadmap/toggle`, { method: 'POST', body: { itemId: item._id } }))}
                  />
                  <div>
                    <strong>{item.title}</strong>
                    <div className="muted small">{item.teachGoal}</div>
                    <div className="muted small">{item.learnGoal}</div>
                  </div>
                </label>
              ))}
            </div>

            {ex.status === 'accepted' && ex.sessionsDone < ex.totalSessions && (
              <form className="log-box" onSubmit={logSession}>
                <div className="label" style={{ marginTop: 0 }}>Log Completed Session #{ex.sessionsDone + 1}</div>
                <input
                  placeholder="Topic covered (e.g. Python loops & color palettes)"
                  value={topic}
                  onChange={(e) => setTopic(e.target.value)}
                />
                <input
                  placeholder="Quick takeaway or homework note (optional)"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                />
                <button className="btn btn-primary btn-sm" disabled={busy}>
                  <Icon name="check" size={14} /> Log session
                </button>
              </form>
            )}

            {(ex.sessions || []).length > 0 && (
              <>
                <div className="label">Session Log</div>
                <div className="stack-sm">
                  {ex.sessions.map((s, idx) => (
                    <div key={idx} className="review-box">
                      <strong>Session {s.number}: {s.topic}</strong>
                      {s.notes && <div className="muted small">{s.notes}</div>}
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        {tab === 'chat' && (
          <div className="stack-sm">
            <div className="chat-box">
              {(ex.messages || []).length === 0 && (
                <p className="muted small center">No messages yet. Say hi and coordinate your first session!</p>
              )}
              {(ex.messages || []).map((m, i) => {
                const mine = String(m.sender?._id || m.sender) === myId;
                return (
                  <div key={m._id || i} className={'chat-msg ' + (mine ? 'mine' : 'theirs')}>
                    <div className="chat-who">{mine ? 'You' : (m.sender?.name || other.name)}</div>
                    <div>{m.text}</div>
                  </div>
                );
              })}
            </div>
            <form className="searchbar" onSubmit={sendMessage}>
              <input
                placeholder="Coordinate timings, Zoom/Meet link, or campus spot…"
                maxLength="500"
                value={msgText}
                onChange={(e) => setMsgText(e.target.value)}
              />
              <button className="btn btn-primary" disabled={busy || !msgText.trim()}>
                <Icon name="send" size={16} />
              </button>
            </form>
          </div>
        )}
      </div>
    </div>
  );
}
