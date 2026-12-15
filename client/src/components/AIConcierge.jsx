import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Avatar from './Avatar.jsx';
import Icon from './Icon.jsx';

const PROMPTS = [
  'Find my best mutual match',
  'Who can teach me Python?',
  'Suggest a 4-session swap plan',
  'What skills are trending on campus?',
];

export default function AIConcierge() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [open, setOpen] = useState(false);
  const [input, setInput] = useState('');
  const [busy, setBusy] = useState(false);
  const [history, setHistory] = useState([
    {
      role: 'ai',
      text: 'Assalam-o-Alaikum! I am your SkillSwap AI Matchmaker. Ask me to find mutual partners, check campus skill demand, or preview a 4-session swap plan.',
      recommendations: [],
    },
  ]);

  const ask = async (q) => {
    const question = (q || input).trim();
    if (!question || busy) return;
    setInput('');
    setHistory((h) => [...h, { role: 'user', text: question }]);
    setBusy(true);
    try {
      const d = await api('/ai/concierge', { method: 'POST', body: { question } });
      setHistory((h) => [...h, { role: 'ai', text: d.reply, recommendations: d.recommendations || [] }]);
    } catch (e) {
      setHistory((h) => [...h, { role: 'ai', text: 'Could not reach AI Matchmaker right now.', recommendations: [] }]);
    } finally {
      setBusy(false);
    }
  };

  return (
    <>
      <button
        type="button"
        className="ai-fab"
        onClick={() => setOpen((v) => !v)}
        aria-label="Open AI Matchmaker"
      >
        <Icon name={open ? 'close' : 'spark'} size={20} />
        <span>{open ? 'Close AI' : 'AI Matchmaker'}</span>
      </button>

      {open && (
        <aside className="card ai-drawer">
          <div className="ai-head">
            <div className="row">
              <span className="logo"><Icon name="spark" size={16} /></span>
              <div>
                <strong>SkillSwap AI Matchmaker</strong>
                <div className="muted small">Live peer matching & learning planner</div>
              </div>
            </div>
          </div>

          <div className="ai-body">
            {history.map((m, i) => (
              <div key={i} className={'ai-bubble ' + m.role}>
                <div style={{ whiteSpace: 'pre-line' }}>{m.text}</div>
                {m.recommendations && m.recommendations.length > 0 && (
                  <div className="ai-recs">
                    {m.recommendations.map((u) => (
                      <div key={u._id} className="ai-rec-card" onClick={() => { setOpen(false); nav(user ? '/matches' : '/marketplace'); }}>
                        <Avatar name={u.name} size={34} />
                        <div className="grow">
                          <strong>{u.name}</strong>
                          <div className="muted small">
                            Offers: {(u.offered || []).map((s) => s.name).join(', ')}
                            {u.match?.mutual ? ` · ${u.match.percentage}% Mutual` : ''}
                          </div>
                        </div>
                        <Icon name="arrow" size={14} />
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
            {busy && <div className="ai-bubble ai muted small">Analyzing matches…</div>}
          </div>

          <div className="ai-prompts">
            {PROMPTS.map((p) => (
              <button key={p} type="button" className="chip chip-btn" onClick={() => ask(p)}>{p}</button>
            ))}
          </div>

          <form className="searchbar ai-input" onSubmit={(e) => { e.preventDefault(); ask(); }}>
            <input
              placeholder="Ask AI Matchmaker…"
              value={input}
              onChange={(e) => setInput(e.target.value)}
            />
            <button className="btn btn-primary btn-sm" disabled={busy || !input.trim()}>
              <Icon name="send" size={15} />
            </button>
          </form>
        </aside>
      )}
    </>
  );
}
