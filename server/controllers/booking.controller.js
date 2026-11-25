const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const User = require("../models/User");
const FoodOrder = require("../models/FoodOrder");
const { inMemoryUsers } = require("./user.controller");
const { inMemoryFoodOrders } = require("./food.controller");
const { releaseSeatsFromShow } = require("./show.controller");
const localStore = require("../data/localStore");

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
      posterPath,
      showId,
      theatre,
      date,
      time,
      showtime,
      seats,
      totalAmount,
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
    const resolvedTheatre = theatre || "PVR Cinemas: Forum Mall";
    const resolvedTime = time || showtime || "07:30 PM";
    const resolvedDate = date || new Date().toISOString().split("T")[0];
    const resolvedPoster = posterPath || "";
    const resolvedTotal = Number(totalAmount) || 0;
    const resolvedShowId = showId || "";

    if (mongoose.connection.readyState === 1) {
      const booking = await Booking.create({
        userId: String(userId),
        movieId: String(movieId),
        movieTitle: resolvedTitle,
        posterPath: resolvedPoster,
        showId: String(resolvedShowId),
        genres: cleanGenres,
        theatre: resolvedTheatre,
        date: resolvedDate,
        time: resolvedTime,
        showtime: resolvedTime,
        seats: cleanSeats,
        totalAmount: resolvedTotal,
        status: "CONFIRMED",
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
      // In-memory fallback persisted to disk
      const booking = {
        _id: `booking_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        userId: String(userId),
        movieId: String(movieId),
        movieTitle: resolvedTitle,
        posterPath: resolvedPoster,
        showId: String(resolvedShowId),
        genres: cleanGenres,
        theatre: resolvedTheatre,
        date: resolvedDate,
        time: resolvedTime,
        showtime: resolvedTime,
        seats: cleanSeats,
        totalAmount: resolvedTotal,
        status: "CONFIRMED",
        bookedAt: new Date(),
      };
      localStore.addBooking(booking);

      // Update in-memory user preferred genres
      const user = localStore.getUserRecord(String(userId));
      if (user && cleanGenres.length > 0) {
        user.preferredGenres = Array.from(
          new Set([...(user.preferredGenres || []), ...cleanGenres])
        );
        localStore.save();
      }

      return res.status(201).json({
        success: true,
        message: "Booking saved successfully (persisted to disk)",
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
 * Return all past bookings for the specified user, populated with linked food orders
 */
const getBookingsByUser = async (req, res) => {
  try {
    const { userId } = req.params;
    const { deviceIds } = req.query;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId parameter is required",
      });
    }

    const deviceIdList = deviceIds
      ? deviceIds
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean)
      : [];

    if (mongoose.connection.readyState === 1) {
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
      if (userId.startsWith("guest") || userId === "guest" || userId === "guest_user") {
        userIdentifiers.push("guest", "guest_user");
      }

      const orConditions = [
        { userId: { $in: Array.from(new Set(userIdentifiers)) } },
      ];
      if (deviceIdList.length > 0) {
        orConditions.push({ _id: { $in: deviceIdList } });
      }

      const bookings = await Booking.find({ $or: orConditions })
        .sort({ bookedAt: -1 })
        .lean();

      // Populate linked food orders for each booking
      const bookingIds = bookings.map((b) => String(b._id));
      const foodOrders = await FoodOrder.find({
        bookingId: { $in: bookingIds },
      }).lean();

      const foodOrdersByBookingId = new Map();
      foodOrders.forEach((fo) => {
        foodOrdersByBookingId.set(String(fo.bookingId), fo);
      });

      const enrichedBookings = bookings.map((b) => ({
        ...b,
        foodOrder: foodOrdersByBookingId.get(String(b._id)) || null,
      }));

      return res.status(200).json({
        success: true,
        count: enrichedBookings.length,
        bookings: enrichedBookings,
      });
    } else {
      const idSet = new Set([String(userId)]);
      if (userId.startsWith("guest") || userId === "guest" || userId === "guest_user") {
        idSet.add("guest");
        idSet.add("guest_user");
      }

      const user = localStore.getUserRecord(userId);
      if (user) {
        if (user.googleId) idSet.add(String(user.googleId));
        if (user._id) idSet.add(String(user._id));
        if (user.email) idSet.add(String(user.email));
      }

      const deviceSet = new Set(deviceIdList);

      const bookings = localStore.bookings
        .filter((b) => idSet.has(String(b.userId)) || deviceSet.has(String(b._id)))
        .map((b) => {
          const fo = (localStore.foodOrders || []).find(
            (f) => String(f.bookingId) === String(b._id)
          ) || null;
          return {
            ...b,
            foodOrder: fo,
          };
        });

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

/**
 * PATCH /api/bookings/:bookingId/cancel
 * or DELETE /api/bookings/:bookingId
 * Unbook / cancel an existing booking, releasing seats back to the show.
 */
const cancelBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: "bookingId parameter is required",
      });
    }

    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.isValidObjectId(bookingId);
      const booking = isObjectId
        ? await Booking.findById(bookingId)
        : await Booking.findOne({ _id: bookingId });

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found",
        });
      }

      if (booking.status === "CANCELLED") {
        return res.status(400).json({
          success: false,
          message: "This booking is already cancelled",
          booking,
        });
      }

      // 1. Release the booked seats on the Show
      if (booking.showId && Array.isArray(booking.seats) && booking.seats.length > 0) {
        await releaseSeatsFromShow(booking.showId, booking.seats);
      }

      // 2. Mark booking as CANCELLED
      booking.status = "CANCELLED";
      booking.cancelledAt = new Date();
      await booking.save();

      // 3. Mark linked food order as CANCELLED if any
      try {
        await FoodOrder.updateMany(
          { bookingId: String(booking._id) },
          { $set: { status: "CANCELLED" } }
        );
      } catch (foErr) {
        console.warn("Food order cancellation notice:", foErr);
      }

      return res.status(200).json({
        success: true,
        message: `Booking #BMS-${String(booking._id).slice(-8).toUpperCase()} cancelled successfully. Refund of ₹${booking.totalAmount} initiated.`,
        booking,
      });
    } else {
      const booking = localStore.findBookingById(bookingId);

      if (!booking) {
        return res.status(404).json({
          success: false,
          message: "Booking not found",
        });
      }

      if (booking.status === "CANCELLED") {
        return res.status(400).json({
          success: false,
          message: "This booking is already cancelled",
          booking,
        });
      }

      // Release seats in-memory and on disk
      if (booking.showId && Array.isArray(booking.seats)) {
        await releaseSeatsFromShow(booking.showId, booking.seats);
      }

      localStore.updateBooking(bookingId, {
        status: "CANCELLED",
        cancelledAt: new Date(),
      });

      return res.status(200).json({
        success: true,
        message: `Booking cancelled successfully. Refund of ₹${booking.totalAmount || 0} initiated.`,
        booking: localStore.findBookingById(bookingId),
      });
    }
  } catch (error) {
    console.error("Error cancelling booking:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while cancelling booking",
      error: error.message,
    });
  }
};

/**
 * GET /api/bookings/check-active?userId=...&movieId=...
 * Check if the user already has an active (non-cancelled) booking for this movie
 */
const checkActiveBooking = async (req, res) => {
  try {
    const { userId, movieId } = req.query;

    if (!userId || !movieId) {
      return res.status(400).json({
        success: false,
        message: "Both userId and movieId query parameters are required",
      });
    }

    if (mongoose.connection.readyState === 1) {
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
      if (userId.startsWith("guest") || userId === "guest" || userId === "guest_user") {
        userIdentifiers.push("guest", "guest_user");
      }

      const activeBooking = await Booking.findOne({
        userId: { $in: Array.from(new Set(userIdentifiers)) },
        movieId: String(movieId),
        status: { $ne: "CANCELLED" },
      })
        .sort({ bookedAt: -1 })
        .lean();

      return res.status(200).json({
        success: true,
        hasActiveBooking: Boolean(activeBooking),
        booking: activeBooking || null,
      });
    } else {
      const idSet = new Set([String(userId)]);
      if (userId.startsWith("guest") || userId === "guest" || userId === "guest_user") {
        idSet.add("guest");
        idSet.add("guest_user");
      }
      const user = localStore.getUserRecord(userId);
      if (user) {
        if (user.googleId) idSet.add(String(user.googleId));
        if (user._id) idSet.add(String(user._id));
        if (user.email) idSet.add(String(user.email));
      }

      const activeBooking = localStore.bookings.find(
        (b) =>
          idSet.has(String(b.userId)) &&
          String(b.movieId) === String(movieId) &&
          b.status !== "CANCELLED"
      );

      return res.status(200).json({
        success: true,
        hasActiveBooking: Boolean(activeBooking),
        booking: activeBooking || null,
      });
    }
  } catch (error) {
    console.error("Error checking active booking:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while checking active booking",
      error: error.message,
    });
  }
};

module.exports = {
  createBooking,
  getBookingsByUser,
  cancelBooking,
  checkActiveBooking,
};
