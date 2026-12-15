import React, { useState } from 'react';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';

export default function RequestModal({ target, onClose, onSent }) {
  const { user } = useAuth();
  const myOptions = user.offered.map((s) => s.name);
  const theirOptions = target.offered.map((s) => s.name);
  const [offeredSkill, setOffered] = useState(target.match?.iTeachThem?.[0] || myOptions[0] || '');
  const [requestedSkill, setRequested] = useState(target.match?.theyTeachMe?.[0] || theirOptions[0] || '');
  const [mode, setMode] = useState('Hybrid');
  const [totalSessions, setTotalSessions] = useState(4);
  const [scheduleNote, setScheduleNote] = useState('');
  const [message, setMessage] = useState('');
  const [roadmapPreview, setRoadmapPreview] = useState(null);
  const [aiBusy, setAiBusy] = useState(false);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  const draftWithAI = async () => {
    setAiBusy(true);
    try {
      const d = await api('/ai/draft-message', {
        method: 'POST',
        body: { recipientId: target._id, offeredSkill, requestedSkill },
      });
      setMessage(d.draft);
    } catch (err) {
      setError(err.message);
    } finally {
      setAiBusy(false);
    }
  };

  const previewRoadmap = async () => {
    if (roadmapPreview) {
      setRoadmapPreview(null);
      return;
    }
    setAiBusy(true);
    try {
      const d = await api('/ai/roadmap-preview', {
        method: 'POST',
        body: { offeredSkill, requestedSkill, totalSessions: Number(totalSessions) },
      });
      setRoadmapPreview(d.roadmap);
    } catch (err) {
      setError(err.message);
    } finally {
      setAiBusy(false);
    }
  };

  const submit = async (e) => {
    e.preventDefault();
    setBusy(true);
    setError('');
    try {
      await api('/exchanges', {
        method: 'POST',
        body: {
          recipientId: target._id,
          offeredSkill,
          requestedSkill,
          message,
          mode,
          scheduleNote,
          totalSessions: Number(totalSessions),
        },
      });
      window.dispatchEvent(new Event('skillswap:refresh'));
      onSent();
    } catch (err) {
      setError(err.message);
      setBusy(false);
    }
  };

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <form className="card modal modal-lg" onClick={(e) => e.stopPropagation()} onSubmit={submit}>
        <div className="row">
          <Avatar name={target.name} />
          <div className="grow">
            <h3 style={{ margin: 0 }}>Swap with {target.name}</h3>
            <div className="muted small">
              {target.department} · Sem {target.semester} · 100% Free Barter
            </div>
          </div>
          <button type="button" className="x" onClick={onClose} aria-label="Close">×</button>
        </div>

        {myOptions.length === 0 ? (
          <p className="error">Add at least one skill you offer in your profile first.</p>
        ) : (
          <>
            <div className="two">
              <div>
                <label className="label">I will teach</label>
                <select value={offeredSkill} onChange={(e) => { setOffered(e.target.value); setRoadmapPreview(null); }}>
                  {myOptions.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
              <div>
                <label className="label">I want to learn</label>
                <select value={requestedSkill} onChange={(e) => { setRequested(e.target.value); setRoadmapPreview(null); }}>
                  {theirOptions.map((s) => <option key={s}>{s}</option>)}
                </select>
              </div>
            </div>

            <div className="two">
              <div>
                <label className="label">Mode</label>
                <select value={mode} onChange={(e) => setMode(e.target.value)}>
                  <option value="Hybrid">Hybrid (Online & On-Campus)</option>
                  <option value="On-Campus">On-Campus (Air University)</option>
                  <option value="Online">Online (Meet / Discord)</option>
                </select>
              </div>
              <div>
                <label className="label">Sessions planned</label>
                <select value={totalSessions} onChange={(e) => { setTotalSessions(Number(e.target.value)); setRoadmapPreview(null); }}>
                  <option value={2}>2 sessions (Quick crash swap)</option>
                  <option value={4}>4 sessions (Standard roadmap)</option>
                  <option value={6}>6 sessions (Deep dive)</option>
                </select>
              </div>
            </div>

            <label className="label">Suggested schedule (optional)</label>
            <input
              maxLength="160"
              value={scheduleNote}
              onChange={(e) => setScheduleNote(e.target.value)}
              placeholder="e.g. Saturdays 2 PM or weekday evenings"
            />

            <div className="row" style={{ justifyContent: 'space-between', marginTop: 10 }}>
              <label className="label" style={{ margin: 0 }}>Message (optional)</label>
              <button type="button" className="link small" disabled={aiBusy} onClick={draftWithAI}>
                <Icon name="spark" size={13} /> Draft intro with AI
              </button>
            </div>
            <textarea
              rows="3"
              maxLength="300"
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Say hi and suggest how you would like to swap…"
            />

            <div style={{ marginTop: 8 }}>
              <button type="button" className="link small" disabled={aiBusy} onClick={previewRoadmap}>
                {roadmapPreview ? 'Hide AI learning roadmap' : '✨ Preview auto-generated AI learning roadmap'}
              </button>
              {roadmapPreview && (
                <div className="roadmap-box">
                  {roadmapPreview.map((r) => (
                    <div key={r.session} className="roadmap-step">
                      <strong>Session {r.session}</strong>
                      <div className="muted small">{r.teachGoal} · {r.learnGoal}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </>
        )}

        {error && <p className="error">{error}</p>}
        <div className="row end">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Cancel</button>
          <button className="btn btn-primary" disabled={busy || myOptions.length === 0}>
            {busy ? 'Sending…' : 'Send exchange request'}
          </button>
        </div>
      </form>
    </div>
  );
}
