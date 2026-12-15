const router = require('express').Router();
const User = require('../models/User');
const auth = require('../middleware/auth');
const { generateRoadmap, draftIntroMessage, adviseProfile, answerConcierge } = require('../utils/ai');

router.post('/draft-message', auth, async (req, res, next) => {
  try {
    const { recipientId, offeredSkill, requestedSkill } = req.body;
    const target = recipientId ? await User.findById(recipientId).lean() : null;
    const draft = draftIntroMessage({
      me: req.user.toObject(),
      target,
      offeredSkill: offeredSkill || 'my skill',
      requestedSkill: requestedSkill || 'your skill',
    });
    res.json({ draft });
  } catch (e) {
    next(e);
  }
});

router.post('/roadmap-preview', auth, (req, res) => {
  const { offeredSkill, requestedSkill, totalSessions } = req.body;
  const roadmap = generateRoadmap(offeredSkill || 'Skill A', requestedSkill || 'Skill B', totalSessions || 4);
  res.json({ roadmap });
});

router.get('/profile-insights', auth, async (req, res, next) => {
  try {
    const allUsers = await User.find({}, 'offered wanted').lean();
    const insights = adviseProfile(req.user.toObject(), allUsers);
    res.json({ insights });
  } catch (e) {
    next(e);
  }
});

router.post('/concierge', auth.optional, async (req, res, next) => {
  try {
    const { question } = req.body;
    const query = req.user ? { _id: { $ne: req.user._id } } : {};
    const others = await User.find(query).lean();
    const cleanOthers = others.map((u) => {
      const copy = { ...u };
      delete copy.password;
      return copy;
    });
    const result = answerConcierge({
      question: question || '',
      me: req.user ? req.user.toObject() : null,
      others: cleanOthers,
    });
    res.json(result);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
