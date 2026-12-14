import React, { useState, useEffect, useContext, useMemo } from "react";
import { Link } from "react-router-dom";
import {
  getShowsByMovie,
  checkActiveBooking,
  getCurrentUserId,
  formatLocalDate,
  isShowInFuture,
} from "../../services/api";
import { MovieContext } from "../../context/Movie.context";
import { FaHeart, FaMobileAlt, FaUtensils, FaInfoCircle, FaExclamationTriangle } from "react-icons/fa";

const DAY_NAMES = ["SUN", "MON", "TUE", "WED", "THU", "FRI", "SAT"];
const MONTH_NAMES = [
  "JAN",
  "FEB",
  "MAR",
  "APR",
  "MAY",
  "JUN",
  "JUL",
  "AUG",
  "SEP",
  "OCT",
  "NOV",
  "DEC",
];

const TIME_FILTERS = [
  { id: "all", label: "All Shows" },
  { id: "morning", label: "Morning (before 12 PM)" },
  { id: "afternoon", label: "Afternoon (12 - 4 PM)" },
  { id: "evening", label: "Evening (4 - 7 PM)" },
  { id: "night", label: "Night (after 7 PM)" },
];

const CLIENT_THEATRES = [
  {
    theatre: "PVR: Forum Mall, Koramangala",
    screens: [
      { screen: "IMAX Laser 2D", price: 420, times: ["10:15 AM", "01:45 PM", "05:15 PM", "08:45 PM"] },
      { screen: "Audi 2 (4K Dolby Atmos)", price: 280, times: ["11:30 AM", "03:00 PM", "06:30 PM", "10:00 PM"] },
    ],
  },
  {
    theatre: "INOX: Garuda Mall, MG Road",
    screens: [
      { screen: "Audi 1 (Dolby 7.1)", price: 240, times: ["09:45 AM", "01:00 PM", "04:15 PM", "07:30 PM", "10:45 PM"] },
      { screen: "Insignia Luxe (Recliners)", price: 380, times: ["12:15 PM", "03:45 PM", "07:00 PM", "10:15 PM"] },
    ],
  },
  {
    theatre: "Cinepolis: Royal Meenakshi Mall",
    screens: [
      { screen: "Audi 3 (Macro XE 3D)", price: 300, times: ["10:30 AM", "02:00 PM", "05:30 PM", "09:00 PM"] },
      { screen: "Audi 4 (Dolby 7.1)", price: 220, times: ["11:45 AM", "03:15 PM", "06:45 PM", "10:15 PM"] },
    ],
  },
  {
    theatre: "PVR Superplex: Phoenix Marketcity",
    screens: [
      { screen: "4DX 3D Audi 1", price: 450, times: ["10:00 AM", "01:30 PM", "05:00 PM", "08:30 PM"] },
      { screen: "Audi 5 (Dolby Atmos)", price: 270, times: ["11:15 AM", "02:45 PM", "06:15 PM", "09:45 PM"] },
    ],
  },
  {
    theatre: "Miraj Cinemas: Elements Mall, Nagavara",
    screens: [
      { screen: "Audi 1 (Laser Projection)", price: 210, times: ["09:30 AM", "12:45 PM", "04:00 PM", "07:15 PM", "10:30 PM"] },
    ],
  },
  {
    theatre: "Gopalan Cinemas: Arcade Mall, Mysore Road",
    screens: [
      { screen: "Audi 2 (Digital 2D)", price: 190, times: ["10:45 AM", "02:15 PM", "05:45 PM", "09:15 PM"] },
    ],
  },
];

const Showtimes = ({ movieId, movieTitle }) => {
  const { openShowBooking } = useContext(MovieContext);
  const [shows, setShows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDate, setSelectedDate] = useState("");
  const [activeTimeFilter, setActiveTimeFilter] = useState("all");
  const [existingBooking, setExistingBooking] = useState(null);

  // Generate the next 7 days starting from today
  const dateTabs = useMemo(() => {
    const list = [];
    const today = new Date();
    for (let i = 0; i < 7; i++) {
      const d = new Date(today);
      d.setDate(today.getDate() + i);
      const isoDate = formatLocalDate(d);
      list.push({
        iso: isoDate,
        dayName: i === 0 ? "TODAY" : DAY_NAMES[d.getDay()],
        dayNum: String(d.getDate()).padStart(2, "0"),
        monthName: MONTH_NAMES[d.getMonth()],
      });
    }
    return list;
  }, []);

  // Set default selected date to today
  useEffect(() => {
    if (dateTabs.length > 0 && !selectedDate) {
      setSelectedDate(dateTabs[0].iso);
    }
  }, [dateTabs, selectedDate]);

  // Check if user already has an active booking for this movie
  useEffect(() => {
    if (!movieId) return;

    const checkExisting = () => {
      const userId = getCurrentUserId();
      checkActiveBooking(userId, movieId)
        .then((res) => {
          if (res && res.hasActiveBooking && res.booking) {
            setExistingBooking(res.booking);
          } else {
            setExistingBooking(null);
          }
        })
        .catch((err) => {
          console.warn("Could not check active bookings:", err);
        });
    };

    checkExisting();

    // Listen for booking create/cancel events to update disclaimer reactively
    window.addEventListener("bmsBookingCreated", checkExisting);
    window.addEventListener("bmsBookingCancelled", checkExisting);

    return () => {
      window.removeEventListener("bmsBookingCreated", checkExisting);
      window.removeEventListener("bmsBookingCancelled", checkExisting);
    };
  }, [movieId]);

  // Fetch shows for the current movie
  useEffect(() => {
    if (!movieId) return;

    let isMounted = true;
    setLoading(true);

    getShowsByMovie(movieId, movieTitle)
      .then((res) => {
        if (!isMounted) return;
        if (res && res.shows && res.shows.length > 0) {
          setShows(res.shows);
          setSelectedDate((curr) => {
            if (curr && res.shows.some((s) => s.date === curr)) {
              return curr;
            }
            return res.shows[0].date;
          });
        } else {
          setShows([]);
        }
      })
      .catch((err) => {
        console.error("Failed to load showtimes:", err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [movieId, movieTitle]);

  // Filter shows by selected date: strictly future dates/times only!
  const showsForDate = useMemo(() => {
    const todayStr = formatLocalDate(new Date());
    if (selectedDate && selectedDate < todayStr) {
      return [];
    }

    const fromApi = shows.filter(
      (s) => s.date === selectedDate && isShowInFuture(s.date, s.time)
    );
    if (fromApi.length > 0) return fromApi;

    // Fallback for future dates (or remaining future times today) so upcoming dates never appear empty
    const fallbackList = [];
    CLIENT_THEATRES.forEach((tc) => {
      tc.screens.forEach((sc) => {
        sc.times.forEach((timeStr) => {
          if (!isShowInFuture(selectedDate, timeStr)) {
            return;
          }
          const slug = (str) =>
            String(str || "")
              .toLowerCase()
              .replace(/[^a-z0-9]+/g, "_")
              .replace(/^_+|_+$/g, "");
          const showId = `show_${movieId || "movie"}_${slug(tc.theatre)}_${selectedDate}_${slug(timeStr)}_${slug(sc.screen)}`;
          fallbackList.push({
            _id: showId,
            movieId: String(movieId || ""),
            movieTitle: movieTitle || "Movie",
            theatre: tc.theatre,
            date: selectedDate,
            time: timeStr,
            screen: sc.screen,
            price: sc.price,
            totalSeats: 60,
            bookedSeats: [],
          });
        });
      });
    });
    return fallbackList;
  }, [shows, selectedDate, movieId, movieTitle]);

  // Filter shows by time-of-day
  const filteredShows = useMemo(() => {
    if (activeTimeFilter === "all") return showsForDate;

    return showsForDate.filter((show) => {
      if (!show.time) return true;
      const parts = show.time.split(" ");
      if (parts.length !== 2) return true;
      const [hm, meridiem] = parts;
      let [hours] = hm.split(":").map(Number);
      if (meridiem === "PM" && hours !== 12) hours += 12;
      if (meridiem === "AM" && hours === 12) hours = 0;

      if (activeTimeFilter === "morning") return hours < 12;
      if (activeTimeFilter === "afternoon") return hours >= 12 && hours < 16;
      if (activeTimeFilter === "evening") return hours >= 16 && hours < 19;
      if (activeTimeFilter === "night") return hours >= 19;
      return true;
    });
  }, [showsForDate, activeTimeFilter]);

  // Group shows by theatre
  const groupedTheatres = useMemo(() => {
    const groups = {};
    filteredShows.forEach((show) => {
      const t = show.theatre || "PVR Cinemas";
      if (!groups[t]) {
        groups[t] = [];
      }
      groups[t].push(show);
    });
    return groups;
  }, [filteredShows]);

  const theatreNames = Object.keys(groupedTheatres);

  return (
    <div id="showtimes-section" className="w-full my-8 scroll-mt-20">
      <div className="bg-white rounded-2xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Header Bar */}
        <div className="bg-gradient-to-r from-gray-900 via-gray-800 to-gray-900 px-6 py-4 text-white flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-xl md:text-2xl font-bold tracking-tight">
              Select Date &amp; Showtime
            </h2>
            <p className="text-xs text-gray-300 mt-0.5">
              Realistic multiplex showtimes, screen formats &amp; live seat availability
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-gray-300">
            <span className="bg-white/10 text-gray-200 px-2.5 py-0.5 rounded-full text-[11px] font-medium">
              📅 Upcoming Shows Only
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-green-500 inline-block"></span>
              Available
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-full bg-yellow-400 inline-block"></span>
              Filling Fast
            </span>
          </div>
        </div>

        {/* ========================================================= */}
        {/* DISCLAIMER BANNER: If user already booked this movie      */}
        {/* ========================================================= */}
        {existingBooking && (
          <div className="bg-amber-50 border-b-2 border-amber-300 p-4 px-6 flex items-start gap-3.5">
            <div className="w-8 h-8 rounded-full bg-amber-100 text-amber-700 flex items-center justify-center flex-shrink-0 mt-0.5 shadow-2xs">
              <FaExclamationTriangle className="w-4 h-4" />
            </div>
            <div className="flex-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h4 className="text-sm font-bold text-amber-950">
                  Disclaimer: You have already booked tickets for this movie!
                </h4>
                <span className="text-[10px] uppercase font-bold tracking-wider bg-amber-200 text-amber-900 px-2 py-0.5 rounded">
                  Confirmed Booking #BMS-{(existingBooking._id || "").slice(-8).toUpperCase()}
                </span>
              </div>
              <p className="text-xs text-amber-900 mt-1 leading-relaxed">
                You currently have an active reservation for <b>{existingBooking.movieTitle}</b> at <b>{existingBooking.theatre}</b> on <b>{existingBooking.date}</b> ({existingBooking.time || existingBooking.showtime}) for seats: <b>{(existingBooking.seats || []).join(", ")}</b>.
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <Link
                  to="/my-bookings"
                  className="bg-amber-600 hover:bg-amber-700 text-white font-bold text-xs px-3.5 py-1.5 rounded-lg shadow-xs transition-colors inline-flex items-center gap-1"
                >
                  <span>🎟️</span> View / Cancel Booking in My Bookings
                </Link>
                <span className="text-xs text-amber-800">
                  Or select another showtime below if you wish to book an additional show.
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Date Tabs (Horizontal Scrolling) */}
        <div className="border-b border-gray-200 bg-gray-50/70 px-4 py-3">
          <div className="flex gap-2 overflow-x-auto pb-1 no-scrollbar items-center">
            {dateTabs.map((tab) => {
              const isSelected = selectedDate === tab.iso;
              return (
                <button
                  key={tab.iso}
                  type="button"
                  onClick={() => setSelectedDate(tab.iso)}
                  className={`flex flex-col items-center justify-center min-w-[70px] py-2 px-3 rounded-xl transition-all duration-200 border ${
                    isSelected
                      ? "bg-red-600 text-white border-red-600 shadow-md transform -translate-y-0.5"
                      : "bg-white text-gray-700 border-gray-200 hover:border-red-300 hover:bg-red-50/30 cursor-pointer"
                  }`}
                >
                  <span
                    className={`text-[10px] font-bold tracking-wider uppercase ${
                      isSelected ? "text-red-100" : "text-gray-500"
                    }`}
                  >
                    {tab.dayName}
                  </span>
                  <span className="text-lg font-extrabold leading-none my-1">
                    {tab.dayNum}
                  </span>
                  <span
                    className={`text-[10px] font-semibold uppercase ${
                      isSelected ? "text-red-100" : "text-gray-400"
                    }`}
                  >
                    {tab.monthName}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Time of Day Filter Bar */}
        <div className="px-4 md:px-6 py-2.5 bg-gray-50/40 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar py-1">
            <span className="font-semibold text-gray-500 mr-1 hidden sm:inline">
              Filter by time:
            </span>
            {TIME_FILTERS.map((f) => (
              <button
                key={f.id}
                type="button"
                onClick={() => setActiveTimeFilter(f.id)}
                className={`px-3 py-1 rounded-full text-xs font-semibold transition-all whitespace-nowrap ${
                  activeTimeFilter === f.id
                    ? "bg-gray-900 text-white shadow-xs"
                    : "bg-white text-gray-600 border border-gray-200 hover:bg-gray-100"
                }`}
              >
                {f.label}
              </button>
            ))}
          </div>

          <span className="text-gray-500 text-xs font-medium">
            Showing {filteredShows.length} shows across {theatreNames.length} cinemas
          </span>
        </div>

        {/* Showtimes List */}
        <div className="p-4 md:p-6 bg-white min-h-[220px]">
          {loading ? (
            <div className="space-y-4 py-6">
              {[1, 2, 3].map((i) => (
                <div key={i} className="animate-pulse border rounded-xl p-4">
                  <div className="h-5 bg-gray-200 rounded w-1/3 mb-3"></div>
                  <div className="flex gap-3">
                    <div className="h-10 bg-gray-200 rounded-lg w-28"></div>
                    <div className="h-10 bg-gray-200 rounded-lg w-28"></div>
                    <div className="h-10 bg-gray-200 rounded-lg w-28"></div>
                  </div>
                </div>
              ))}
            </div>
          ) : theatreNames.length === 0 ? (
            <div className="text-center py-12">
              <div className="w-12 h-12 bg-gray-100 rounded-full flex items-center justify-center mx-auto text-gray-400 mb-2">
                <FaInfoCircle className="w-6 h-6" />
              </div>
              {showsForDate.length === 0 ? (
                <>
                  <h3 className="text-base font-bold text-gray-800">
                    All showtimes for this date have already passed
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Bookings are only available for upcoming future dates &amp; showtimes.
                  </p>
                  {dateTabs[1] && (
                    <button
                      type="button"
                      onClick={() => {
                        setSelectedDate(dateTabs[1].iso);
                        setActiveTimeFilter("all");
                      }}
                      className="mt-3 bg-red-600 hover:bg-red-700 text-white text-xs font-bold px-4 py-2 rounded-lg transition-colors cursor-pointer"
                    >
                      View Tomorrow's Shows ({dateTabs[1].dayNum} {dateTabs[1].monthName})
                    </button>
                  )}
                </>
              ) : (
                <>
                  <h3 className="text-base font-bold text-gray-800">
                    No upcoming shows match the selected time filter
                  </h3>
                  <p className="text-xs text-gray-500 mt-1">
                    Past showtimes for today are hidden. Try switching to "All Shows" or choosing another future date above.
                  </p>
                  <button
                    type="button"
                    onClick={() => setActiveTimeFilter("all")}
                    className="mt-3 text-xs font-bold text-red-600 hover:underline cursor-pointer"
                  >
                    Clear Time Filter
                  </button>
                </>
              )}
            </div>
          ) : (
            <div className="space-y-5">
              {theatreNames.map((theatreName) => {
                const theatreShows = groupedTheatres[theatreName];

                return (
                  <div
                    key={theatreName}
                    className="border border-gray-200 rounded-xl p-4 hover:border-gray-300 transition-colors shadow-xs"
                  >
                    {/* Theatre Title & Amenities */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-gray-100">
                      <div className="flex items-center gap-2">
                        <FaHeart className="text-gray-300 hover:text-red-500 cursor-pointer transition-colors text-sm" />
                        <div>
                          <h3 className="font-bold text-gray-900 text-sm md:text-base">
                            {theatreName}
                          </h3>
                        </div>
                      </div>
                      <div className="flex items-center gap-3 text-xs text-gray-500">
                        <span className="flex items-center gap-1">
                          <FaMobileAlt className="text-green-600" /> M-Ticket
                        </span>
                        <span className="flex items-center gap-1">
                          <FaUtensils className="text-orange-500" /> Food &amp; Beverage
                        </span>
                        <span className="hidden sm:inline-block bg-gray-100 text-gray-700 text-[10px] font-bold px-2 py-0.5 rounded">
                          Free Cancellation
                        </span>
                      </div>
                    </div>

                    {/* Showtime Buttons Grid */}
                    <div className="mt-4 flex flex-wrap gap-3 items-center">
                      {theatreShows.map((show) => {
                        const bookedCount = (show.bookedSeats || []).length;
                        const isFillingFast = bookedCount > 20;

                        return (
                          <button
                            key={show._id}
                            type="button"
                            onClick={() => openShowBooking(show)}
                            className="group relative flex flex-col items-center justify-center px-4 py-2.5 rounded-lg border border-green-600 hover:bg-green-600 text-green-700 hover:text-white transition-all shadow-xs cursor-pointer min-w-[105px]"
                          >
                            <span className="text-xs md:text-sm font-extrabold tracking-wide">
                              {show.time}
                            </span>
                            <span className="text-[10px] text-gray-500 group-hover:text-green-100 font-medium truncate max-w-[120px]">
                              {show.screen || "Audi 1"} • ₹{show.price || 250}
                            </span>
                            {isFillingFast && (
                              <span
                                className="absolute -top-1.5 -right-1.5 w-2.5 h-2.5 rounded-full bg-yellow-400 ring-2 ring-white"
                                title="Filling Fast"
                              ></span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Showtimes;
