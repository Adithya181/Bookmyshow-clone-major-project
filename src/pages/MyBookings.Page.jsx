import React, { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import DefaultlayoutHoc from "../layout/Default.layout";
import { getUserBookings, getCurrentUserId } from "../services/api";
import {
  FaTicketAlt,
  FaMapMarkerAlt,
  FaCalendarAlt,
  FaClock,
  FaUtensils,
  FaCheckCircle,
  FaFilm,
  FaArrowLeft,
} from "react-icons/fa";

const MyBookingsPage = () => {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const userId = getCurrentUserId();

  useEffect(() => {
    let isMounted = true;
    setLoading(true);

    getUserBookings(userId)
      .then((res) => {
        if (!isMounted) return;
        if (res && res.bookings) {
          setBookings(res.bookings);
        } else {
          setBookings([]);
        }
      })
      .catch((err) => {
        console.error("Failed to load user bookings:", err);
        if (isMounted) setError("Could not load your bookings. Please try again.");
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [userId]);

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

        {/* Page Header */}
        <div className="bg-white rounded-2xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center font-bold">
                  <FaTicketAlt className="w-5 h-5" />
                </div>
                <div>
                  <h1 className="text-2xl font-bold text-gray-900">
                    My Bookings &amp; Tickets
                  </h1>
                  <p className="text-xs text-gray-500 mt-0.5">
                    View your booked movie tickets, reserved seats, and pre-ordered snacks
                  </p>
                </div>
              </div>
            </div>

            {!loading && (
              <div className="bg-red-50 text-red-700 px-3 py-1.5 rounded-full text-xs font-bold border border-red-200">
                {bookings.length} {bookings.length === 1 ? "Booking" : "Bookings"}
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
              onClick={() => window.location.reload()}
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
            <p className="text-sm text-gray-500 max-w-md mx-auto mt-2 mb-6">
              Looks like you haven't booked any movies yet! Browse our collection of latest blockbusters and reserve your tickets now.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 bg-red-600 hover:bg-red-700 text-white font-bold px-6 py-3 rounded-xl text-sm transition-colors shadow-md"
            >
              Browse Movies Now
            </Link>
          </div>
        )}

        {/* Bookings List */}
        {!loading && !error && bookings.length > 0 && (
          <div className="space-y-6">
            {bookings.map((booking) => {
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
                  className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-md transition-shadow"
                >
                  {/* Booking Card Header */}
                  <div className="bg-gray-50/80 px-6 py-3 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-mono font-bold text-gray-700">
                        BOOKING ID: #BMS-{bookingIdFormatted}
                      </span>
                      <span className="text-gray-400">•</span>
                      <span className="text-xs text-gray-500">
                        {bookedDateStr}
                      </span>
                    </div>
                    <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 rounded-full">
                      <FaCheckCircle className="w-3 h-3 text-emerald-600" />
                      Confirmed
                    </span>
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
                          <h2 className="text-xl font-bold text-gray-900 leading-tight">
                            {booking.movieTitle}
                          </h2>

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
                              <span>{booking.date || "Scheduled Date"}</span>
                              <span className="text-gray-400">•</span>
                              <FaClock className="w-3.5 h-3.5 text-red-500 flex-shrink-0" />
                              <span>{booking.time || booking.showtime || "07:30 PM"}</span>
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
                                className="bg-red-600 text-white font-mono font-bold text-xs px-2.5 py-1 rounded shadow-2xs"
                              >
                                {seat}
                              </span>
                            ))}
                          </div>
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
                                  className="flex items-center justify-between text-xs text-gray-700"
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
                            <div className="py-3 text-center">
                              <p className="text-[11px] text-gray-400 italic">
                                No snacks pre-booked for this ticket.
                              </p>
                            </div>
                          )}
                        </div>

                        {/* Grand Total Bar */}
                        <div className="pt-3 mt-3 border-t border-gray-200 flex items-center justify-between">
                          <div>
                            <span className="text-[10px] text-gray-500 block uppercase font-semibold">
                              Total Paid
                            </span>
                            <span className="text-lg font-extrabold text-gray-900">
                              ₹ {booking.totalAmount || (foodSubtotal + 250)}
                            </span>
                          </div>
                          <span className="text-[10px] bg-green-100 text-green-800 font-bold px-2 py-1 rounded">
                            Paid via Razorpay
                          </span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
};

export default DefaultlayoutHoc(MyBookingsPage);
