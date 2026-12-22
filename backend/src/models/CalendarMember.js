const mongoose = require('mongoose');

const CalendarMemberSchema = new mongoose.Schema({
  calendar: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Calendar',
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
  },
  role: {
    type: String,
    enum: ['owner', 'editor', 'viewer'],
    default: 'viewer',
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined'],
    default: 'pending',
  },
  color: {
    type: String,
    default: '#141414',
  },
  isHidden: {
    type: Boolean,
    default: false,
  },
});

CalendarMemberSchema.index({ calendar: 1, user: 1 }, { unique: true });

module.exports = mongoose.model('CalendarMember', CalendarMemberSchema);
