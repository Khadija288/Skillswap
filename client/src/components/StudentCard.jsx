import React from 'react';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';

export default function StudentCard({ student, onRequest, onInspect, highlight, isGuest }) {
  const m = student.match || {};
  const rep = student.reputation || {};

  return (
    <div className={'card student spot' + (highlight ? ' highlight' : '')}>
      <div className="card-badges">
        {m.mutual ? (
          <span className="badge badge-green">
            <Icon name="spark" size={12} /> Mutual match · {m.percentage}%
          </span>
        ) : m.percentage > 0 ? (
          <span className="badge badge-gold">
            <Icon name="spark" size={12} /> {m.percentage}% Match
          </span>
        ) : null}
        {rep.avgRating ? (
          <span className="badge badge-neutral" title={`${rep.ratingCount} peer review(s)`}>
            ★ {rep.avgRating} · {rep.completedSwaps} swap{rep.completedSwaps === 1 ? '' : 's'}
          </span>
        ) : null}
      </div>

      <div
        className={'row who' + (onInspect ? ' clickable' : '')}
        onClick={() => onInspect && onInspect(student)}
        title={onInspect ? 'View full student profile & reviews' : undefined}
      >
        <Avatar name={student.name} size={52} />
        <div className="grow">
          <strong className="sname">{student.name}</strong>
          <div className="muted small">
            {student.department || 'Student'} · Sem {student.semester}
            {student.weekends ? ' · Weekends' : ''}
            {student.preferredMode ? ` · ${student.preferredMode}` : ''}
          </div>
        </div>
      </div>

      <div className="label">Offers</div>
      <div className="chips">
        {student.offered.map((s) => (
          <span key={s._id || s.name} className="chip chip-indigo">{s.name} <em>{s.level}</em></span>
        ))}
      </div>

      <div className="label">Wants to learn</div>
      <div className="chips">
        {student.wanted.length === 0 && <span className="muted small">Nothing listed</span>}
        {student.wanted.map((s) => <span key={s._id || s.name} className="chip chip-green">{s.name}</span>)}
      </div>

      {m.mutual && (
        <p className="small muted trade">
          You teach <b>{m.iTeachThem.join(', ')}</b> · they teach <b>{m.theyTeachMe.join(', ')}</b>
        </p>
      )}
      {!m.mutual && m.reasons && m.reasons.length > 0 && (
        <p className="small muted trade">{m.reasons[0]}</p>
      )}

      <div className="row card-actions">
        {onInspect && (
          <button type="button" className="btn btn-ghost btn-sm" onClick={() => onInspect(student)}>
            View profile
          </button>
        )}
        <button type="button" className="btn btn-outline grow" onClick={() => onRequest(student)}>
          {isGuest ? 'Sign in to swap' : 'Request swap'} <Icon name="arrow" size={16} />
        </button>
      </div>
    </div>
  );
}
