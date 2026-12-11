const mongoose = require('mongoose');

const positiveInteger = {
  validator: Number.isInteger,
  message: '{PATH} must be a positive integer.',
};

const eventSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    code: { type: String, required: true, unique: true, trim: true, uppercase: true },
    date: { type: Date, required: true },
    venue: { type: String, required: true, trim: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, trim: true },
    ticketPrice: { type: Number, required: true, min: 0.01 },
    totalSeats: { type: Number, required: true, min: 1, validate: positiveInteger },
    availableSeats: {
      type: Number,
      required: true,
      min: 0,
      validate: {
        validator(value) {
          return Number.isInteger(value) && value >= 0 && value <= this.totalSeats;
        },
        message: 'Available seats must be a positive integer no greater than total seats.',
      },
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Event', eventSchema);
