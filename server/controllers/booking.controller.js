const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const User = require("../models/User");
const FoodOrder = require("../models/FoodOrder");
const { inMemoryUsers } = require("./user.controller");
const { inMemoryFoodOrders } = require("./food.controller");
const { releaseSeatsFromShow } = require("./show.controller");
const localStore = require("../data/localStore");
const {
  formatLocalDate,
  isShowInFuture,
  isShowCompleted,
} = require("../utils/showTimeUtils");
const {
  sendBookingConfirmationEmail,
  sendBookingCancellationEmail,
} = require("../utils/emailService");

/**
 * Resolve recipient email & display name for Nodemailer notifications
 */
const resolveRecipientForUser = async (userId, fallbackEmail = "", fallbackName = "") => {
  let email = fallbackEmail || "";
  let name = fallbackName || "";

  if (mongoose.connection.readyState === 1) {
    try {
      const isObjectId = mongoose.isValidObjectId(userId);
      const user = await User.findOne({
        $or: [
          { googleId: String(userId) },
          ...(isObjectId ? [{ _id: userId }] : []),
          ...(email ? [{ email }] : []),
        ],
      });
      if (user) {
        email = email || user.email || "";
        name = name || user.name || "";
      }
    } catch (e) {}
  } else {
    const user = localStore.getUserRecord(String(userId));
    if (user) {
      email = email || user.email || "";
      name = name || user.name || "";
    }
  }

  if (!email && typeof userId === "string" && userId.includes("@")) {
    email = userId;
  }

  return { email, name: name || "Movie Buff" };
};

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
      originalAmount,
      promoCode,
      discountAmount,
      userEmail,
      userName,
      foodOrder,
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
    const resolvedDate = date || formatLocalDate();
    const resolvedPoster = posterPath || "";
    const resolvedTotal = Number(totalAmount) || 0;
    const resolvedDiscount = Math.max(0, Number(discountAmount) || 0);
    const resolvedOriginal = Number(originalAmount) || resolvedTotal + resolvedDiscount;
    const resolvedPromo = promoCode ? String(promoCode).trim().toUpperCase() : "";
    const resolvedShowId = showId || "";
    const recipient = await resolveRecipientForUser(userId, userEmail, userName);

    const todayStr = formatLocalDate();
    if (resolvedDate < todayStr || (resolvedShowId && !isShowInFuture(resolvedDate, resolvedTime))) {
      return res.status(400).json({
        success: false,
        message: "Booking closed: Tickets can only be booked for future dates and upcoming showtimes.",
      });
    }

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
        originalAmount: resolvedOriginal,
        promoCode: resolvedPromo,
        discountAmount: resolvedDiscount,
        userEmail: recipient.email,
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

      const emailStatus = await sendBookingConfirmationEmail({
        to: recipient.email,
        userName: recipient.name,
        booking,
        foodOrder,
      });

      return res.status(201).json({
        success: true,
        message: "Booking saved successfully",
        booking,
        emailStatus,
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
        originalAmount: resolvedOriginal,
        promoCode: resolvedPromo,
        discountAmount: resolvedDiscount,
        userEmail: recipient.email,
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

      const emailStatus = await sendBookingConfirmationEmail({
        to: recipient.email,
        userName: recipient.name,
        booking,
        foodOrder,
      });

      return res.status(201).json({
        success: true,
        message: "Booking saved successfully (persisted to disk)",
        booking,
        emailStatus,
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

      const queryOr = [
        { userId: { $in: Array.from(new Set(userIdentifiers)) } },
      ];
      const objectDeviceIds = deviceIdList.filter((id) =>
        mongoose.isValidObjectId(id)
      );
      if (objectDeviceIds.length > 0) {
        queryOr.push({ _id: { $in: objectDeviceIds } });
      }

      const bookings = await Booking.find({ $or: queryOr })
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

      const enrichedBookings = bookings.map((b) => {
        const expired =
          b.status !== "CANCELLED" &&
          isShowCompleted(b.date, b.time || b.showtime);
        return {
          ...b,
          isExpired: expired,
          effectiveStatus:
            b.status === "CANCELLED"
              ? "CANCELLED"
              : expired
              ? "EXPIRED"
              : "CONFIRMED",
          foodOrder: foodOrdersByBookingId.get(String(b._id)) || null,
        };
      });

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

      const deviceIdSet = new Set(deviceIdList);

      const bookings = localStore.bookings
        .filter(
          (b) =>
            idSet.has(String(b.userId)) || deviceIdSet.has(String(b._id))
        )
        .map((b) => {
          const fo = (localStore.foodOrders || []).find(
            (f) => String(f.bookingId) === String(b._id)
          ) || null;
          const expired =
            b.status !== "CANCELLED" &&
            isShowCompleted(b.date, b.time || b.showtime);
          return {
            ...b,
            isExpired: expired,
            effectiveStatus:
              b.status === "CANCELLED"
                ? "CANCELLED"
                : expired
                ? "EXPIRED"
                : "CONFIRMED",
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

      if (isShowCompleted(booking.date, booking.time || booking.showtime)) {
        return res.status(400).json({
          success: false,
          message: "Booking expired: This showtime has already concluded and cannot be cancelled.",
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

      const recipient = await resolveRecipientForUser(
        booking.userId,
        booking.userEmail
      );
      const emailStatus = await sendBookingCancellationEmail({
        to: recipient.email,
        userName: recipient.name,
        booking,
      });

      return res.status(200).json({
        success: true,
        message: `Booking #BMS-${String(booking._id).slice(-8).toUpperCase()} cancelled successfully. Refund of ₹${booking.totalAmount} initiated.`,
        booking,
        emailStatus,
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

      if (isShowCompleted(booking.date, booking.time || booking.showtime)) {
        return res.status(400).json({
          success: false,
          message: "Booking expired: This showtime has already concluded and cannot be cancelled.",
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

      const updatedBooking = localStore.findBookingById(bookingId);
      const recipient = await resolveRecipientForUser(
        updatedBooking?.userId || booking.userId,
        updatedBooking?.userEmail || booking.userEmail
      );
      const emailStatus = await sendBookingCancellationEmail({
        to: recipient.email,
        userName: recipient.name,
        booking: updatedBooking || booking,
      });

      return res.status(200).json({
        success: true,
        message: `Booking cancelled successfully. Refund of ₹${booking.totalAmount || 0} initiated.`,
        booking: updatedBooking,
        emailStatus,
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

      const candidateBookings = await Booking.find({
        userId: { $in: Array.from(new Set(userIdentifiers)) },
        movieId: String(movieId),
        status: { $ne: "CANCELLED" },
      })
        .sort({ bookedAt: -1 })
        .lean();

      const activeBooking =
        candidateBookings.find((b) =>
          isShowInFuture(b.date, b.time || b.showtime)
        ) || null;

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
          b.status !== "CANCELLED" &&
          isShowInFuture(b.date, b.time || b.showtime)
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
