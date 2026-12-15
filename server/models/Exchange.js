const mongoose = require('mongoose');

const feedbackSchema = new mongoose.Schema(
  {
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    rating: { type: Number, min: 1, max: 5, required: true },
    comment: { type: String, trim: true, maxlength: 300, default: '' },
  },
  { timestamps: true }
);

const roadmapItemSchema = new mongoose.Schema({
  session: { type: Number, required: true },
  title: { type: String, required: true, trim: true },
  teachGoal: { type: String, trim: true, default: '' },
  learnGoal: { type: String, trim: true, default: '' },
  done: { type: Boolean, default: false },
});

const sessionLogSchema = new mongoose.Schema({
  number: { type: Number, required: true },
  topic: { type: String, trim: true, maxlength: 140, default: 'Collaborative skill session' },
  notes: { type: String, trim: true, maxlength: 300, default: '' },
  loggedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdAt: { type: Date, default: Date.now },
});

const messageSchema = new mongoose.Schema({
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  text: { type: String, required: true, trim: true, maxlength: 500 },
  createdAt: { type: Date, default: Date.now },
});

const exchangeSchema = new mongoose.Schema(
  {
    requester: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    recipient: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    // what the requester will teach / what the requester wants to learn
    offeredSkill: { type: String, required: true, trim: true },
    requestedSkill: { type: String, required: true, trim: true },
    message: { type: String, trim: true, maxlength: 300, default: '' },
    mode: { type: String, enum: ['Online', 'On-Campus', 'Hybrid'], default: 'Hybrid' },
    scheduleNote: { type: String, trim: true, maxlength: 160, default: '' },
    status: {
      type: String,
      enum: ['pending', 'accepted', 'completed', 'declined', 'cancelled'],
      default: 'pending',
    },
    sessionsDone: { type: Number, default: 0 },
    totalSessions: { type: Number, default: 4, min: 1, max: 10 },
    roadmap: [roadmapItemSchema],
    sessions: [sessionLogSchema],
    messages: [messageSchema],
    feedback: [feedbackSchema],
  },
  { timestamps: true }
);

const { wrapModel, newId } = require('../utils/localStore');

const ExchangeModel = mongoose.model('Exchange', exchangeSchema);

module.exports = wrapModel(ExchangeModel, 'exchanges', (p) => ({
  requester: String(p.requester),
  recipient: String(p.recipient),
  offeredSkill: String(p.offeredSkill || '').trim(),
  requestedSkill: String(p.requestedSkill || '').trim(),
  message: String(p.message || '').trim(),
  mode: p.mode || 'Hybrid',
  scheduleNote: String(p.scheduleNote || '').trim(),
  status: p.status || 'pending',
  sessionsDone: Number(p.sessionsDone) || 0,
  totalSessions: Number(p.totalSessions) || 4,
  roadmap: (p.roadmap || []).map((r) => ({ _id: newId(), done: false, ...r })),
  sessions: (p.sessions || []).map((s) => ({ _id: newId(), createdAt: new Date().toISOString(), ...s })),
  messages: (p.messages || []).map((m) => ({ _id: newId(), createdAt: new Date().toISOString(), ...m })),
  feedback: (p.feedback || []).map((f) => ({ _id: newId(), createdAt: new Date().toISOString(), ...f })),
}));
