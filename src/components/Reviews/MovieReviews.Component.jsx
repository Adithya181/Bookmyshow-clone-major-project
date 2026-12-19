import React, { useEffect, useState, useCallback } from "react";
import { FaStar, FaCheckCircle, FaLock, FaCommentDots } from "react-icons/fa";
import { getMovieReviews, submitMovieReview } from "../../services/api";

const MovieReviews = ({ movieId, movieTitle }) => {
  const [reviews, setReviews] = useState([]);
  const [averageRating, setAverageRating] = useState(0);
  const [totalReviews, setTotalReviews] = useState(0);
  const [canReview, setCanReview] = useState(false);
  const [hasExpiredBooking, setHasExpiredBooking] = useState(false);
  const [hasAlreadyReviewed, setHasAlreadyReviewed] = useState(false);
  const [loading, setLoading] = useState(true);

  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadReviews = useCallback(async () => {
    if (!movieId) return;
    setLoading(true);
    const res = await getMovieReviews(movieId);
    if (res && res.success) {
      setReviews(Array.isArray(res.reviews) ? res.reviews : []);
      setAverageRating(res.averageRating || 0);
      setTotalReviews(res.totalReviews || 0);
      setCanReview(Boolean(res.canReview));
      setHasExpiredBooking(Boolean(res.hasExpiredBooking));
      setHasAlreadyReviewed(Boolean(res.hasAlreadyReviewed));
    }
    setLoading(false);
  }, [movieId]);

  useEffect(() => {
    loadReviews();
    window.addEventListener("focus", loadReviews);
    return () => window.removeEventListener("focus", loadReviews);
  }, [loadReviews]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!comment.trim() || comment.trim().length < 3) {
      setFeedback({
        type: "error",
        message: "Please write at least 3 characters for your review.",
      });
      return;
    }

    try {
      setSubmitting(true);
      setFeedback(null);
      const res = await submitMovieReview({
        movieId,
        movieTitle,
        rating,
        comment: comment.trim(),
      });
      setFeedback({
        type: "success",
        message: res?.message || "Verified review submitted!",
      });
      setComment("");
      await loadReviews();
    } catch (err) {
      setFeedback({
        type: "error",
        message: err.message || "Could not submit review.",
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div id="reviews" className="my-8 scroll-mt-20">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-gray-800 font-bold text-2xl flex items-center gap-2">
            <FaCommentDots className="text-red-600 w-6 h-6" />
            Verified Audience Reviews
          </h2>
          {totalReviews > 0 && (
            <span className="inline-flex items-center gap-1.5 bg-amber-50 border border-amber-200 text-amber-800 text-sm font-bold px-3 py-1 rounded-full">
              <FaStar className="text-amber-500 w-4 h-4" />
              {averageRating} / 5 ({totalReviews})
            </span>
          )}
        </div>
      </div>

      {/* Review Submission Box or Eligibility Banner */}
      {canReview ? (
        <form
          onSubmit={handleSubmit}
          className="bg-white border border-gray-200 rounded-xl p-5 mb-6 shadow-xs"
        >
          <div className="flex items-center justify-between flex-wrap gap-2 mb-3">
            <h3 className="text-sm font-bold text-gray-900 flex items-center gap-2">
              <FaCheckCircle className="text-green-600" />
              Share your Verified Review for {movieTitle || "this movie"}
            </h3>
            <span className="text-[11px] font-semibold text-green-700 bg-green-50 border border-green-200 px-2.5 py-0.5 rounded-full">
              Verified Watched Booking
            </span>
          </div>

          <div className="flex items-center gap-1.5 mb-3">
            <span className="text-xs font-semibold text-gray-600 mr-2">
              Your Rating:
            </span>
            {[1, 2, 3, 4, 5].map((star) => (
              <button
                key={star}
                type="button"
                onClick={() => setRating(star)}
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                className="p-0.5 focus:outline-none transition-transform hover:scale-110"
                aria-label={`Rate ${star} star${star > 1 ? "s" : ""}`}
              >
                <FaStar
                  className={`w-6 h-6 ${
                    star <= (hoverRating || rating)
                      ? "text-amber-400"
                      : "text-gray-300"
                  }`}
                />
              </button>
            ))}
            <span className="ml-2 text-xs font-bold text-gray-700">
              {rating} / 5
            </span>
          </div>

          <textarea
            rows={3}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            placeholder="How was the movie, sound, and theatre experience?"
            className="w-full text-sm p-3 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-red-400"
            maxLength={1000}
          />

          {feedback && (
            <p
              className={`mt-2 text-xs font-semibold ${
                feedback.type === "success" ? "text-green-700" : "text-red-600"
              }`}
            >
              {feedback.message}
            </p>
          )}

          <div className="mt-3 flex justify-end">
            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg transition-colors disabled:opacity-50"
            >
              {submitting ? "Submitting..." : "Submit Verified Review"}
            </button>
          </div>
        </form>
      ) : hasAlreadyReviewed ? (
        <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-6 text-xs text-green-800 flex items-center gap-2">
          <FaCheckCircle className="w-4 h-4 text-green-600 shrink-0" />
          <span>
            Thank you! You have already submitted a verified review for this movie.
          </span>
        </div>
      ) : !hasExpiredBooking ? (
        <div className="bg-gray-50 border border-gray-200 rounded-xl p-4 mb-6 text-xs text-gray-600 flex items-center gap-2">
          <FaLock className="w-4 h-4 text-gray-400 shrink-0" />
          <span>
            Only users with a completed (<b>Expired</b>) booking for this movie can leave a verified rating &amp; review.
          </span>
        </div>
      ) : null}

      {/* Reviews List */}
      {loading ? (
        <p className="text-sm text-gray-500">Loading verified reviews...</p>
      ) : reviews.length === 0 ? (
        <div className="bg-white border border-dashed border-gray-300 rounded-xl p-6 text-center text-sm text-gray-500">
          No verified reviews yet. Be the first to review after your showtime finishes!
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {reviews.map((rev) => (
            <div
              key={rev._id}
              className="bg-white border border-gray-200 rounded-xl p-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-2 mb-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-bold text-sm text-gray-900">
                      {rev.userName || "Verified Viewer"}
                    </span>
                    <span className="inline-flex items-center gap-1 text-[10px] font-bold text-green-700 bg-green-50 border border-green-200 px-2 py-0.5 rounded-full">
                      <FaCheckCircle className="w-2.5 h-2.5" />
                      Verified Watch
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-400 mt-0.5">
                    {rev.createdAt
                      ? new Date(rev.createdAt).toLocaleDateString()
                      : "Recently"}
                  </p>
                </div>

                <div className="flex items-center gap-1 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-lg">
                  <FaStar className="text-amber-500 w-3.5 h-3.5" />
                  <span className="text-xs font-bold text-amber-900">
                    {rev.rating}/5
                  </span>
                </div>
              </div>

              <p className="text-sm text-gray-700 leading-relaxed">
                {rev.comment}
              </p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MovieReviews;
