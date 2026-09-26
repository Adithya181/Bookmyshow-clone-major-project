const mongoose = require("mongoose");

const bookingSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    movieId: {
      type: String,
      required: true,
    },
    movieTitle: {
      type: String,
      required: true,
    },
    genres: {
      type: [String],
      default: [],
    },
    posterPath: {
      type: String,
      default: "",
    },
    showId: {
      type: String,
      default: "",
    },
    theatre: {
      type: String,
      default: "PVR Cinemas: Forum Mall",
    },
    date: {
      type: String,
      default: "",
    },
    time: {
      type: String,
      default: "",
    },
    showtime: {
      type: String,
      default: "07:30 PM",
    },
    seats: {
      type: [String],
      default: ["A1"],
    },
    totalAmount: {
      type: Number,
      default: 0,
    },
    status: {
      type: String,
      enum: ["CONFIRMED", "CANCELLED"],
      default: "CONFIRMED",
    },
    cancelledAt: {
      type: Date,
      default: null,
    },
    bookedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Booking", bookingSchema);
