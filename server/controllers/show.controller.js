const mongoose = require("mongoose");
const Show = require("../models/Show");

// In-memory fallback shows array
let inMemoryShows = [];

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
 * Helper to generate the next N days formatted as YYYY-MM-DD
 */
const getNextNDays = (n = 7) => {
  const dates = [];
  const today = new Date();
  for (let i = 0; i < n; i++) {
    const d = new Date(today);
    d.setDate(today.getDate() + i);
    dates.push(d.toISOString().split("T")[0]);
  }
  return dates;
};

/**
 * Helper to generate realistic shows for a movie across 6 theatres
 */
const generateShowsForMovie = (movieId, movieTitle = "Movie") => {
  const dates = getNextNDays(7);
  const shows = [];

  dates.forEach((dateStr, dIndex) => {
    THEATRES_CATALOG.forEach((theatreConfig, tIndex) => {
      theatreConfig.screens.forEach((screenConfig, sIndex) => {
        screenConfig.times.forEach((timeStr, timeIdx) => {
          // Realistic initial booked seats on some shows
          const initialBooked =
            (dIndex + tIndex + sIndex + timeIdx) % 3 === 0
              ? ["C4", "C5", "E8"]
              : (dIndex + tIndex + timeIdx) % 2 === 0
              ? ["D6", "D7"]
              : [];

          shows.push({
            movieId: String(movieId),
            movieTitle: movieTitle || "Movie",
            theatre: theatreConfig.theatre,
            date: dateStr,
            time: timeStr,
            screen: screenConfig.screen,
            price: screenConfig.price,
            totalSeats: 60,
            bookedSeats: initialBooked,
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
      const inserted = await Show.insertMany(allGeneratedShows);
      return res.status(200).json({
        success: true,
        message: `Successfully seeded ${inserted.length} shows into MongoDB`,
        count: inserted.length,
      });
    } else {
      inMemoryShows = allGeneratedShows.map((s, idx) => ({
        _id: `show_${Date.now()}_${idx}`,
        ...s,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      return res.status(200).json({
        success: true,
        message: `Seeded ${inMemoryShows.length} shows (in-memory mode)`,
        count: inMemoryShows.length,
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
      let shows = await Show.find({ movieId: String(movieId) }).sort({
        date: 1,
        time: 1,
      });

      // Auto-generate if no shows exist for this movie
      if (shows.length === 0) {
        const generated = generateShowsForMovie(movieId, movieTitle);
        shows = await Show.insertMany(generated);
        console.log(
          `[Shows Engine] Auto-generated ${shows.length} shows for movie ${movieId}`
        );
      }

      return res.status(200).json({
        success: true,
        count: shows.length,
        shows,
      });
    } else {
      let shows = inMemoryShows.filter((s) => String(s.movieId) === String(movieId));

      if (shows.length === 0) {
        const generated = generateShowsForMovie(movieId, movieTitle).map(
          (s, idx) => ({
            _id: `show_${Date.now()}_${idx}`,
            ...s,
            createdAt: new Date(),
            updatedAt: new Date(),
          })
        );
        inMemoryShows.push(...generated);
        shows = generated;
      }

      return res.status(200).json({
        success: true,
        count: shows.length,
        shows,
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
      const show = inMemoryShows.find((s) => String(s._id) === String(showId));
      if (!show) {
        return res.status(404).json({
          success: false,
          message: "Show not found (in-memory mode)",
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
      const show = inMemoryShows.find((s) => String(s._id) === String(showId));
      if (!show) {
        return res.status(404).json({
          success: false,
          message: "Show not found",
        });
      }

      const alreadyBooked = seats.filter((s) => show.bookedSeats.includes(s));
      if (alreadyBooked.length > 0) {
        return res.status(409).json({
          success: false,
          message: `Seats already booked: ${alreadyBooked.join(", ")}`,
        });
      }

      show.bookedSeats.push(...seats);

      return res.status(200).json({
        success: true,
        message: "Seats booked successfully (in-memory mode)",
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
      const show = inMemoryShows.find((s) => String(s._id) === String(showId));
      if (show) {
        show.bookedSeats = (show.bookedSeats || []).filter(
          (s) => !seatsToRelease.includes(s)
        );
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
