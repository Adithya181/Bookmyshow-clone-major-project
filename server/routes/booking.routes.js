const express = require("express");
const router = express.Router();
const {
  createBooking,
  getBookingsByUser,
} = require("../controllers/booking.controller");

// POST /api/bookings — Save a completed booking after payment
router.post("/", createBooking);

// GET /api/bookings/:userId — Return user's past bookings
router.get("/:userId", getBookingsByUser);

module.exports = router;
