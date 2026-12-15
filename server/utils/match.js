const norm = (s) =>
  String(s || '')
    .trim()
    .toLowerCase()
    .replace(/ing\b/g, '')
    .replace(/\s+/g, ' ');

const rawNorm = (s) => String(s || '').trim().toLowerCase();

const LEVEL_RANK = { Beginner: 1, Intermediate: 2, Advanced: 3 };

// Semantic skill clusters so "Python Programming" matches "Python",
// "Graphic Designing" matches "UI/UX" or "Illustrator", etc.
const CLUSTERS = [
  ['python', 'python programming', 'django', 'flask', 'data science', 'machine learning', 'automation'],
  ['javascript', 'react', 'node', 'web development', 'web dev', 'frontend', 'backend', 'html', 'css', 'typescript'],
  ['graphic design', 'graphic designing', 'photoshop', 'illustrator', 'canva', 'branding', 'poster design', 'ui/ux', 'figma'],
  ['video editing', 'premiere pro', 'davinci', 'after effects', 'motion graphics', 'reels', 'cinematography'],
  ['digital marketing', 'seo', 'social media', 'content marketing', 'google ads', 'meta ads', 'copywriting'],
  ['photography', 'lightroom', 'portrait photography'],
  ['public speaking', 'communication', 'presentation'],
  ['excel', 'data analysis', 'power bi', 'sql'],
];

const clusterOf = (skillName) => {
  const n = rawNorm(skillName);
  const stemmed = norm(skillName);
  return CLUSTERS.findIndex((group) =>
    group.some((g) => n === g || stemmed === norm(g) || n.includes(g) || g.includes(n))
  );
};

/**
 * Compute similarity strength between an offered skill (a) and a wanted skill (b).
 * Returns { matched: boolean, strength: number (0..30), kind: string }
 */
function skillSimilarity(a, b) {
  const na = rawNorm(a.name);
  const nb = rawNorm(b.name);
  if (!na || !nb) return { matched: false, strength: 0, kind: '' };

  // 1. Exact or stemmed name match (e.g. "Graphic Design" <-> "Graphic Designing")
  if (na === nb || norm(na) === norm(nb)) {
    return { matched: true, strength: 30, kind: 'exact' };
  }

  // 2. Substring / token overlap (e.g. "Python Programming" <-> "Python")
  if (na.includes(nb) || nb.includes(na)) {
    return { matched: true, strength: 26, kind: 'direct' };
  }

  // 3. Semantic cluster match (e.g. "UI/UX" <-> "Graphic Design")
  const ca = clusterOf(na);
  const cb = clusterOf(nb);
  if (ca !== -1 && ca === cb) {
    return { matched: true, strength: 22, kind: 'related' };
  }

  // 4. Same non-Other category fallback
  if (a.category && a.category !== 'Other' && a.category === b.category) {
    return { matched: true, strength: 14, kind: 'category' };
  }

  return { matched: false, strength: 0, kind: '' };
}

/**
 * Compare the current user with another user.
 * theyTeachMe: skills the other offers that I want
 * iTeachThem:  skills I offer that the other wants
 * mutual: both directions exist (the Student A / Student B scenario)
 */
function analyze(me, other) {
  if (!me || !other) {
    return {
      mutual: false,
      score: 0,
      percentage: 0,
      theyTeachMe: [],
      iTeachThem: [],
      reasons: [],
    };
  }

  const theyTeachMatches = [];
  const iTeachMatches = [];

  for (const o of other.offered || []) {
    let best = null;
    for (const w of me.wanted || []) {
      const sim = skillSimilarity(o, w);
      if (sim.matched && (!best || sim.strength > best.strength)) {
        best = {
          skill: o.name,
          strength: sim.strength,
          kind: sim.kind,
          levelBonus: (LEVEL_RANK[o.level] || 1) >= (LEVEL_RANK[w.level] || 1) ? 5 : 1,
        };
      }
    }
    if (best) theyTeachMatches.push(best);
  }

  for (const o of me.offered || []) {
    let best = null;
    for (const w of other.wanted || []) {
      const sim = skillSimilarity(o, w);
      if (sim.matched && (!best || sim.strength > best.strength)) {
        best = {
          skill: o.name,
          strength: sim.strength,
          kind: sim.kind,
          levelBonus: (LEVEL_RANK[o.level] || 1) >= (LEVEL_RANK[w.level] || 1) ? 5 : 1,
        };
      }
    }
    if (best) iTeachMatches.push(best);
  }

  const mutual = theyTeachMatches.length > 0 && iTeachMatches.length > 0;
  const theyScore = theyTeachMatches.reduce((acc, m) => acc + m.strength + m.levelBonus, 0);
  const iScore = iTeachMatches.reduce((acc, m) => acc + m.strength + m.levelBonus, 0);
  const scheduleBonus = me.weekends && other.weekends ? 8 : 0;
  const modeBonus =
    me.preferredMode &&
    other.preferredMode &&
    (me.preferredMode === 'Both' || other.preferredMode === 'Both' || me.preferredMode === other.preferredMode)
      ? 4
      : 0;

  const score = theyScore + iScore + (mutual ? 40 : 0) + scheduleBonus + modeBonus;

  // Percentage scaled intuitively: mutual exact matches ~ 90-98%, one-way ~ 45-70%
  let percentage = 0;
  if (score > 0) {
    if (mutual) {
      const maxSingle = Math.max(
        ...theyTeachMatches.map((m) => m.strength),
        ...iTeachMatches.map((m) => m.strength)
      );
      const base = maxSingle >= 26 ? 84 : maxSingle >= 22 ? 78 : 70;
      percentage = Math.min(99, base + Math.min(15, Math.round((theyTeachMatches.length + iTeachMatches.length) * 3 + scheduleBonus * 0.5)));
    } else {
      percentage = Math.min(69, 38 + Math.round(score * 0.65));
    }
  }

  const reasons = [];
  if (mutual) {
    reasons.push(
      `Mutual swap: ${other.name.split(' ')[0]} teaches ${theyTeachMatches.map((m) => m.skill).join(', ')} while learning ${iTeachMatches.map((m) => m.skill).join(', ')}.`
    );
  } else if (theyTeachMatches.length > 0) {
    reasons.push(`Offers ${theyTeachMatches.map((m) => m.skill).join(', ')} that you want to learn.`);
  } else if (iTeachMatches.length > 0) {
    reasons.push(`Wants to learn ${iTeachMatches.map((m) => m.skill).join(', ')} that you can teach.`);
  }
  if (scheduleBonus > 0 && score > 0) reasons.push('Both available on weekends.');

  return {
    mutual,
    score,
    percentage,
    theyTeachMe: theyTeachMatches.map((m) => m.skill),
    iTeachThem: iTeachMatches.map((m) => m.skill),
    reasons,
  };
}

module.exports = { analyze, norm, rawNorm, skillSimilarity };
