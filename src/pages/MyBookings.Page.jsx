import React, { useEffect, useState, useMemo, useCallback } from "react";
import { Link } from "react-router-dom";
import DefaultlayoutHoc from "../layout/Default.layout";
import {
  getUserBookings,
  cancelBooking,
  getCurrentUserId,
  isBookingExpired,
} from "../services/api";
import {
  FaTicketAlt,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaClock,
  FaUtensils,
  FaCheckCircle,
  FaTimesCircle,
  FaFilm,
  FaArrowLeft,
  FaExclamationTriangle,
  FaUndoAlt,
  FaQrcode,
  FaHistory,
} from "react-icons/fa";

const MyBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filterStatus, setFilterStatus] = useState("all"); // "all" | "active" | "cancelled"
  const [cancellingBooking, setCancellingBooking] = useState(null);
  const [isCancelling, setIsCancelling] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const userId = getCurrentUserId();

  // Load user bookings
  const loadBookings = useCallback(() => {
    setLoading(true);
    getUserBookings(userId)
      .then((res) => {
        if (res && res.bookings) {
          setBookings(res.bookings);
        } else {
          setBookings([]);
        }
      })
      .catch((err) => {
        console.error("Failed to load user bookings:", err);
        setError("Could not load your bookings. Please try again.");
      })
      .finally(() => {
        setLoading(false);
      });
  }, [userId]);

  useEffect(() => {
    loadBookings();

    // Listen for global booking created/cancelled events
    const handleUpdate = () => loadBookings();
    window.addEventListener("bmsBookingCreated", handleUpdate);
    window.addEventListener("bmsBookingCancelled", handleUpdate);
    return () => {
      window.removeEventListener("bmsBookingCreated", handleUpdate);
      window.removeEventListener("bmsBookingCancelled", handleUpdate);
    };
  }, [loadBookings]);

  // Execute unbooking / cancellation
  const handleConfirmCancel = async () => {
    if (!cancellingBooking) return;

    try {
      setIsCancelling(true);
      const res = await cancelBooking(cancellingBooking._id);

      // Update local state
      setBookings((prev) =>
        prev.map((b) =>
          b._id === cancellingBooking._id
            ? { ...b, status: "CANCELLED", cancelledAt: new Date() }
            : b
        )
      );

      setFeedback({
        type: "success",
        message:
          res?.message ||
          `Booking cancelled! Seats ${cancellingBooking.seats?.join(
            ", "
          )} released and ₹${cancellingBooking.totalAmount} refund initiated.`,
        emailPreviewUrl: res?.emailStatus?.previewUrl || null,
        emailTo: res?.emailStatus?.to || null,
      });

      setCancellingBooking(null);
    } catch (err) {
      console.error("Cancellation error:", err);
      setFeedback({
        type: "error",
        message: err.message || "Failed to cancel booking. Please try again.",
      });
    } finally {
      setIsCancelling(false);
    }
  };

  // Filtered bookings based on active status filter
  const filteredBookings = useMemo(() => {
    if (filterStatus === "active") {
      return bookings.filter(
        (b) => b.status !== "CANCELLED" && !isBookingExpired(b)
      );
    }
    if (filterStatus === "expired") {
      return bookings.filter(
        (b) => b.status !== "CANCELLED" && isBookingExpired(b)
      );
    }
    if (filterStatus === "cancelled") {
      return bookings.filter((b) => b.status === "CANCELLED");
    }
    return bookings;
  }, [bookings, filterStatus]);

  const activeCount = useMemo(
    () =>
      bookings.filter((b) => b.status !== "CANCELLED" && !isBookingExpired(b))
        .length,
    [bookings]
  );
  const expiredCount = useMemo(
    () =>
      bookings.filter((b) => b.status !== "CANCELLED" && isBookingExpired(b))
        .length,
    [bookings]
  );
  const cancelledCount = useMemo(
    () => bookings.filter((b) => b.status === "CANCELLED").length,
    [bookings]
  );

  return (
    <div className="min-h-screen bg-gray-100 py-8 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto">
        {/* Navigation Breadcrumb / Back button */}
        <div className="mb-6 flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-2 text-sm font-semibold text-gray-600 hover:text-red-600 transition-colors"
          >
            <FaArrowLeft className="w-3.5 h-3.5" /> Back to Movies
          </Link>
          <span className="text-xs text-gray-500 font-medium">
            User ID: {userId.startsWith("guest") ? "Guest User" : userId.slice(0, 12)}
          </span>
        </div>

        {/* Feedback Alert Toast */}
        {feedback && (
          <div
            className={`p-4 mb-6 rounded-xl flex items-center justify-between shadow-sm ${
              feedback.type === "success"
                ? "bg-green-50 border border-green-200 text-green-800"
                : "bg-red-50 border border-red-200 text-red-800"
            }`}
          >
            <div className="flex flex-wrap items-center gap-2.5 text-xs font-semibold">
              <span>{feedback.type === "success" ? "✓" : "⚠️"}</span>
              <span>{feedback.message}</span>
              {feedback.emailPreviewUrl && (
                <a
                  href={feedback.emailPreviewUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="underline font-bold text-blue-700 hover:text-blue-900"
                >
                  View Cancellation Email ({feedback.emailTo}) ↗
                </a>
              )}
            </div>
            <button
              onClick={() => setFeedback(null)}
              className="text-xs font-bold opacity-70 hover:opacity-100"
            >
              ✕
            </button>
          </div>
        )}

        {/* Page Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center font-bold shadow-2xs">
                  <FaTicketAlt className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    My Bookings &amp; Tickets
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    Manage your movie tickets, reserved seats, snacks &amp; cancellation options
                  </p>
                  <div className="mt-2">
                    {localStorage.getItem("user") ? (
                      <span className="inline-flex items-center gap-1.5 bg-green-50 text-green-700 border border-green-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-green-500"></span>
                        Account: {JSON.parse(localStorage.getItem("user")).email || JSON.parse(localStorage.getItem("user")).name}
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1.5 bg-blue-50 text-blue-700 border border-blue-200 text-[11px] font-semibold px-2.5 py-0.5 rounded-full">
                        <span className="w-1.5 h-1.5 rounded-full bg-blue-500"></span>
                        Device Bookings preserved • Sign in to sync across devices
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>

            {/* Filter Tabs */}
            {!loading && bookings.length > 0 && (
              <div className="flex items-center gap-1.5 bg-gray-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setFilterStatus("all")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterStatus === "all"
                      ? "bg-white text-gray-900 shadow-xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  All ({bookings.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus("active")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterStatus === "active"
                      ? "bg-green-600 text-white shadow-xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Upcoming ({activeCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus("expired")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterStatus === "expired"
                      ? "bg-amber-600 text-white shadow-xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Expired ({expiredCount})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterStatus("cancelled")}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all ${
                    filterStatus === "cancelled"
                      ? "bg-gray-800 text-white shadow-xs"
                      : "text-gray-600 hover:text-gray-900"
                  }`}
                >
                  Cancelled ({cancelledCount})
                </button>
              </div>
            )}
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div className="space-y-4">
            {[1, 2].map((i) => (
              <div
                key={i}
                className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm animate-pulse"
              >
                <div className="flex gap-4">
                  <div className="w-24 h-36 bg-gray-200 rounded-lg"></div>
                  <div className="flex-1 space-y-3">
                    <div className="h-6 bg-gray-200 rounded w-1/2"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/3"></div>
                    <div className="h-4 bg-gray-200 rounded w-2/3"></div>
                    <div className="h-4 bg-gray-200 rounded w-1/4"></div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}

        {/* Error State */}
        {!loading && error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center text-red-700">
            <p className="font-semibold">{error}</p>
            <button
              onClick={loadBookings}
              className="mt-3 px-4 py-2 bg-red-600 text-white rounded-lg text-xs font-bold hover:bg-red-700"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty State */}
        {!loading && !error && bookings.length === 0 && (
          <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-12 text-center">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto text-red-500 mb-4 shadow-inner">
              <FaFilm className="w-10 h-10" />
            </div>
            <h2 className="text-xl font-bold text-gray-800">
              No Bookings Found
            </h2>
            <p className="text-sm text-gray-500 max-w-md mx-auto mt-2 mb-6 leading-relaxed">
              Looks like you haven't booked any movies yet! Browse our collection of blockbusters and reserve your seats with ease.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl text-sm transition-colors shadow-md"
            >
              Browse Movies Now
            </Link>
          </div>
        )}

        {/* Filter Empty State */}
        {!loading && !error && bookings.length > 0 && filteredBookings.length === 0 && (
          <div className="bg-white rounded-2xl border border-gray-200 p-8 text-center text-gray-500">
            <p className="text-sm">No {filterStatus} bookings to display.</p>
            <button
              onClick={() => setFilterStatus("all")}
              className="mt-2 text-xs font-bold text-red-600 hover:underline"
            >
              View All Bookings
            </button>
          </div>
        )}

        {/* Bookings List */}
        {!loading && !error && filteredBookings.length > 0 && (
          <div className="space-y-6">
            {filteredBookings.map((booking) => {
              const isCancelled = booking.status === "CANCELLED";
              const isExpired = !isCancelled && isBookingExpired(booking);
              const isInactive = isCancelled || isExpired;
              const bookingIdFormatted = (
                booking._id || "CONFIRMED"
              ).slice(-8).toUpperCase();

              const bookedDateStr = booking.bookedAt
                ? new Date(booking.bookedAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                    hour: "2-digit",
                    minute: "2-digit",
                  })
                : "Recent";

              const posterUrl = booking.posterPath
                ? booking.posterPath.startsWith("http")
                  ? booking.posterPath
                  : `https://image.tmdb.org/t/p/w300${booking.posterPath}`
                : "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=300&auto=format&fit=crop&q=60";

              const foodItems = booking.foodOrder?.items || [];
              const foodSubtotal =
                booking.foodOrder?.totalAmount ||
                foodItems.reduce(
                  (sum, it) => sum + (it.price || 0) * (it.quantity || 1),
                  0
                );

              return (
                <div
                  key={booking._id}
                  className={`bg-white rounded-2xl shadow-sm border overflow-hidden transition-all ${
                    isCancelled
                      ? "border-gray-300 opacity-75"
                      : isExpired
                      ? "border-amber-200 bg-amber-50/10 opacity-90"
                      : "border-gray-200 hover:shadow-md"
                  }`}
                >
                  {/* Booking Card Header */}
                  <div
                    className={`px-6 py-3 border-b flex flex-wrap items-center justify-between gap-2 ${
                      isCancelled
                        ? "bg-gray-100/80 border-gray-200"
                        : isExpired
                        ? "bg-amber-50/80 border-amber-200"
                        : "bg-gray-50/80 border-gray-200"
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-gray-700">
                        BOOKING ID: #BMS-{bookingIdFormatted}
                      </span>
                      <span className="text-gray-400">•</span>
                      <span className="text-xs text-gray-500">
                        {bookedDateStr}
                      </span>
                    </div>

                    {/* Status Badge */}
                    {isCancelled ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-700 bg-gray-200 border border-gray-300 px-2.5 py-0.5 rounded-full">
                        <FaTimesCircle className="w-3 h-3 text-red-500" />
                        Cancelled &amp; Refunded
                      </span>
                    ) : isExpired ? (
                      <span className="inline-flex items-center gap-1.5 text-xs font-bold text-amber-800 bg-amber-100 border border-amber-300 px-2.5 py-0.5 rounded-full">
                        <FaHistory className="w-3 h-3 text-amber-700" />
                        Booking Expired • Show Completed
                      </span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                          <FaCheckCircle className="w-3 h-3 text-emerald-600" />
                          Confirmed M-Ticket
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Booking Card Body */}
                  <div className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-12 gap-6">
                      {/* Left: Poster */}
                      <div className="md:col-span-3 flex justify-center md:block">
                        <img
                          src={posterUrl}
                          alt={booking.movieTitle}
                          className="w-32 h-48 md:w-full md:h-52 object-cover rounded-xl shadow-md border border-gray-200 bg-gray-100"
                        />
                      </div>

                      {/* Middle: Movie & Show Details */}
                      <div className="md:col-span-5 flex flex-col justify-between">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <h2 className="text-xl font-bold text-gray-900 leading-tight">
                              {booking.movieTitle}
                            </h2>
                          </div>

                          {/* Genres */}
                          {booking.genres && booking.genres.length > 0 && (
                            <div className="flex flex-wrap gap-1.5 mt-2">
                              {booking.genres.map((g, idx) => (
                                <span
                                  key={idx}
                                  className="text-[10px] font-bold text-red-600 bg-red-50 border border-red-200 px-2 py-0.5 rounded"
                                >
                                  {g}
                                </span>
                              ))}
                            </div>
                          )}

                          {/* Show details list */}
                          <div className="mt-4 space-y-2 text-xs text-gray-600">
                            <div className="flex items-start gap-2">
                              <FaMapMarkerAlt className="w-3.5 h-3.5 text-red-500 mt-0.5 flex-shrink-0" />
                              <span className="font-semibold text-gray-800">
                                {booking.theatre || "PVR Cinemas"}
                              </span>
                            </div>
                            <div className="flex items-center gap-2">
                              <FaCalendarAlt className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                              <span className="font-medium text-gray-800">{booking.date || "Scheduled Date"}</span>
                              <span className="text-gray-400">•</span>
                              <FaClock className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                              <span className="font-medium text-gray-800">{booking.time || booking.showtime || "07:30 PM"}</span>
                            </div>
                          </div>
                        </div>

                        {/* Booked Seats Badges */}
                        <div className="mt-4 pt-3 border-t border-gray-100">
                          <span className="text-[11px] font-bold uppercase tracking-wider text-gray-500 block mb-1">
                            Reserved Seats ({booking.seats?.length || 1}):
                          </span>
                          <div className="flex flex-wrap gap-1.5">
                            {(booking.seats || ["A1"]).map((seat, sIdx) => (
                              <span
                                key={sIdx}
                                className={`font-mono font-bold text-xs px-2.5 py-1 rounded shadow-2xs ${
                                  isCancelled
                                    ? "bg-gray-200 text-gray-500 line-through"
                                    : isExpired
                                    ? "bg-amber-100 text-amber-800 border border-amber-300"
                                    : "bg-red-600 text-white"
                                }`}
                              >
                                {seat}
                              </span>
                            ))}
                          </div>
                          {isExpired && (
                            <div className="mt-2.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2 font-medium flex flex-wrap items-center justify-between gap-2">
                              <span>
                                ⏳ Showtime completed on {booking.date} ({booking.time || booking.showtime}). This ticket has expired and is kept for your watch history.
                              </span>
                              <Link
                                to={`/movie/${booking.movieId}#reviews`}
                                className="inline-flex items-center gap-1 bg-amber-600 hover:bg-amber-700 text-white font-bold px-2.5 py-1 rounded-md text-[11px] transition-colors shrink-0"
                              >
                                ⭐ Rate &amp; Review
                              </Link>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Right: Snacks Pre-booked & Payment Total */}
                      <div className="md:col-span-4 bg-gray-50 rounded-xl p-4 border border-gray-200 flex flex-col justify-between">
                        {/* Food items section */}
                        <div>
                          <div className="flex items-center gap-1.5 pb-2 border-b border-gray-200">
                            <FaUtensils className="text-orange-500 text-xs" />
                            <h3 className="text-xs font-bold text-gray-800 uppercase tracking-wider">
                              Pre-Booked Snacks
                            </h3>
                          </div>

                          {foodItems.length > 0 ? (
                            <div className="mt-2.5 space-y-1.5">
                              {foodItems.map((fItem, fIdx) => (
                                <div
                                  key={fIdx}
                                  className={`flex items-center justify-between text-xs ${
                                    isCancelled ? "text-gray-400 line-through" : "text-gray-700"
                                  }`}
                                >
                                  <span className="truncate pr-2">
                                    {fItem.name}{" "}
                                    <span className="font-bold text-gray-900">
                                      × {fItem.quantity}
                                    </span>
                                  </span>
                                  <span className="font-semibold whitespace-nowrap">
                                    ₹ {(fItem.price || 0) * (fItem.quantity || 1)}
                                  </span>
                                </div>
                              ))}
                              <div className="pt-2 mt-1 border-t border-dashed border-gray-300 flex justify-between text-xs font-semibold text-gray-600">
                                <span>Snacks Subtotal:</span>
                                <span>₹ {foodSubtotal}</span>
                              </div>
                            </div>
                          ) : (
                            <div className="py-2.5 text-center">
                              <p className="text-[11px] text-gray-400 italic">
                                No snacks pre-booked for this ticket.
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Grand Total & Unbook Action */}
                        <div className="pt-3 mt-3 border-t border-gray-200 space-y-3">
                          <div className="flex items-center justify-between">
                            <div>
                              <span className="text-[10px] text-gray-500 block uppercase font-semibold">
                                Total Paid
                              </span>
                              <span
                                className={`text-lg font-extrabold ${
                                  isCancelled ? "text-gray-400 line-through" : "text-gray-900"
                                }`}
                              >
                                ₹ {booking.totalAmount || (foodSubtotal + 250)}
                              </span>
                            </div>
                            <span
                              className={`text-[10px] font-bold px-2 py-1 rounded ${
                                isCancelled
                                  ? "bg-gray-200 text-gray-600"
                                  : isExpired
                                  ? "bg-amber-100 text-amber-800"
                                  : "bg-green-100 text-green-800"
                              }`}
                            >
                              {isCancelled
                                ? "100% Refunded"
                                : isExpired
                                ? "Show Completed"
                                : "Paid via Razorpay"}
                            </span>
                          </div>

                          {/* Cancellation Button / Status */}
                          <div>
                            {!isInactive ? (
                              <button
                                type="button"
                                onClick={() => setCancellingBooking(booking)}
                                className="w-full bg-white hover:bg-red-50 text-red-600 hover:text-red-700 border border-red-300 hover:border-red-500 text-xs font-bold py-2 px-3 rounded-lg transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
                              >
                                <FaUndoAlt className="w-3 h-3" /> Unbook / Cancel Tickets
                              </button>
                            ) : isExpired ? (
                              <div className="bg-amber-50 text-amber-800 text-center py-2 px-2 rounded-lg text-xs font-semibold border border-amber-200">
                                Booking Expired • Show Ended
                              </div>
                            ) : (
                              <div className="bg-gray-100 text-gray-600 text-center py-1.5 rounded-lg text-xs font-medium border border-gray-200">
                                Refund Credited to Source
                              </div>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Authentic BMS Barcode & Entry Footer */}
                    <div className="mt-5 pt-3 border-t border-gray-100 flex flex-wrap items-center justify-between gap-3 text-xs text-gray-400">
                      <div className="flex items-center gap-2">
                        <FaQrcode className="text-gray-400 w-4 h-4" />
                        <span className="font-mono text-[10px] tracking-widest text-gray-400">
                          ||| | ||||| || |||| ||| ||||| ||| ||||
                        </span>
                        <span className="font-mono text-[10px] text-gray-500 uppercase">
                          BMS-ENTRY-{bookingIdFormatted}
                        </span>
                      </div>
                      <div className="text-[11px] text-gray-500">
                        {isCancelled ? (
                          <span className="text-red-500 font-semibold">
                            Seats released back to theater inventory
                          </span>
                        ) : isExpired ? (
                          <span className="text-amber-700 font-semibold">
                            Expired M-Ticket • No longer valid for entry
                          </span>
                        ) : (
                          <span>
                            Free cancellation available up to 2 hours before show
                          </span>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* ========================================================= */}
        {/* CANCELLATION CONFIRMATION MODAL                           */}
        {/* ========================================================= */}
        {cancellingBooking && (
          <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl max-w-md w-full p-6 shadow-2xl border border-gray-200 animate-in fade-in zoom-in-95 duration-200">
              <div className="w-12 h-12 bg-red-100 text-red-600 rounded-full flex items-center justify-center mx-auto mb-3">
                <FaExclamationTriangle className="w-6 h-6" />
              </div>

              <h3 className="text-xl font-bold text-gray-900 text-center">
                Unbook / Cancel Tickets?
              </h3>
              <p className="text-xs text-gray-500 text-center mt-1">
                Are you sure you want to cancel this booking?
              </p>

              {/* Booking Summary Box */}
              <div className="bg-gray-50 border rounded-xl p-3.5 my-4 text-xs text-gray-700 space-y-1.5">
                <div className="flex justify-between font-bold text-gray-900">
                  <span>Movie:</span>
                  <span>{cancellingBooking.movieTitle}</span>
                </div>
                <div className="flex justify-between">
                  <span>Theatre:</span>
                  <span className="truncate max-w-[200px]">{cancellingBooking.theatre}</span>
                </div>
                <div className="flex justify-between">
                  <span>Showtime:</span>
                  <span>
                    {cancellingBooking.date} • {cancellingBooking.time || cancellingBooking.showtime}
                  </span>
                </div>
                <div className="flex justify-between font-semibold text-red-600">
                  <span>Seats Released:</span>
                  <span>{(cancellingBooking.seats || []).join(", ")}</span>
                </div>
                <div className="flex justify-between font-bold text-green-700 pt-1.5 border-t border-dashed">
                  <span>100% Refund Amount:</span>
                  <span>₹ {cancellingBooking.totalAmount}</span>
                </div>
              </div>

              <p className="text-[11px] text-gray-500 text-center mb-5 leading-normal">
                Your seats will be released immediately and made available for other users to book. The refund will be credited back to your original payment method.
              </p>

              {/* Action Buttons */}
              <div className="flex items-center gap-3">
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={() => setCancellingBooking(null)}
                  className="flex-1 py-2.5 px-4 text-xs font-bold text-gray-700 border border-gray-300 rounded-xl hover:bg-gray-100 transition-colors cursor-pointer"
                >
                  Keep Booking
                </button>
                <button
                  type="button"
                  disabled={isCancelling}
                  onClick={handleConfirmCancel}
                  className="flex-1 py-2.5 px-4 text-xs font-bold text-white bg-red-600 hover:bg-red-700 rounded-xl transition-colors shadow-sm flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  {isCancelling ? (
                    <span>Cancelling...</span>
                  ) : (
                    <>
                      <FaUndoAlt className="w-3 h-3" /> Yes, Unbook Tickets
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default DefaultlayoutHoc(MyBookingsPage);
