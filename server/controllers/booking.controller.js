const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const User = require("../models/User");
const { inMemoryUsers } = require("./user.controller");

// In-memory fallback bookings array
const inMemoryBookings = [];

/**
 * Helper to normalize genres into an array of strings
 */
const normalizeGenresArray = (genres) => {
  if (!genres) return [];
  if (Array.isArray(genres)) {
    return genres
      .map((g) => {
        if (typeof g === "string") return g.trim();
        if (g && typeof g === "object" && g.name) return g.name.trim();
        return "";
      })
      .filter(Boolean);
  }
  if (typeof genres === "string") {
    return genres
      .split(",")
      .map((g) => g.trim())
      .filter(Boolean);
  }
  return [];
};

/**
 * POST /api/bookings
 * Save a completed booking after successful payment.
 */
const createBooking = async (req, res) => {
  try {
    const {
      userId,
      movieId,
      movieTitle,
      title,
      genres,
      theatre,
      showtime,
      seats,
    } = req.body;

    const resolvedTitle = movieTitle || title;

    if (!userId || !movieId || !resolvedTitle) {
      return res.status(400).json({
        success: false,
        message: "userId, movieId, and movieTitle (or title) are required.",
      });
    }

    const cleanGenres = normalizeGenresArray(genres);
    const cleanSeats = Array.isArray(seats) && seats.length > 0 ? seats : ["A1"];
    const resolvedTheatre = theatre || "PVR Cinemas";
    const resolvedShowtime = showtime || "07:00 PM";

    if (mongoose.connection.readyState === 1) {
      const booking = await Booking.create({
        userId: String(userId),
        movieId: String(movieId),
        movieTitle: resolvedTitle,
        genres: cleanGenres,
        theatre: resolvedTheatre,
        showtime: resolvedShowtime,
        seats: cleanSeats,
        bookedAt: new Date(),
      });

      // Update user preferredGenres based on booking history
      try {
        const isObjectId = mongoose.isValidObjectId(userId);
        const user = await User.findOne({
          $or: [
            { googleId: String(userId) },
            ...(isObjectId ? [{ _id: userId }] : []),
          ],
        });

        if (user && cleanGenres.length > 0) {
          const updatedGenres = Array.from(
            new Set([...user.preferredGenres, ...cleanGenres])
          );
          user.preferredGenres = updatedGenres;
          await user.save();
        }
      } catch (userUpdateErr) {
        console.warn("Could not update user preferredGenres:", userUpdateErr.message);
      }

      return res.status(201).json({
        success: true,
        message: "Booking saved successfully",
        booking,
      });
    } else {
      // In-memory fallback
      const booking = {
        _id: `booking_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        userId: String(userId),
        movieId: String(movieId),
        movieTitle: resolvedTitle,
        genres: cleanGenres,
        theatre: resolvedTheatre,
        showtime: resolvedShowtime,
        seats: cleanSeats,
        bookedAt: new Date(),
      };
      inMemoryBookings.unshift(booking);

      // Update in-memory user preferred genres
      const user = inMemoryUsers.get(String(userId));
      if (user && cleanGenres.length > 0) {
        user.preferredGenres = Array.from(
          new Set([...(user.preferredGenres || []), ...cleanGenres])
        );
      }

      return res.status(201).json({
        success: true,
        message: "Booking saved (in-memory mode)",
        booking,
      });
    }
  } catch (error) {
    console.error("Error creating booking:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while saving booking",
      error: error.message,
    });
  }
};

/**
 * GET /api/bookings/:userId
 * Return all past bookings for the specified user
 */
const getBookingsByUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId parameter is required",
      });
    }

    if (mongoose.connection.readyState === 1) {
      // Find bookings matching this userId directly, or matching the user's googleId / _id
      const isObjectId = mongoose.isValidObjectId(userId);
      const user = await User.findOne({
        $or: [
          { googleId: String(userId) },
          ...(isObjectId ? [{ _id: userId }] : []),
        ],
      });

      const userIdentifiers = [String(userId)];
      if (user) {
        userIdentifiers.push(String(user._id));
        userIdentifiers.push(String(user.googleId));
      }

      const bookings = await Booking.find({
        userId: { $in: Array.from(new Set(userIdentifiers)) },
      }).sort({ bookedAt: -1 });

      return res.status(200).json({
        success: true,
        count: bookings.length,
        bookings,
      });
    } else {
      // In-memory lookup
      const bookings = inMemoryBookings.filter(
        (b) => String(b.userId) === String(userId)
      );

      return res.status(200).json({
        success: true,
        count: bookings.length,
        bookings,
      });
    }
  } catch (error) {
    console.error("Error fetching bookings:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching bookings",
      error: error.message,
    });
  }
};

module.exports = {
  createBooking,
  getBookingsByUser,
  inMemoryBookings,
};
