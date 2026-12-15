const { analyze, rawNorm } = require('./match');

// Curriculum templates keyed by topic keywords for realistic, actionable 4-session roadmaps
const TRACKS = [
  {
    keys: ['python', 'programming', 'javascript', 'react', 'web', 'code', 'sql', 'data'],
    steps: [
      'Environment Setup & Core Syntax',
      'Control Flow, Functions & Real Examples',
      'Working with Data, Libraries & Debugging',
      'Mini-Project Build & Code Review',
    ],
  },
  {
    keys: ['graphic', 'design', 'photoshop', 'illustrator', 'ui', 'ux', 'figma', 'canva', 'poster'],
    steps: [
      'Visual Hierarchy, Grids & Color Theory',
      'Typography, Layout & Tool Shortcuts',
      'Designing a Real Campus Poster / UI Screen',
      'Critique, Export Formats & Portfolio Polish',
    ],
  },
  {
    keys: ['video', 'premiere', 'davinci', 'film', 'after effects', 'motion', 'reel'],
    steps: [
      'Timeline Workflow, Cuts & Storytelling Pacing',
      'Audio Cleanup, Music Sync & Transitions',
      'Color Grading, Titles & Motion Presets',
      'Final Reel Export & Feedback Session',
    ],
  },
  {
    keys: ['marketing', 'seo', 'social', 'content', 'ads', 'branding'],
    steps: [
      'Audience Personas & Channel Strategy',
      'Content Hooks, Copywriting & Visual Briefs',
      'SEO / Analytics & Campaign Optimization',
      'Live Campaign Audit & Growth Plan',
    ],
  },
];

function stepsForSkill(skillName) {
  const n = rawNorm(skillName);
  const found = TRACKS.find((t) => t.keys.some((k) => n.includes(k)));
  if (found) return found.steps;
  return [
    `${skillName}: Foundations & Essential Tools`,
    `${skillName}: Guided Practice & Core Techniques`,
    `${skillName}: Hands-On Challenge & Troubleshooting`,
    `${skillName}: Capstone Review & Next Steps`,
  ];
}

/**
 * Generates a collaborative N-session SkillSwap roadmap where both partners
 * teach and learn in each session.
 */
function generateRoadmap(offeredSkill, requestedSkill, totalSessions = 4) {
  const count = Math.max(1, Math.min(10, Number(totalSessions) || 4));
  const teachSteps = stepsForSkill(offeredSkill);
  const learnSteps = stepsForSkill(requestedSkill);

  const items = [];
  for (let i = 0; i < count; i++) {
    const t = teachSteps[i % teachSteps.length];
    const l = learnSteps[i % learnSteps.length];
    items.push({
      session: i + 1,
      title: `Session ${i + 1}: ${offeredSkill} ↔ ${requestedSkill}`,
      teachGoal: `Teach ${offeredSkill}: ${t}`,
      learnGoal: `Learn ${requestedSkill}: ${l}`,
      done: false,
    });
  }
  return items;
}

/**
 * Drafts a friendly, specific swap proposal message for RequestModal.
 */
function draftIntroMessage({ me, target, offeredSkill, requestedSkill }) {
  const firstMe = (me?.name || 'there').split(' ')[0];
  const firstTarget = (target?.name || 'there').split(' ')[0];
  const avail = me?.weekends && target?.weekends ? 'I noticed we are both free on weekends!' : 'I am flexible with timings after classes.';
  const dept = me?.department ? ` from ${me.department}` : '';
  return `Hi ${firstTarget}! I'm ${firstMe}${dept}. I'd love to trade ${offeredSkill} for ${requestedSkill} with you—4 short focused sessions with a mini-project at the end. ${avail} Let me know what schedule works best!`;
}

/**
 * Analyzes user profile against live campus marketplace demand.
 */
function adviseProfile(user, allUsers) {
  const demandCounts = {};
  const supplyCounts = {};
  for (const u of allUsers) {
    if (String(u._id) === String(user._id)) continue;
    for (const w of u.wanted || []) {
      const k = w.name.trim();
      demandCounts[k] = (demandCounts[k] || 0) + 1;
    }
    for (const o of u.offered || []) {
      const k = o.name.trim();
      supplyCounts[k] = (supplyCounts[k] || 0) + 1;
    }
  }

  const myOffered = new Set((user.offered || []).map((s) => rawNorm(s.name)));
  const myWanted = new Set((user.wanted || []).map((s) => rawNorm(s.name)));

  const topInDemand = Object.entries(demandCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, demand: count }));

  const suggestedToOffer = topInDemand
    .filter((item) => !myOffered.has(rawNorm(item.name)))
    .slice(0, 3);

  const popularSupply = Object.entries(supplyCounts)
    .sort((a, b) => b[1] - a[1])
    .map(([name, count]) => ({ name, teachers: count }))
    .filter((item) => !myWanted.has(rawNorm(item.name)))
    .slice(0, 3);

  // Completeness score
  let completeness = 25; // base account
  if (user.department) completeness += 10;
  if (user.bio && user.bio.length >= 20) completeness += 15;
  if ((user.offered || []).length > 0) completeness += 25;
  if ((user.wanted || []).length > 0) completeness += 25;

  const tips = [];
  if (!user.bio || user.bio.length < 20) tips.push('Add a short bio mentioning your learning goals and project style.');
  if ((user.offered || []).length === 0) tips.push('List at least one skill you can teach so partners can discover you.');
  if ((user.wanted || []).length === 0) tips.push('Add skills you want to learn to unlock mutual match recommendations.');
  if (!user.weekends) tips.push('Toggle weekend availability if you are free Saturdays/Sundays—many students swap then.');

  const deptText = user.department ? `${user.department} student` : 'University student';
  const offText = (user.offered || []).map((s) => s.name).slice(0, 2).join(' & ') || 'my core skills';
  const wantText = (user.wanted || []).map((s) => s.name).slice(0, 2).join(' & ') || 'new creative & tech skills';
  const suggestedBio = `${deptText} (Semester ${user.semester || 1}) passionate about peer-to-peer learning. Happy to teach ${offText} in exchange for hands-on sessions in ${wantText}.`;

  return {
    completeness,
    tips,
    suggestedBio,
    suggestedToOffer,
    suggestedToLearn: popularSupply,
    topInDemand: topInDemand.slice(0, 5),
  };
}

/**
 * Built-in AI Matchmaker Concierge: answers natural-language questions using live DB users.
 */
function answerConcierge({ question, me, others }) {
  const q = rawNorm(question);
  const scored = others.map((u) => ({
    ...u,
    match: me ? analyze(me, u) : { mutual: false, score: 0, percentage: 0, theyTeachMe: [], iTeachThem: [], reasons: [] },
  }));

  // 1. Check if asking about a specific skill or keyword
  const keywords = ['python', 'graphic', 'design', 'video', 'marketing', 'seo', 'react', 'javascript', 'programming', 'illustrator', 'premiere', 'davinci', 'ui', 'ux', 'excel', 'photography'];
  const mentioned = keywords.filter((k) => q.includes(k));

  if (mentioned.length > 0 && (q.includes('who') || q.includes('find') || q.includes('teach') || q.includes('learn') || q.includes('swap') || q.includes('mentor'))) {
    const hits = scored
      .filter((u) =>
        (u.offered || []).some((s) => mentioned.some((k) => rawNorm(s.name).includes(k) || rawNorm(s.category).includes(k)))
      )
      .sort((a, b) => b.match.score - a.match.score)
      .slice(0, 3);

    if (hits.length > 0) {
      return {
        reply: `I found ${hits.length} student${hits.length > 1 ? 's' : ''} on campus offering skills matching "${mentioned.join(', ')}". ${
          hits[0].match.mutual
            ? `${hits[0].name} is a ${hits[0].match.percentage}% mutual match for you!`
            : `Click any card below to view their profile or send a swap request.`
        }`,
        recommendations: hits,
      };
    }
    return {
      reply: `No student has listed "${mentioned.join(', ')}" yet, but you can add it to your "Skills I want to learn" on your Profile so incoming students match with you automatically!`,
      recommendations: [],
    };
  }

  // 2. Asking for best matches / recommendations
  if (q.includes('match') || q.includes('best') || q.includes('recommend') || q.includes('partner')) {
    if (!me) {
      const top = scored.slice(0, 3);
      return {
        reply: 'Sign in to get personalized mutual match scores! Meanwhile, here are some active students on SkillSwap:',
        recommendations: top,
      };
    }
    const matches = scored.filter((u) => u.match.score > 0).sort((a, b) => b.match.score - a.match.score).slice(0, 3);
    if (matches.length === 0) {
      return {
        reply: 'You do not have skill matches yet. Add both offered and desired skills on your Profile page so I can pair you with complementary students!',
        recommendations: [],
      };
    }
    const top = matches[0];
    return {
      reply: top.match.mutual
        ? `Your #1 mutual match is ${top.name} (${top.match.percentage}% compatibility): ${top.match.reasons[0]}`
        : `Your closest match right now is ${top.name} (${top.match.percentage}%): ${top.match.reasons[0]}`,
      recommendations: matches,
    };
  }

  // 3. Asking for a learning roadmap / plan
  if (q.includes('plan') || q.includes('roadmap') || q.includes('session') || q.includes('schedule')) {
    const s1 = me?.offered?.[0]?.name || 'Graphic Design';
    const s2 = me?.wanted?.[0]?.name || 'Python Programming';
    const plan = generateRoadmap(s1, s2, 4);
    return {
      reply: `Here is a sample 4-session AI swap plan for ${s1} ↔ ${s2}:\n` +
        plan.map((p) => `• Session ${p.session}: ${p.teachGoal} | ${p.learnGoal}`).join('\n') +
        `\n\nWhenever you send a swap request, SkillSwap generates this roadmap automatically inside your Exchange Workspace!`,
      recommendations: [],
    };
  }

  // 4. Asking about demand / popular skills
  if (q.includes('demand') || q.includes('popular') || q.includes('trending') || q.includes('skill')) {
    const counts = {};
    others.forEach((u) => (u.wanted || []).forEach((w) => { counts[w.name] = (counts[w.name] || 0) + 1; }));
    const top = Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 4).map(([k, v]) => `${k} (${v} seeking)`).join(', ');
    return {
      reply: top
        ? `Most requested skills on SkillSwap right now: ${top}. Every swap is 100% free—zero money involved!`
        : 'Students are actively swapping Programming, Graphic Design, Video Editing, and Digital Marketing!',
      recommendations: scored.filter((u) => u.match.mutual).slice(0, 2),
    };
  }

  // Default helpful summary
  const mutualTop = scored.filter((u) => u.match.mutual).sort((a, b) => b.match.score - a.match.score).slice(0, 2);
  return {
    reply:
      `Hi! I'm your SkillSwap AI Matchmaker. You can ask me:\n` +
      `• "Find my best mutual match"\n` +
      `• "Who can teach me Python?"\n` +
      `• "Suggest a 4-session swap plan"\n` +
      `• "What skills are trending on campus?"`,
    recommendations: mutualTop,
  };
}

module.exports = {
  generateRoadmap,
  draftIntroMessage,
  adviseProfile,
  answerConcierge,
};
