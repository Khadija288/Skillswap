import React, { useEffect, useState } from 'react';
import { api } from '../api.js';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';

export default function StudentModal({ student, onClose, onRequest, isGuest }) {
  const [detail, setDetail] = useState(student);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    api(`/users/${student._id}`)
      .then((d) => setDetail(d.user))
      .catch(() => {})
      .finally(() => setLoading(false));
  }, [student._id]);

  const m = detail.match || {};
  const rep = detail.reputation || {};
  const reviews = detail.reviews || [];

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="card modal modal-lg" onClick={(e) => e.stopPropagation()}>
        <div className="row">
          <Avatar name={detail.name} size={62} />
          <div className="grow">
            <div className="row" style={{ gap: 8 }}>
              <h3 style={{ margin: 0 }}>{detail.name}</h3>
              {m.mutual && <span className="badge badge-green" style={{ marginBottom: 0 }}>Mutual match · {m.percentage}%</span>}
            </div>
            <div className="muted small">
              {detail.department || 'University Student'} · Semester {detail.semester} · {detail.preferredMode || 'Both'}
              {detail.weekends ? ' · Available Weekends' : ''}
            </div>
          </div>
          <button type="button" className="x" onClick={onClose} aria-label="Close">×</button>
        </div>

        <div className="kpi-strip">
          <div>
            <strong>{rep.completedSwaps || 0}</strong>
            <span className="muted small">Completed swaps</span>
          </div>
          <div>
            <strong>{rep.avgRating ? `${rep.avgRating} ★` : 'New'}</strong>
            <span className="muted small">{rep.ratingCount ? `${rep.ratingCount} review(s)` : 'No ratings yet'}</span>
          </div>
          <div>
            <strong>{m.percentage ? `${m.percentage}%` : '—'}</strong>
            <span className="muted small">Compatibility</span>
          </div>
        </div>

        {detail.bio && (
          <>
            <div className="label">About</div>
            <p className="muted">{detail.bio}</p>
          </>
        )}

        {m.reasons && m.reasons.length > 0 && (
          <div className="ai-note">
            <Icon name="spark" size={16} />
            <div>
              <strong>AI Match Insight:</strong> {m.reasons.join(' ')}
            </div>
          </div>
        )}

        <div className="two">
          <div>
            <div className="label">Skills offered</div>
            <div className="chips">
              {(detail.offered || []).map((s) => (
                <span key={s._id || s.name} className="chip chip-indigo">{s.name} <em>{s.level}</em></span>
              ))}
            </div>
          </div>
          <div>
            <div className="label">Skills wanted</div>
            <div className="chips">
              {(detail.wanted || []).length === 0 && <span className="muted small">Open to suggestions</span>}
              {(detail.wanted || []).map((s) => (
                <span key={s._id || s.name} className="chip chip-green">{s.name}</span>
              ))}
            </div>
          </div>
        </div>

        <div className="label">Peer Reviews</div>
        {loading ? (
          <p className="muted small">Loading reviews…</p>
        ) : reviews.length === 0 ? (
          <p className="muted small">No completed swap reviews yet.</p>
        ) : (
          <div className="stack-sm">
            {reviews.map((r, i) => (
              <div key={i} className="review-box">
                <div className="row" style={{ justifyContent: 'space-between' }}>
                  <strong>{r.fromName} <span className="muted small">({r.skillTaught})</span></strong>
                  <span className="badge badge-gold" style={{ margin: 0 }}>{r.rating} ★</span>
                </div>
                {r.comment && <p className="muted small" style={{ margin: '4px 0 0' }}>“{r.comment}”</p>}
              </div>
            ))}
          </div>
        )}

        <div className="row end">
          <button type="button" className="btn btn-ghost" onClick={onClose}>Close</button>
          <button type="button" className="btn btn-primary" onClick={() => { onClose(); onRequest(detail); }}>
            {isGuest ? 'Sign in to request swap' : 'Send exchange request'} <Icon name="arrow" size={16} />
          </button>
        </div>
      </div>
    </div>
  );
}
