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
    theatre: {
      type: String,
      default: "PVR Cinemas",
    },
    showtime: {
      type: String,
      default: "07:00 PM",
    },
    seats: {
      type: [String],
      default: ["A1"],
    },
    bookedAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Booking", bookingSchema);
