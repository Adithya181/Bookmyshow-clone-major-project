const mongoose = require("mongoose");
const Review = require("../models/Review");
const Booking = require("../models/Booking");
const User = require("../models/User");
const localStore = require("../data/localStore");
const { isShowCompleted } = require("../utils/showTimeUtils");

/**
 * Helper to find if a user has at least one Expired (completed showtime, non-cancelled)
 * booking for a given movieId.
 */
const findEligibleExpiredBooking = async ({
  userId,
  movieId,
  aliases = [],
  deviceIds = [],
}) => {
  const aliasSet = new Set(
    [userId, ...aliases].map((v) => String(v || "").trim()).filter(Boolean)
  );
  const deviceIdSet = new Set(
    deviceIds.map((v) => String(v || "").trim()).filter(Boolean)
  );

  if (aliasSet.size === 0 && deviceIdSet.size === 0) {
    return null;
  }

  let candidateBookings = [];

  if (mongoose.connection.readyState === 1) {
    const queryOr = [];
    if (aliasSet.size > 0) {
      queryOr.push({ userId: { $in: Array.from(aliasSet) } });
    }
    if (deviceIdSet.size > 0) {
      const objectIds = Array.from(deviceIdSet).filter((id) =>
        mongoose.isValidObjectId(id)
      );
      if (objectIds.length > 0) {
        queryOr.push({ _id: { $in: objectIds } });
      }
    }

    if (queryOr.length > 0) {
      candidateBookings = await Booking.find({
        movieId: String(movieId),
        status: { $ne: "CANCELLED" },
        $or: queryOr,
      }).sort({ bookedAt: -1 });
    }
  } else {
    candidateBookings = localStore.bookings.filter((b) => {
      if (String(b.movieId) !== String(movieId)) return false;
      if (b.status === "CANCELLED") return false;
      return (
        aliasSet.has(String(b.userId)) || deviceIdSet.has(String(b._id))
      );
    });
  }

  return (
    candidateBookings.find((b) =>
      isShowCompleted(b.date, b.time || b.showtime)
    ) || null
  );
};

/**
 * GET /api/reviews/:movieId
 * Return verified reviews for a movie + user's eligibility to review
 */
const getReviewsByMovie = async (req, res) => {
  try {
    const { movieId } = req.params;
    const { userId = "", aliases = "", deviceIds = "" } = req.query;

    const aliasList = String(aliases)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);
    const deviceIdList = String(deviceIds)
      .split(",")
      .map((s) => s.trim())
      .filter(Boolean);

    let reviewsList = [];
    if (mongoose.connection.readyState === 1) {
      reviewsList = await Review.find({ movieId: String(movieId) }).sort({
        createdAt: -1,
      });
    } else {
      reviewsList = localStore.getReviewsByMovie(movieId);
    }

    const totalReviews = reviewsList.length;
    const averageRating =
      totalReviews > 0
        ? Number(
            (
              reviewsList.reduce((sum, r) => sum + Number(r.rating || 0), 0) /
              totalReviews
            ).toFixed(1)
          )
        : 0;

    const identitySet = new Set(
      [userId, ...aliasList].map((v) => String(v || "").trim()).filter(Boolean)
    );
    const userReview =
      identitySet.size > 0
        ? reviewsList.find((r) => identitySet.has(String(r.userId))) || null
        : null;

    const eligibleBooking = await findEligibleExpiredBooking({
      userId,
      movieId,
      aliases: aliasList,
      deviceIds: deviceIdList,
    });

    return res.status(200).json({
      success: true,
      movieId: String(movieId),
      totalReviews,
      averageRating,
      reviews: reviewsList,
      canReview: Boolean(eligibleBooking) && !userReview,
      hasExpiredBooking: Boolean(eligibleBooking),
      eligibleBookingId: eligibleBooking ? String(eligibleBooking._id) : null,
      hasAlreadyReviewed: Boolean(userReview),
      userReview,
    });
  } catch (error) {
    console.error("Error fetching reviews:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch movie reviews",
      error: error.message,
    });
  }
};

/**
 * POST /api/reviews
 * Create a verified review only if the user has an Expired (watched) booking for the movie
 */
const createReview = async (req, res) => {
  try {
    const {
      userId,
      userName = "",
      movieId,
      movieTitle = "",
      rating,
      comment,
      aliases = [],
      deviceIds = [],
    } = req.body || {};

    if (!userId || !movieId) {
      return res.status(400).json({
        success: false,
        message: "userId and movieId are required.",
      });
    }

    const numericRating = Number(rating);
    if (!Number.isFinite(numericRating) || numericRating < 1 || numericRating > 5) {
      return res.status(400).json({
        success: false,
        message: "Rating must be a number between 1 and 5.",
      });
    }

    const trimmedComment = typeof comment === "string" ? comment.trim() : "";
    if (trimmedComment.length < 3) {
      return res.status(400).json({
        success: false,
        message: "Please write a review comment (at least 3 characters).",
      });
    }

    const aliasList = Array.isArray(aliases)
      ? aliases
      : String(aliases || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
    const deviceIdList = Array.isArray(deviceIds)
      ? deviceIds
      : String(deviceIds || "")
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);

    // Verify user has an Expired (completed) booking for this movie
    const eligibleBooking = await findEligibleExpiredBooking({
      userId,
      movieId,
      aliases: aliasList,
      deviceIds: deviceIdList,
    });

    if (!eligibleBooking) {
      return res.status(403).json({
        success: false,
        message:
          "Only users with a completed (expired) booking for this movie can submit a verified review.",
      });
    }

    // Resolve display name
    let resolvedName = userName;
    if (!resolvedName) {
      if (mongoose.connection.readyState === 1) {
        const u = await User.findOne({ googleId: String(userId) }).catch(() => null);
        resolvedName = u?.name || "";
      } else {
        const u = localStore.getUserRecord(String(userId));
        resolvedName = u?.name || "";
      }
    }
    if (!resolvedName) {
      resolvedName = String(userId).startsWith("guest_")
        ? "Verified Guest"
        : "Verified Viewer";
    }

    const identitySet = Array.from(
      new Set([userId, ...aliasList].map((v) => String(v || "").trim()).filter(Boolean))
    );

    if (mongoose.connection.readyState === 1) {
      const existing = await Review.findOne({
        movieId: String(movieId),
        userId: { $in: identitySet },
      });
      if (existing) {
        return res.status(409).json({
          success: false,
          message: "You have already submitted a verified review for this movie.",
        });
      }

      const review = await Review.create({
        userId: String(userId),
        userName: resolvedName,
        movieId: String(movieId),
        movieTitle: movieTitle || eligibleBooking.movieTitle || "",
        bookingId: String(eligibleBooking._id),
        rating: numericRating,
        comment: trimmedComment,
        verifiedWatch: true,
      });

      return res.status(201).json({
        success: true,
        message: "Verified review submitted successfully!",
        review,
      });
    } else {
      const existing = localStore
        .getReviewsByMovie(movieId)
        .find((r) => identitySet.includes(String(r.userId)));

      if (existing) {
        return res.status(409).json({
          success: false,
          message: "You have already submitted a verified review for this movie.",
        });
      }

      const review = localStore.addReview({
        _id: `review_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        userId: String(userId),
        userName: resolvedName,
        movieId: String(movieId),
        movieTitle: movieTitle || eligibleBooking.movieTitle || "",
        bookingId: String(eligibleBooking._id),
        rating: numericRating,
        comment: trimmedComment,
        verifiedWatch: true,
        createdAt: new Date().toISOString(),
      });

      return res.status(201).json({
        success: true,
        message: "Verified review submitted successfully!",
        review,
      });
    }
  } catch (error) {
    console.error("Error creating review:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to submit review",
      error: error.message,
    });
  }
};

module.exports = {
  getReviewsByMovie,
  createReview,
};
