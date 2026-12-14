const mongoose = require("mongoose");
const Show = require("../models/Show");
const localStore = require("../data/localStore");
const {
  formatLocalDate,
  parseShowDateTime,
  isShowInFuture,
} = require("../utils/showTimeUtils");

const slugify = (str) =>
  String(str || "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");

// Realistic Theatres
// 6 Realistic Multiplex Theatres with Diverse Formats and Timings
const THEATRES_CATALOG = [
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

/**
 * Helper to generate the next N days formatted as YYYY-MM-DD (local time)
 */
const getNextNDays = (n = 7) => {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push(formatLocalDate(d));
  }
  return dates;
};

/**
 * Ensures upcoming shows exist for the next 7 days for a movie.
 * Preserves any existing booked seats, and adds shows for missing upcoming days.
 */
const ensureUpcomingShowsForMovie = (movieId, movieTitle = "Movie") => {
  const currentDates = getNextNDays(7);
  const currentDatesSet = new Set(currentDates);

  const existingShows = localStore.shows.filter((s) => String(s.movieId) === String(movieId));
  const existingShowsMap = new Map(existingShows.map((s) => [String(s._id), s]));

  const newShowsToAdd = [];

  currentDates.forEach((dateStr) => {
    THEATRES_CATALOG.forEach((theatreConfig) => {
      theatreConfig.screens.forEach((screenConfig) => {
        screenConfig.times.forEach((timeStr) => {
          const showId = `show_${movieId}_${slugify(theatreConfig.theatre)}_${dateStr}_${slugify(timeStr)}_${slugify(screenConfig.screen)}`;

          if (!existingShowsMap.has(showId)) {
            const newShow = {
              _id: showId,
              movieId: String(movieId),
              movieTitle: movieTitle || "Movie",
              theatre: theatreConfig.theatre,
              date: dateStr,
              time: timeStr,
              screen: screenConfig.screen,
              price: screenConfig.price,
              totalSeats: 60,
              bookedSeats: [],
              createdAt: new Date(),
              updatedAt: new Date(),
            };
            newShowsToAdd.push(newShow);
            existingShowsMap.set(showId, newShow);
          }
        });
      });
    });
  });

  if (newShowsToAdd.length > 0) {
    localStore.shows.push(...newShowsToAdd);
    localStore.save();
  }

  // Return upcoming future shows sorted chronologically
  const now = new Date();
  const activeShows = localStore.shows
    .filter(
      (s) =>
        String(s.movieId) === String(movieId) &&
        currentDatesSet.has(s.date) &&
        isShowInFuture(s.date, s.time, now)
    )
    .sort((a, b) => {
      const dtA = parseShowDateTime(a.date, a.time);
      const dtB = parseShowDateTime(b.date, b.time);
      return (dtA ? dtA.getTime() : 0) - (dtB ? dtB.getTime() : 0);
    });

  return activeShows;
};

/**
 * Helper to generate realistic shows for a movie across 6 theatres.
 * All shows start with bookedSeats: [] (NO pre-booked dummy seats like C4, C5).
 */
const generateShowsForMovie = (movieId, movieTitle = "Movie") => {
  const dates = getNextNDays(7);
  const shows = [];

  dates.forEach((dateStr) => {
    THEATRES_CATALOG.forEach((theatreConfig) => {
      theatreConfig.screens.forEach((screenConfig) => {
        screenConfig.times.forEach((timeStr) => {
          const showId = `show_${movieId}_${slugify(theatreConfig.theatre)}_${dateStr}_${slugify(timeStr)}_${slugify(screenConfig.screen)}`;

          shows.push({
            _id: showId,
            movieId: String(movieId),
            movieTitle: movieTitle || "Movie",
            theatre: theatreConfig.theatre,
            date: dateStr,
            time: timeStr,
            screen: screenConfig.screen,
            price: screenConfig.price,
            totalSeats: 60,
            bookedSeats: [],
          });
        });
      });
    });
  });

  return shows;
};

/**
 * Common Movie IDs to pre-seed
 */
const POPULAR_MOVIE_IDS = [
  { id: "533535", title: "Deadpool & Wolverine" },
  { id: "693134", title: "Dune: Part Two" },
  { id: "823464", title: "Godzilla x Kong: The New Empire" },
  { id: "573435", title: "Bad Boys: Ride or Die" },
  { id: "519182", title: "Despicable Me 4" },
  { id: "1022789", title: "Inside Out 2" },
  { id: "762441", title: "A Quiet Place: Day One" },
  { id: "1226578", title: "Longlegs" },
];

/**
 * POST /api/shows/seed
 * Seed sample shows for popular movies over the next 7 days
 */
const seedShows = async (req, res) => {
  try {
    const allGeneratedShows = [];
    POPULAR_MOVIE_IDS.forEach((m) => {
      const movieShows = generateShowsForMovie(m.id, m.title);
      allGeneratedShows.push(...movieShows);
    });

    if (mongoose.connection.readyState === 1) {
      await Show.deleteMany({});
      const forMongo = allGeneratedShows.map(({ _id, ...rest }) => rest);
      const inserted = await Show.insertMany(forMongo);
      return res.status(200).json({
        success: true,
        message: `Successfully seeded ${inserted.length} shows into MongoDB`,
        count: inserted.length,
      });
    } else {
      localStore.shows = allGeneratedShows.map((s) => ({
        ...s,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      localStore.save();
      return res.status(200).json({
        success: true,
        message: `Seeded ${localStore.shows.length} shows (saved persistently to disk)`,
        count: localStore.shows.length,
      });
    }
  } catch (error) {
    console.error("Error seeding shows:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while seeding shows",
      error: error.message,
    });
  }
};

/**
 * GET /api/shows/:movieId
 * Return all upcoming shows for a given movie.
 * Auto-generates realistic shows if none exist yet!
 */
const getShowsByMovie = async (req, res) => {
  try {
    const { movieId } = req.params;
    const { movieTitle } = req.query;

    if (!movieId) {
      return res.status(400).json({
        success: false,
        message: "movieId parameter is required",
      });
    }

    if (mongoose.connection.readyState === 1) {
      const currentDates = getNextNDays(7);
      let shows = await Show.find({
        movieId: String(movieId),
        date: { $in: currentDates },
      }).sort({
        date: 1,
        time: 1,
      });

      // Auto-generate if any date in the 7-day window is missing
      const existingDates = new Set(shows.map((s) => s.date));
      const missingDates = currentDates.filter((d) => !existingDates.has(d));

      if (missingDates.length > 0) {
        const generated = [];
        missingDates.forEach((dateStr) => {
          THEATRES_CATALOG.forEach((theatreConfig) => {
            theatreConfig.screens.forEach((screenConfig) => {
              screenConfig.times.forEach((timeStr) => {
                generated.push({
                  movieId: String(movieId),
                  movieTitle: movieTitle || "Movie",
                  theatre: theatreConfig.theatre,
                  date: dateStr,
                  time: timeStr,
                  screen: screenConfig.screen,
                  price: screenConfig.price,
                  totalSeats: 60,
                  bookedSeats: [],
                });
              });
            });
          });
        });

        await Show.insertMany(generated);
        shows = await Show.find({
          movieId: String(movieId),
          date: { $in: currentDates },
        }).sort({
          date: 1,
          time: 1,
        });
      }

      const now = new Date();
      const upcomingShows = shows
        .filter((s) => isShowInFuture(s.date, s.time, now))
        .sort((a, b) => {
          const dtA = parseShowDateTime(a.date, a.time);
          const dtB = parseShowDateTime(b.date, b.time);
          return (dtA ? dtA.getTime() : 0) - (dtB ? dtB.getTime() : 0);
        });

      return res.status(200).json({
        success: true,
        count: upcomingShows.length,
        shows: upcomingShows,
      });
    } else {
      const activeShows = ensureUpcomingShowsForMovie(movieId, movieTitle);

      return res.status(200).json({
        success: true,
        count: activeShows.length,
        shows: activeShows,
      });
    }
  } catch (error) {
    console.error("Error fetching shows by movie:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching shows",
      error: error.message,
    });
  }
};

/**
 * GET /api/shows/single/:showId
 * Return full details of a single show (including bookedSeats)
 */
const getShowDetails = async (req, res) => {
  try {
    const { showId } = req.params;

    if (!showId) {
      return res.status(400).json({
        success: false,
        message: "showId parameter is required",
      });
    }

    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.isValidObjectId(showId);
      const show = isObjectId
        ? await Show.findById(showId)
        : await Show.findOne({ _id: showId });

      if (!show) {
        return res.status(404).json({
          success: false,
          message: "Show not found",
        });
      }

      return res.status(200).json({ success: true, show });
    } else {
      const show = localStore.getShowById(showId);
      if (!show) {
        return res.status(404).json({
          success: false,
          message: "Show not found",
        });
      }
      return res.status(200).json({ success: true, show });
    }
  } catch (error) {
    console.error("Error fetching show details:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

/**
 * PATCH /api/shows/:showId/book-seats
 * Append newly booked seats to bookedSeats array
 */
const bookShowSeats = async (req, res) => {
  try {
    const { showId } = req.params;
    const { seats } = req.body;

    if (!seats || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({
        success: false,
        message: "A non-empty seats array is required",
      });
    }

    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.isValidObjectId(showId);
      const show = isObjectId
        ? await Show.findById(showId)
        : await Show.findOne({ _id: showId });

      if (!show) {
        return res.status(404).json({
          success: false,
          message: "Show not found",
        });
      }

      if (!isShowInFuture(show.date, show.time)) {
        return res.status(400).json({
          success: false,
          message: "Booking closed: You can only book seats for future dates and upcoming showtimes.",
        });
      }

      // Check if any seat is already booked
      const alreadyBooked = seats.filter((s) => show.bookedSeats.includes(s));
      if (alreadyBooked.length > 0) {
        return res.status(409).json({
          success: false,
          message: `Seats already booked: ${alreadyBooked.join(", ")}`,
        });
      }

      show.bookedSeats.push(...seats);
      await show.save();

      return res.status(200).json({
        success: true,
        message: "Seats booked successfully for this show",
        show,
      });
    } else {
      const show = localStore.getShowById(showId);
      if (!show) {
        return res.status(404).json({
          success: false,
          message: "Show not found",
        });
      }

      if (!isShowInFuture(show.date, show.time)) {
        return res.status(400).json({
          success: false,
          message: "Booking closed: You can only book seats for future dates and upcoming showtimes.",
        });
      }

      if (!isShowInFuture(show.date, show.time)) {
        return res.status(400).json({
          success: false,
          message: "Booking closed: You can only book seats for future dates and upcoming showtimes.",
        });
      }

      const alreadyBooked = seats.filter((s) => (show.bookedSeats || []).includes(s));
      if (alreadyBooked.length > 0) {
        return res.status(409).json({
          success: false,
          message: `Seats already booked: ${alreadyBooked.join(", ")}`,
        });
      }

      show.bookedSeats = show.bookedSeats || [];
      show.bookedSeats.push(...seats);
      localStore.save();

      return res.status(200).json({
        success: true,
        message: "Seats booked successfully (persisted to disk)",
        show,
      });
    }
  } catch (error) {
    console.error("Error booking seats for show:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while booking seats",
      error: error.message,
    });
  }
};

/**
 * Release seats on a show (helper for unbooking/cancellation)
 */
const releaseSeatsFromShow = async (showId, seatsToRelease) => {
  if (!showId || !seatsToRelease || seatsToRelease.length === 0) return null;

  try {
    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.isValidObjectId(showId);
      const updated = await Show.findOneAndUpdate(
        isObjectId ? { _id: showId } : { _id: String(showId) },
        { $pull: { bookedSeats: { $in: seatsToRelease } } },
        { new: true }
      );
      return updated;
    } else {
      const show = localStore.getShowById(showId);
      if (show) {
        show.bookedSeats = (show.bookedSeats || []).filter(
          (s) => !seatsToRelease.includes(s)
        );
        localStore.save();
        return show;
      }
      return null;
    }
  } catch (err) {
    console.error("Error in releaseSeatsFromShow helper:", err);
    return null;
  }
};

/**
 * PATCH /api/shows/:showId/release-seats
 */
const releaseShowSeats = async (req, res) => {
  try {
    const { showId } = req.params;
    const { seats } = req.body;

    if (!seats || !Array.isArray(seats) || seats.length === 0) {
      return res.status(400).json({
        success: false,
        message: "A non-empty seats array is required to release seats",
      });
    }

    const show = await releaseSeatsFromShow(showId, seats);
    if (!show) {
      return res.status(404).json({
        success: false,
        message: "Show not found",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Seats released successfully",
      show,
    });
  } catch (error) {
    console.error("Error releasing seats:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while releasing seats",
      error: error.message,
    });
  }
};

module.exports = {
  seedShows,
  getShowsByMovie,
  getShowDetails,
  bookShowSeats,
  releaseSeatsFromShow,
  releaseShowSeats,
  getNextNDays,
};
