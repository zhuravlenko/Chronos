const mongoose = require('mongoose');

const eventParticipantSchema = new mongoose.Schema({
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: true,
  },
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  status: {
    type: String,
    enum: ['pending', 'accepted', 'declined'],
    default: 'pending',
  },
  targetCalendar: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Calendar',
    default: null,
  },
}, {
  timestamps: true,
});

eventParticipantSchema.index({ event: 1, user: 1 }, { unique: true });
eventParticipantSchema.index({ user: 1, status: 1 });

module.exports = mongoose.model('EventParticipant', eventParticipantSchema);
