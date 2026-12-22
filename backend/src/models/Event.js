const mongoose = require('mongoose');

const eventSchema = new mongoose.Schema(
  {
    title: { type: String, required: true },
    description: { type: String },
    calendar: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Calendar',
      required: true,
    },
    creator: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    category: {
      type: String,
      enum: ['arrangement', 'reminder', 'task'],
      required: true,
    },
    start: { type: Date, required: true },
    end: { type: Date },
    isAllDay: { type: Boolean, default: false },
    isDone: { type: Boolean, default: false },
    isReminded: {
      type: Boolean,
      default: false,
    },
    is15Reminded: {
      type: Boolean,
      default: false,
    },
    color: { type: String, default: '#141414' },
  },
  {
    timestamps: true,
  },
);

eventSchema.index({ calendar: 1, start: 1 });

module.exports = mongoose.model('Event', eventSchema);
