const router = require('express').Router();
const mongoose = require('mongoose');
const Exchange = require('../models/Exchange');
const User = require('../models/User');
const auth = require('../middleware/auth');
const { generateRoadmap } = require('../utils/ai');

router.use(auth);

const POP = [
  { path: 'requester', select: 'name department semester weekends preferredMode' },
  { path: 'recipient', select: 'name department semester weekends preferredMode' },
  { path: 'messages.sender', select: 'name' },
];

const idOf = (v) => String(v && v._id ? v._id : v);

async function loadExchange(req, res) {
  if (!mongoose.isValidObjectId(req.params.id)) {
    res.status(400).json({ message: 'Invalid id' });
    return null;
  }
  const ex = await Exchange.findById(req.params.id);
  if (!ex) {
    res.status(404).json({ message: 'Exchange not found' });
    return null;
  }
  const me = idOf(req.user._id);
  if (idOf(ex.requester) !== me && idOf(ex.recipient) !== me) {
    res.status(403).json({ message: 'Not your exchange' });
    return null;
  }
  return ex;
}

const respond = async (res, ex) => res.json({ exchange: await ex.populate(POP) });

// All exchanges I am part of (dashboard)
router.get('/', async (req, res, next) => {
  try {
    const list = await Exchange.find({ $or: [{ requester: req.user._id }, { recipient: req.user._id }] })
      .sort({ updatedAt: -1 })
      .populate(POP);
    res.json({ exchanges: list });
  } catch (e) {
    next(e);
  }
});

// Dashboard summary & notification badge counts
router.get('/summary', async (req, res, next) => {
  try {
    const list = await Exchange.find({ $or: [{ requester: req.user._id }, { recipient: req.user._id }] }).lean();
    const me = idOf(req.user._id);
    const pendingIncoming = list.filter((e) => e.status === 'pending' && idOf(e.recipient) === me).length;
    const pendingSent = list.filter((e) => e.status === 'pending' && idOf(e.requester) === me).length;
    const accepted = list.filter((e) => e.status === 'accepted').length;
    const completed = list.filter((e) => e.status === 'completed').length;
    const totalSessionsLogged = list.reduce((sum, e) => sum + (e.sessionsDone || 0), 0);
    res.json({ pendingIncoming, pendingSent, accepted, completed, totalSessionsLogged });
  } catch (e) {
    next(e);
  }
});

// Send a request (auto-generates collaborative AI roadmap)
router.post('/', async (req, res, next) => {
  try {
    const { recipientId, offeredSkill, requestedSkill, message, mode, scheduleNote, totalSessions } = req.body;
    if (!mongoose.isValidObjectId(recipientId)) return res.status(400).json({ message: 'Invalid student' });
    if (idOf(recipientId) === idOf(req.user._id)) return res.status(400).json({ message: 'You cannot swap with yourself' });
    if (!offeredSkill || !requestedSkill)
      return res.status(400).json({ message: 'Choose the skill you teach and the skill you want' });
    if (!(await User.exists({ _id: recipientId }))) return res.status(404).json({ message: 'Student not found' });

    const dup = await Exchange.findOne({
      status: { $in: ['pending', 'accepted'] },
      $or: [
        { requester: req.user._id, recipient: recipientId },
        { requester: recipientId, recipient: req.user._id },
      ],
    });
    if (dup) return res.status(409).json({ message: 'You already have an open exchange with this student' });

    const count = Math.max(1, Math.min(10, Number(totalSessions) || 4));
    const validMode = ['Online', 'On-Campus', 'Hybrid'].includes(mode) ? mode : 'Hybrid';
    const roadmap = generateRoadmap(offeredSkill, requestedSkill, count);

    const ex = await Exchange.create({
      requester: req.user._id,
      recipient: recipientId,
      offeredSkill,
      requestedSkill,
      message,
      mode: validMode,
      scheduleNote: scheduleNote || '',
      totalSessions: count,
      roadmap,
      messages: message ? [{ sender: req.user._id, text: message }] : [],
    });
    res.status(201).json({ exchange: await ex.populate(POP) });
  } catch (e) {
    next(e);
  }
});

const guard = (cond, res, msg) => {
  if (!cond) {
    res.status(400).json({ message: msg });
    return false;
  }
  return true;
};

router.post('/:id/accept', async (req, res, next) => {
  try {
    const ex = await loadExchange(req, res);
    if (!ex) return;
    if (!guard(idOf(ex.recipient) === idOf(req.user._id), res, 'Only the recipient can accept')) return;
    if (!guard(ex.status === 'pending', res, 'Request is not pending')) return;
    ex.status = 'accepted';
    if (!ex.roadmap || ex.roadmap.length === 0) {
      ex.roadmap = generateRoadmap(ex.offeredSkill, ex.requestedSkill, ex.totalSessions);
    }
    await ex.save();
    await respond(res, ex);
  } catch (e) {
    next(e);
  }
});

router.post('/:id/decline', async (req, res, next) => {
  try {
    const ex = await loadExchange(req, res);
    if (!ex) return;
    if (!guard(idOf(ex.recipient) === idOf(req.user._id), res, 'Only the recipient can decline')) return;
    if (!guard(ex.status === 'pending', res, 'Request is not pending')) return;
    ex.status = 'declined';
    await ex.save();
    await respond(res, ex);
  } catch (e) {
    next(e);
  }
});

router.post('/:id/cancel', async (req, res, next) => {
  try {
    const ex = await loadExchange(req, res);
    if (!ex) return;
    if (!guard(idOf(ex.requester) === idOf(req.user._id), res, 'Only the sender can cancel')) return;
    if (!guard(ex.status === 'pending', res, 'Request is not pending')) return;
    ex.status = 'cancelled';
    await ex.save();
    await respond(res, ex);
  } catch (e) {
    next(e);
  }
});

router.post('/:id/session', async (req, res, next) => {
  try {
    const ex = await loadExchange(req, res);
    if (!ex) return;
    if (!guard(ex.status === 'accepted', res, 'Exchange is not in progress')) return;
    const nextNum = Math.min(ex.sessionsDone + 1, ex.totalSessions);
    const topic = (req.body && req.body.topic ? String(req.body.topic).trim() : '') || `Session ${nextNum}`;
    const notes = req.body && req.body.notes ? String(req.body.notes).trim() : '';

    ex.sessionsDone = nextNum;
    ex.sessions.push({ number: nextNum, topic, notes, loggedBy: req.user._id });

    if (ex.roadmap && ex.roadmap[nextNum - 1]) {
      ex.roadmap[nextNum - 1].done = true;
    }

    await ex.save();
    await respond(res, ex);
  } catch (e) {
    next(e);
  }
});

router.post('/:id/roadmap/toggle', async (req, res, next) => {
  try {
    const ex = await loadExchange(req, res);
    if (!ex) return;
    if (!guard(ex.status === 'accepted' || ex.status === 'pending', res, 'Cannot edit completed roadmap')) return;
    const step = ex.roadmap.id(req.body.itemId);
    if (!step) return res.status(404).json({ message: 'Roadmap item not found' });
    step.done = !step.done;
    await ex.save();
    await respond(res, ex);
  } catch (e) {
    next(e);
  }
});

router.post('/:id/roadmap/regenerate', async (req, res, next) => {
  try {
    const ex = await loadExchange(req, res);
    if (!ex) return;
    ex.roadmap = generateRoadmap(ex.offeredSkill, ex.requestedSkill, ex.totalSessions);
    await ex.save();
    await respond(res, ex);
  } catch (e) {
    next(e);
  }
});

router.post('/:id/messages', async (req, res, next) => {
  try {
    const ex = await loadExchange(req, res);
    if (!ex) return;
    const text = req.body && req.body.text ? String(req.body.text).trim() : '';
    if (!guard(text.length > 0, res, 'Message cannot be empty')) return;
    ex.messages.push({ sender: req.user._id, text });
    await ex.save();
    await respond(res, ex);
  } catch (e) {
    next(e);
  }
});

router.post('/:id/complete', async (req, res, next) => {
  try {
    const ex = await loadExchange(req, res);
    if (!ex) return;
    if (!guard(ex.status === 'accepted', res, 'Exchange is not in progress')) return;
    ex.status = 'completed';
    ex.sessionsDone = ex.totalSessions;
    (ex.roadmap || []).forEach((r) => {
      r.done = true;
    });
    await ex.save();
    await respond(res, ex);
  } catch (e) {
    next(e);
  }
});

router.post('/:id/feedback', async (req, res, next) => {
  try {
    const ex = await loadExchange(req, res);
    if (!ex) return;
    if (!guard(ex.status === 'completed', res, 'Feedback is available after completion')) return;
    const rating = Number(req.body.rating);
    if (!guard(rating >= 1 && rating <= 5, res, 'Rating must be between 1 and 5')) return;
    if (!guard(!ex.feedback.some((f) => idOf(f.from) === idOf(req.user._id)), res, 'You already left feedback')) return;
    ex.feedback.push({ from: req.user._id, rating, comment: req.body.comment });
    await ex.save();
    await respond(res, ex);
  } catch (e) {
    next(e);
  }
});

module.exports = router;
