const mongoose = require('mongoose');
const { CATEGORIES, LEVELS } = require('../utils/constants');

const skillSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 60 },
  category: { type: String, enum: CATEGORIES, default: 'Other' },
  level: { type: String, enum: LEVELS, default: 'Beginner' },
});

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    password: { type: String, required: true, minlength: 6, select: false },
    department: { type: String, trim: true, default: '' },
    semester: { type: Number, min: 1, max: 12, default: 1 },
    bio: { type: String, trim: true, maxlength: 400, default: '' },
    weekends: { type: Boolean, default: false },
    preferredMode: { type: String, enum: ['Online', 'On-Campus', 'Both'], default: 'Both' },
    offered: [skillSchema],
    wanted: [skillSchema],
  },
  { timestamps: true }
);

userSchema.set('toJSON', {
  transform: (doc, ret) => {
    delete ret.password;
    delete ret.__v;
    return ret;
  },
});

const { wrapModel, newId } = require('../utils/localStore');

const UserModel = mongoose.model('User', userSchema);

module.exports = wrapModel(UserModel, 'users', (p) => ({
  name: String(p.name || '').trim(),
  email: String(p.email || '').toLowerCase().trim(),
  password: p.password,
  department: String(p.department || '').trim(),
  semester: Number(p.semester) || 1,
  bio: String(p.bio || '').trim(),
  weekends: !!p.weekends,
  preferredMode: p.preferredMode || 'Both',
  offered: (p.offered || []).map((s) => ({ _id: newId(), ...s })),
  wanted: (p.wanted || []).map((s) => ({ _id: newId(), ...s })),
}));
