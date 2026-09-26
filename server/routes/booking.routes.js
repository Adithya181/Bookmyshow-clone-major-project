const express = require("express");
const router = express.Router();
const {
  createBooking,
  getBookingsByUser,
  cancelBooking,
  checkActiveBooking,
} = require("../controllers/booking.controller");

// Check if user has an active booking for this movie
router.get("/check-active", checkActiveBooking);

// POST /api/bookings — Save a completed booking after payment
router.post("/", createBooking);

// Cancel / unbook a booking
router.patch("/:bookingId/cancel", cancelBooking);
router.delete("/:bookingId", cancelBooking);

// GET /api/bookings/:userId — Return user's past bookings
router.get("/:userId", getBookingsByUser);

module.exports = router;
