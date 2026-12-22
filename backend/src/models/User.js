const mongoose = require('mongoose');

const userSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
    unique: true,
    lowercase: true,
    trim: true,
  },
  passwordHash: { type: String, required: true },
  name: { type: String, trim: true },
  avatarUrl: { type: String, default: '' },
  region: { type: String },
  telegram: { type: String, default: '' },
  discord: { type: String, default: '' },
  linkedin: { type: String, default: '' },
  isEmailConfirmed: { type: Boolean, default: false },
}, {
  timestamps: true,
});

module.exports = mongoose.model('User', userSchema);
