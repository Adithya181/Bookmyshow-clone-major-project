const mongoose = require("mongoose");

const showSchema = new mongoose.Schema(
  {
    movieId: {
      type: String,
      required: true,
      index: true,
    },
    movieTitle: {
      type: String,
      required: true,
    },
    theatre: {
      type: String,
      required: true,
    },
    date: {
      type: String, // e.g. "2026-09-27"
      required: true,
      index: true,
    },
    time: {
      type: String, // e.g. "07:30 PM"
      required: true,
    },
    screen: {
      type: String,
      default: "Screen 1",
    },
    price: {
      type: Number,
      default: 250,
    },
    totalSeats: {
      type: Number,
      default: 60,
    },
    bookedSeats: {
      type: [String], // e.g. ["A1", "A2", "C4"]
      default: [],
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("Show", showSchema);
