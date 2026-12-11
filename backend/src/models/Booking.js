const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    event: { type: mongoose.Schema.Types.ObjectId, ref: 'Event', required: true, index: true },
    tickets: { type: Number, required: true, min: 1, validate: Number.isInteger },
    ticketPrice: { type: Number, required: true, min: 0 },
    totalPrice: { type: Number, required: true, min: 0 },
    bookingDate: { type: Date, default: Date.now, required: true },
    status: { type: String, enum: ['confirmed', 'cancelled'], default: 'confirmed', required: true },
  },
  { timestamps: true },
);

module.exports = mongoose.model('Booking', bookingSchema);
