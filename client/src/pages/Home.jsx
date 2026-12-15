import React, { useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useAuth } from '../AuthContext.jsx';
import Avatar from '../components/Avatar.jsx';
import Icon from '../components/Icon.jsx';
import Reveal from '../components/Reveal.jsx';

const MARQUEE = ['Python Programming', 'Graphic Designing', 'Video Editing', 'Digital Marketing', 'React', 'Photography', 'Illustrator', 'Premiere Pro', 'SEO', 'Public Speaking', 'Figma UI/UX', 'Excel & Power BI', 'Content Writing', 'Motion Graphics'];

function Count({ to, suffix = '', prefix = '' }) {
  const ref = useRef(null);
  const [v, setV] = useState(0);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => {
      if (!e.isIntersecting) return;
      io.disconnect();
      const t0 = performance.now();
      const tick = (t) => {
        const p = Math.min((t - t0) / 1100, 1);
        setV(Math.round(to * (1 - Math.pow(1 - p, 3))));
        if (p < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
    });
    io.observe(el);
    return () => io.disconnect();
  }, [to]);
  return <span ref={ref}>{prefix}{v}{suffix}</span>;
}

const CATS = [
  ['Programming', 'code', 'Python, React, web, AI and more'],
  ['Graphic Design', 'palette', 'Branding, posters, Figma UI/UX'],
  ['Video Editing', 'film', 'Reels, DaVinci, Premiere, motion'],
  ['Digital Marketing', 'megaphone', 'SEO, social, analytics, campaigns'],
];

export default function Home() {
  const { user } = useAuth();
  const nav = useNavigate();
  const [top, setTop] = useState(null);
  const [stats, setStats] = useState({ studentsCount: 8, skillsCount: 16, completedSwaps: 2, categoriesCount: 4 });
  const card = useRef(null);

  useEffect(() => {
    api('/users/stats').then((d) => setStats(d)).catch(() => {});
  }, []);

  useEffect(() => {
    if (!user) return;
    api('/users/matches').then((d) => setTop((d.users || [])[0] || null)).catch(() => {});
  }, [user]);

  const a = user
    ? { name: user.name, teaches: user.offered[0]?.name, wants: user.wanted[0]?.name }
    : { name: 'Ayesha Khan', teaches: 'Graphic Designing', wants: 'Python Programming' };
  const b = top
    ? { name: top.name, teaches: top.match.theyTeachMe[0] || top.offered[0]?.name, wants: top.match.iTeachThem[0] || top.wanted[0]?.name }
    : { name: 'Hamza Malik', teaches: 'Python Programming', wants: 'Graphic Designing' };

  const tilt = (e) => {
    const el = card.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    el.style.transform = `perspective(900px) rotateY(${x * 10}deg) rotateX(${-y * 10}deg) translateZ(0)`;
  };
  const untilt = () => { if (card.current) card.current.style.transform = ''; };

  return (
    <main>
      <section className="hero-wrap">
        <span className="orb o1" /><span className="orb o2" /><span className="orb o3" />
        <div className="container hero">
          <div className="hero-copy">
            <span className="pill pill-dark"><span className="dot" /> Free peer skill exchange · Air University Karachi</span>
            <h1>Trade skills,<br /><span className="gold-text">not money.</span></h1>
            <p className="lead">
              Teach what you know, learn what you love. SkillSwap uses AI-assisted matching and collaborative session
              roadmaps so students grow without paying for a single course.
            </p>
            <div className="row">
              <button className="btn btn-primary btn-lg" onClick={() => nav(user ? '/matches' : '/auth')}>
                Find my match <Icon name="arrow" size={18} />
              </button>
              <Link to="/marketplace" className="btn btn-glass btn-lg">Browse skills</Link>
            </div>
            <div className="trust">
              <span><Icon name="shield" size={16} /> Zero money</span>
              <span><Icon name="spark" size={16} /> AI Matchmaker</span>
              <span><Icon name="users" size={16} /> Peer roadmaps</span>
            </div>
          </div>

          <div className="hero-visual">
            <span className="float-chip fc1">Python</span>
            <span className="float-chip fc2">Graphic Design</span>
            <span className="float-chip fc3">Video Editing</span>
            <span className="float-chip fc4">SEO</span>
            <div className="glass hero-card" ref={card} onMouseMove={tilt} onMouseLeave={untilt}>
              <span className="badge badge-green live">
                <span className="dot" /> {top ? `Mutual match · ${top.match.percentage}%` : !user ? 'Mutual match · 96%' : 'Your preview'}
              </span>
              <div className="swap">
                <div>
                  <Avatar name={a.name} size={52} />
                  <strong>{a.name}</strong>
                  <div className="label">Teaches</div>
                  <span className="chip chip-indigo">{a.teaches || '—'}</span>
                  <div className="label">Wants</div>
                  <span className="chip chip-green">{a.wants || '—'}</span>
                </div>
                <span className="swap-orb"><Icon name="swap" size={20} stroke={2.2} /></span>
                <div>
                  <Avatar name={b.name} size={52} />
                  <strong>{b.name}</strong>
                  <div className="label">Teaches</div>
                  <span className="chip chip-indigo">{b.teaches || '—'}</span>
                  <div className="label">Wants</div>
                  <span className="chip chip-green">{b.wants || '—'}</span>
                </div>
              </div>
              <Link to={user ? '/matches' : '/auth'} className="btn btn-primary block">Send exchange request</Link>
            </div>
          </div>
        </div>

        <div className="marquee" aria-hidden="true">
          <div className="marquee-track">
            {[...MARQUEE, ...MARQUEE].map((m, i) => (
              <span key={i}><i /> {m}</span>
            ))}
          </div>
        </div>
      </section>

      <section className="container section">
        <Reveal className="head center">
          <span className="eyebrow">How it works</span>
          <h2>Three steps to your first swap</h2>
        </Reveal>
        <div className="grid3 steps">
          {[
            ['01', 'users', 'Build your profile', 'List the skills you offer and the ones you want to learn with your level.'],
            ['02', 'spark', 'AI Skill Matching', 'Our matching engine scores and recommends mutual partners with complementary goals.'],
            ['03', 'swap', 'Swap with a roadmap', 'Send requests, follow an AI 4-session plan, chat, log sessions and rate each other.'],
          ].map(([n, ic, t, d], i) => (
            <Reveal key={n} delay={i * 120} className="card step spot">
              <span className="step-n">{n}</span>
              <span className="ico"><Icon name={ic} /></span>
              <h3>{t}</h3>
              <p className="muted">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container section">
        <Reveal className="head center">
          <span className="eyebrow">Popular categories</span>
          <h2>Find your next skill</h2>
        </Reveal>
        <div className="grid4">
          {CATS.map(([c, ic, d], i) => (
            <Reveal as={Link} to={`/marketplace?category=${encodeURIComponent(c)}`} key={c} delay={i * 90} className="card cat">
              <span className="ico"><Icon name={ic} size={26} /></span>
              <h3>{c}</h3>
              <p>{d}</p>
              <span className="go"><Icon name="arrow" size={18} /></span>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container section">
        <div className="stats">
          {[
            [stats.studentsCount, '', '', 'Active students'],
            [stats.skillsCount, '+', '', 'Skills on campus'],
            [0, '', 'Rs ', 'Money exchanged'],
            [stats.completedSwaps, '', '', 'Swaps completed'],
          ].map(([n, s, p, l], i) => (
            <Reveal key={l} delay={i * 100} className="stat">
              <b><Count to={n} suffix={s} prefix={p} /></b>
              <span>{l}</span>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container section">
        <Reveal className="head center">
          <span className="eyebrow">Why SkillSwap</span>
          <h2>Learning, made collaborative</h2>
        </Reveal>
        <div className="grid4 feats">
          {[
            ['spark', 'Smart AI matching', 'Mutual skill needs are scored by semantic similarity, level & schedule.'],
            ['calendar', 'AI session roadmaps', 'Every swap gets a structured 4-session syllabus & in-app workspace chat.'],
            ['star', 'Reputation & reviews', 'Earn ratings and peer reviews after every completed exchange.'],
            ['shield', '100% money-free', 'No fees, no subscriptions. Your skills are the only currency.'],
          ].map(([ic, t, d], i) => (
            <Reveal key={t} delay={i * 90} className="card feat spot">
              <span className="ico"><Icon name={ic} /></span>
              <h3>{t}</h3>
              <p className="muted">{d}</p>
            </Reveal>
          ))}
        </div>
      </section>

      <section className="container section">
        <Reveal className="cta">
          <span className="orb o2" />
          <div>
            <h2>Ready to swap?</h2>
            <p>Create your profile or try the 1-click demo accounts. No payments, ever.</p>
          </div>
          <Link to={user ? '/profile' : '/auth'} className="btn btn-primary btn-lg">Get started <Icon name="arrow" size={18} /></Link>
        </Reveal>
      </section>
    </main>
  );
}
