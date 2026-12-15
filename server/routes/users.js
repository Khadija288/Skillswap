const router = require('express').Router();
const mongoose = require('mongoose');
const User = require('../models/User');
const Exchange = require('../models/Exchange');
const auth = require('../middleware/auth');
const { analyze, norm } = require('../utils/match');
const { getReputationMap } = require('../utils/reputation');
const { CATEGORIES, LEVELS } = require('../utils/constants');

const enrichUser = (me, other, repMap) => {
  const clean = { ...other };
  delete clean.password;
  const rep = repMap[String(other._id)] || { completedSwaps: 0, ratingCount: 0, avgRating: null, reviews: [] };
  return {
    ...clean,
    match: me ? analyze(me, other) : { mutual: false, score: 0, percentage: 0, theyTeachMe: [], iTeachThem: [], reasons: [] },
    reputation: { completedSwaps: rep.completedSwaps, ratingCount: rep.ratingCount, avgRating: rep.avgRating },
  };
};

// Public live platform stats for Home & Marketplace
router.get('/stats', async (req, res, next) => {
  try {
    const [users, completedSwaps, activeSwaps] = await Promise.all([
      User.find({}, 'offered wanted').lean(),
      Exchange.countDocuments({ status: 'completed' }),
      Exchange.countDocuments({ status: 'accepted' }),
    ]);
    const uniqueSkills = new Set();
    const wantedCounts = {};
    for (const u of users) {
      (u.offered || []).forEach((s) => uniqueSkills.add(norm(s.name)));
      (u.wanted || []).forEach((s) => {
        uniqueSkills.add(norm(s.name));
        wantedCounts[s.name] = (wantedCounts[s.name] || 0) + 1;
      });
    }
    const topWanted = Object.entries(wantedCounts)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, count]) => ({ name, count }));
    res.json({
      studentsCount: users.length,
      skillsCount: uniqueSkills.size,
      completedSwaps,
      activeSwaps,
      categoriesCount: CATEGORIES.length - 1,
      topWanted,
    });
  } catch (e) {
    next(e);
  }
});

// Marketplace: browse + search + filter. Guests can browse; signed-in users get mutual match ranking.
router.get('/', auth.optional, async (req, res, next) => {
  try {
    const { q, categories, level, weekends, mutualOnly, sort } = req.query;
    const findQuery = req.user ? { _id: { $ne: req.user._id } } : {};
    const others = await User.find(findQuery).lean();
    const me = req.user ? req.user.toObject() : null;
    const cats = categories ? String(categories).split(',').filter(Boolean) : [];
    const query = norm(q);

    let list = others.filter((u) => u.offered && u.offered.length > 0);
    if (query) {
      list = list.filter(
        (u) =>
          norm(u.name).includes(query) ||
          norm(u.department).includes(query) ||
          norm(u.bio).includes(query) ||
          u.offered.some((s) => norm(s.name).includes(query) || norm(s.category).includes(query)) ||
          (u.wanted || []).some((s) => norm(s.name).includes(query))
      );
    }
    if (cats.length) list = list.filter((u) => u.offered.some((s) => cats.includes(s.category)));
    if (level) list = list.filter((u) => u.offered.some((s) => s.level === level));
    if (weekends === 'true') list = list.filter((u) => u.weekends);

    const repMap = await getReputationMap(list.map((u) => u._id));
    let result = list.map((u) => enrichUser(me, u, repMap));

    if (mutualOnly === 'true' && me) {
      result = result.filter((u) => u.match.mutual);
    }

    result.sort((a, b) => {
      if (sort === 'rating') {
        return (b.reputation.avgRating || 0) - (a.reputation.avgRating || 0) || b.reputation.completedSwaps - a.reputation.completedSwaps;
      }
      if (sort === 'swaps') {
        return b.reputation.completedSwaps - a.reputation.completedSwaps || b.match.score - a.match.score;
      }
      return b.match.score - a.match.score || (b.reputation.avgRating || 0) - (a.reputation.avgRating || 0);
    });

    res.json({ users: result });
  } catch (e) {
    next(e);
  }
});

// Skill matching: recommend students with complementary skills.
router.get('/matches', auth, async (req, res, next) => {
  try {
    const others = await User.find({ _id: { $ne: req.user._id } }).lean();
    const me = req.user.toObject();
    const repMap = await getReputationMap(others.map((u) => u._id));
    const result = others
      .map((u) => enrichUser(me, u, repMap))
      .filter((u) => u.match.score > 0)
      .sort((a, b) => b.match.score - a.match.score);
    res.json({ users: result });
  } catch (e) {
    next(e);
  }
});

// Current user's own reputation & peer reviews
router.get('/me/reputation', auth, async (req, res, next) => {
  try {
    const repMap = await getReputationMap([req.user._id]);
    res.json({ reputation: repMap[String(req.user._id)] || { completedSwaps: 0, ratingCount: 0, avgRating: null, reviews: [] } });
  } catch (e) {
    next(e);
  }
});

router.put('/me', auth, async (req, res, next) => {
  try {
    const allowed = ['name', 'department', 'semester', 'bio', 'weekends', 'preferredMode'];
    allowed.forEach((k) => {
      if (req.body[k] !== undefined) req.user[k] = req.body[k];
    });
    await req.user.save();
    res.json({ user: req.user });
  } catch (e) {
    next(e);
  }
});

router.post('/me/skills', auth, async (req, res, next) => {
  try {
    const { type, name, category, level } = req.body;
    if (!['offered', 'wanted'].includes(type)) return res.status(400).json({ message: 'Invalid skill type' });
    if (!name || !name.trim()) return res.status(400).json({ message: 'Skill name is required' });
    if (req.user[type].some((s) => norm(s.name) === norm(name)))
      return res.status(409).json({ message: 'You already added this skill' });
    req.user[type].push({
      name: name.trim(),
      category: CATEGORIES.includes(category) ? category : 'Other',
      level: LEVELS.includes(level) ? level : 'Beginner',
    });
    await req.user.save();
    res.status(201).json({ user: req.user });
  } catch (e) {
    next(e);
  }
});

router.patch('/me/skills/:type/:skillId', auth, async (req, res, next) => {
  try {
    const { type, skillId } = req.params;
    if (!['offered', 'wanted'].includes(type)) return res.status(400).json({ message: 'Invalid skill type' });
    const skill = req.user[type].id(skillId);
    if (!skill) return res.status(404).json({ message: 'Skill not found' });
    if (req.body.name && req.body.name.trim()) skill.name = req.body.name.trim();
    if (CATEGORIES.includes(req.body.category)) skill.category = req.body.category;
    if (LEVELS.includes(req.body.level)) skill.level = req.body.level;
    await req.user.save();
    res.json({ user: req.user });
  } catch (e) {
    next(e);
  }
});

router.delete('/me/skills/:type/:skillId', auth, async (req, res, next) => {
  try {
    const { type, skillId } = req.params;
    if (!['offered', 'wanted'].includes(type)) return res.status(400).json({ message: 'Invalid skill type' });
    req.user[type] = req.user[type].filter((s) => String(s._id) !== skillId);
    await req.user.save();
    res.json({ user: req.user });
  } catch (e) {
    next(e);
  }
});

router.get('/:id', auth.optional, async (req, res, next) => {
  try {
    if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ message: 'Invalid id' });
    const user = await User.findById(req.params.id).lean();
    if (!user) return res.status(404).json({ message: 'Student not found' });
    const repMap = await getReputationMap([user._id]);
    const me = req.user ? req.user.toObject() : null;
    const enriched = enrichUser(me, user, repMap);
    enriched.reviews = repMap[String(user._id)]?.reviews || [];
    res.json({ user: enriched });
  } catch (e) {
    next(e);
  }
});

module.exports = router;
