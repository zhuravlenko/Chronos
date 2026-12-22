const mongoose = require('mongoose');

const calendarSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String },
  color: { type: String, default: '#141414' },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true,
  },
  isMain: { type: Boolean, default: false },
}, {
  timestamps: true,
});

calendarSchema.index({ owner: 1, name: 1 }, { unique: true });

module.exports = mongoose.model('Calendar', calendarSchema);
