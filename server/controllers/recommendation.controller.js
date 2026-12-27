const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const Show = require("../models/Show");
const User = require("../models/User");
const localStore = require("../data/localStore");
const { recommendSeats } = require("../utils/seatRecommendationEngine");

/**
 * ============================================================================
 * RECOMMENDATION ALGORITHM: RECENCY-WEIGHTED DYNAMIC GENRE MATCHING
 * ============================================================================
 *
 * Course Project Module: AI-Powered Movie Recommendation Engine
 *
 * CONCEPT & RATIONALE:
 * Content-based recommendation engines recommend items by comparing the
 * attributes of items (movie genres like Action, Comedy, Romance, Horror)
 * with a user profile generated from the user's historical interactions.
 *
 * DYNAMIC RECENCY ENHANCEMENT:
 * Real-world preference models must reflect shifting user interests. When a
 * user books a movie of a NEW or different genre, that latest booking
 * represents their immediate, active interest.
 *
 * MATHEMATICAL MODEL:
 * ----------------------------------------------------------------------------
 * 1. Let B = [b_0, b_1, b_2, ...] be the user's bookings, ordered newest first
 *    (where b_0 is the most recent booking).
 * 2. Each booking b_k has genres G(b_k).
 * 3. Recency Decay Weight for booking b_k:
 *      R(k) = 3.0 / (1.0 + 0.4 * k)
 *    - Most recent booking (k=0) gets weight 3.0
 *    - Second booking (k=1) gets weight 2.14
 *    - Third booking (k=2) gets weight 1.67
 * 4. Genre Preference Score W(g):
 *      W(g) = SUM_{b_k in B} [ R(k) if g in G(b_k) else 0 ]
 * 5. Candidate Item Retrieval:
 *      Candidates C fetched from TMDB (/movie/now_playing and /movie/popular).
 * 6. Scoring Candidate Movie m with genres G(m):
 *      Score(m) = SUM_{g in G(m)} W(g)
 *      + [ 3.0 if G(m) overlaps with latest booking G(b_0) else 0 ]
 *      + (0.01 * vote_average) (tie-breaker)
 * 7. Candidate movies matching the latest genre receive top priority,
 *    causing the recommendation carousel to visibly shift immediately
 *    upon every new booking!
 * ============================================================================
 */

// Standard TMDB Genre ID to Name Mapping
const TMDB_GENRE_MAP = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Science Fiction",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
};

/**
 * Normalizes genre strings for robust case-insensitive matching
 */
const normalizeGenre = (genreStr) => {
  if (!genreStr || typeof genreStr !== "string") return "";
  const cleaned = genreStr.trim().toLowerCase();
  if (
    cleaned === "sci-fi" ||
    cleaned === "scifi" ||
    cleaned === "science-fiction" ||
    cleaned === "sci fi"
  ) {
    return "science fiction";
  }
  return cleaned;
};

let tmdbCooldownUntil = 0;

/**
 * Fetch movies from TMDB with graceful fallback & short cooldown if TMDB is unreachable
 */
const fetchFromTMDB = async (endpoint) => {
  if (Date.now() < tmdbCooldownUntil) {
    return [];
  }

  const apiKey =
    process.env.TMDB_API_KEY || "3e0fc37a44e1901689f3c715146fea83";
  const url = `https://api.themoviedb.org/3${endpoint}${
    endpoint.includes("?") ? "&" : "?"
  }api_key=${apiKey}&language=en-US`;

  try {
    const res = await fetch(url, {
      headers: { Accept: "application/json" },
      signal: AbortSignal.timeout(2500),
    });
    if (!res.ok) {
      throw new Error(`TMDB HTTP error ${res.status}: ${res.statusText}`);
    }
    const data = await res.json();
    return data.results || [];
  } catch (error) {
    tmdbCooldownUntil = Date.now() + 2 * 60 * 1000; // 2-minute cooldown when TMDB is blocked/offline
    console.warn(`[TMDB Fetch Warning] TMDB unreachable (${error.message}). Using local catalog for 2 min.`);
    return [];
  }
};

/**
 * Diverse Fallback static movies across all major genres
 */
const FALLBACK_MOVIES = [
  // Sci-Fi / Adventure
  {
    id: 693134,
    title: "Dune: Part Two",
    original_title: "Dune: Part Two",
    poster_path: "/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg",
    backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5200bm.jpg",
    genre_ids: [878, 12],
    vote_average: 8.3,
  },
  // Action / Sci-Fi
  {
    id: 823464,
    title: "Godzilla x Kong: The New Empire",
    original_title: "Godzilla x Kong: The New Empire",
    poster_path: "/bQ2ywAy0z7ZLW9fdCOVh0gGIXbf.jpg",
    backdrop_path: "/qrGtVFxaD8c7et0j3sjYneodmvi.jpg",
    genre_ids: [28, 878, 12],
    vote_average: 7.2,
  },
  // Action / Comedy
  {
    id: 573435,
    title: "Bad Boys: Ride or Die",
    original_title: "Bad Boys: Ride or Die",
    poster_path: "/nP6RliHjxsz4irTKsxe8FRhKZYl.jpg",
    backdrop_path: "/gKkl37BQuKTanygYQG1pyYgLVgf.jpg",
    genre_ids: [28, 35, 80],
    vote_average: 7.6,
  },
  // Animation / Family / Comedy
  {
    id: 519182,
    title: "Despicable Me 4",
    original_title: "Despicable Me 4",
    poster_path: "/wWba3TaojhK7NdycRhoQpsG0FaH.jpg",
    backdrop_path: "/lgkGlzcQ90VPyH2q97nf4nZc24q.jpg",
    genre_ids: [16, 10751, 35],
    vote_average: 7.3,
  },
  // Animation / Drama / Comedy
  {
    id: 1022789,
    title: "Inside Out 2",
    original_title: "Inside Out 2",
    poster_path: "/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
    backdrop_path: "/stKGOmPAgR6t99xchv7j907vVog.jpg",
    genre_ids: [16, 10751, 18, 35],
    vote_average: 7.7,
  },
  // Action / Sci-Fi / Comedy
  {
    id: 533535,
    title: "Deadpool & Wolverine",
    original_title: "Deadpool & Wolverine",
    poster_path: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
    backdrop_path: "/yDHYTfA3R0jFYba16jBB1jv822.jpg",
    genre_ids: [28, 35, 878],
    vote_average: 7.8,
  },
  // Romance / Comedy
  {
    id: 1072790,
    title: "Anyone But You",
    original_title: "Anyone But You",
    poster_path: "/5qHoazZIAwgRiYfENFl3vHGipzb.jpg",
    backdrop_path: "/jXJxMcVWnnFuHNx1ImJ12GC3L92.jpg",
    genre_ids: [10749, 35],
    vote_average: 7.0,
  },
  // Horror / Sci-Fi / Thriller
  {
    id: 762441,
    title: "A Quiet Place: Day One",
    original_title: "A Quiet Place: Day One",
    poster_path: "/yrpPYK2HgVuCVFlKiANvxne3Dq.jpg",
    backdrop_path: "/2RVcJbWFmICRDsHgRI8Fvh69RsG.jpg",
    genre_ids: [27, 878, 53],
    vote_average: 6.9,
  },
  // Horror / Mystery / Thriller
  {
    id: 1226578,
    title: "Longlegs",
    original_title: "Longlegs",
    poster_path: "/5aj8vVGFwGV2VJhw26ABwhOH3nR.jpg",
    backdrop_path: "/iKaA9X3M3Kq130rQdZ70Rj0iF7O.jpg",
    genre_ids: [27, 9648, 53],
    vote_average: 6.7,
  },
  // Comedy / Action / Romance
  {
    id: 746036,
    title: "The Fall Guy",
    original_title: "The Fall Guy",
    poster_path: "/tMefBSflR6PGQLv7WvFPpKLZkyk.jpg",
    backdrop_path: "/H5HGrF2aAms19Ud9O0Xo5Xq0rR.jpg",
    genre_ids: [28, 35, 10749],
    vote_average: 7.2,
  },
  // Drama / History
  {
    id: 872585,
    title: "Oppenheimer",
    original_title: "Oppenheimer",
    poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
    backdrop_path: "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg",
    genre_ids: [18, 36],
    vote_average: 8.1,
  },
];

/**
 * Bookings are stored under whichever id was current at checkout
 * (Google id, Mongo id, or email). Collect every alias for this person.
 */
const collectUserIds = async (userId, aliasQuery) => {
  const ids = new Set();
  const add = (value) => {
    if (value === undefined || value === null) return;
    const text = String(value).trim();
    if (!text || text === "null" || text === "undefined") return;
    ids.add(text);
  };

  add(userId);
  if (aliasQuery) {
    String(aliasQuery)
      .split(",")
      .forEach((part) => add(part));
  }

  if ([...ids].some((id) => id === "guest" || id === "guest_user" || id.startsWith("guest"))) {
    add("guest");
    add("guest_user");
  }

  for (const id of [...ids]) {
    const localUser = localStore.getUserRecord(id);
    if (localUser) {
      add(localUser.googleId);
      add(localUser._id);
      add(localUser.email);
    }
  }

  if (mongoose.connection.readyState === 1 && ids.size > 0) {
    const or = [];
    for (const id of ids) {
      or.push({ googleId: id });
      or.push({ email: id });
      if (mongoose.isValidObjectId(id)) or.push({ _id: id });
    }
    const users = await User.find({ $or: or }).lean();
    users.forEach((user) => {
      add(user._id);
      add(user.googleId);
      add(user.email);
    });
  }

  return ids;
};

const loadUserBookings = async (idSet, deviceIds = []) => {
  const safeIds = idSet instanceof Set ? idSet : new Set();
  const deviceSet = new Set(
    (Array.isArray(deviceIds) ? deviceIds : [])
      .map((id) => String(id).trim())
      .filter(Boolean)
  );
  if (safeIds.size === 0 && deviceSet.size === 0) return [];

  const byId = new Map();
  const remember = (booking) => {
    if (!booking || !booking._id) return;
    const key = String(booking._id);
    if (!byId.has(key)) byId.set(key, booking);
  };

  if (mongoose.connection.readyState === 1) {
    const orConditions = [];
    if (safeIds.size > 0) {
      orConditions.push({ userId: { $in: Array.from(safeIds) } });
    }
    if (deviceSet.size > 0) {
      orConditions.push({ _id: { $in: Array.from(deviceSet) } });
    }
    if (orConditions.length > 0) {
      const mongoBookings = await Booking.find({ $or: orConditions })
        .sort({ bookedAt: -1 })
        .lean();
      mongoBookings.forEach(remember);
    }
  }

  (localStore.bookings || [])
    .filter(
      (booking) =>
        safeIds.has(String(booking.userId)) || deviceSet.has(String(booking._id))
    )
    .forEach(remember);

  const bookings = Array.from(byId.values()).sort(
    (a, b) => new Date(b.bookedAt || 0) - new Date(a.bookedAt || 0)
  );

  const active = bookings.filter((booking) => booking.status !== "CANCELLED");
  return active.length > 0 ? active : bookings;
};

const genreLabel = (genre) => {
  if (typeof genre === "string") return genre;
  if (genre && typeof genre === "object" && typeof genre.name === "string") {
    return genre.name;
  }
  return "";
};

const getRecommendations = async (req, res) => {
  try {
    const { userId } = req.params;

    // Step 1: Pull user's past bookings from MongoDB and the local store.
    // The local store is the source of truth when MongoDB is offline, and
    // bookings may be keyed by email rather than Google id.
    const deviceIds = req.query.deviceIds
      ? String(req.query.deviceIds).split(",").map((s) => s.trim()).filter(Boolean)
      : [];
    const idSet = await collectUserIds(userId, req.query.aliases);
    const userBookings = await loadUserBookings(idSet, deviceIds);

    // =========================================================================
    // COLD START STRATEGY:
    // If the user has no booking history yet, return Trending/Top-Rated movies
    // unchanged from TMDB and mark them as "Trending" rather than "Recommended".
    // =========================================================================
    if (!userBookings || userBookings.length === 0) {
      let trendingMovies = await fetchFromTMDB("/movie/popular?page=1");
      if (trendingMovies.length === 0) {
        trendingMovies = await fetchFromTMDB("/movie/top_rated?page=1");
      }
      if (trendingMovies.length === 0) {
        trendingMovies = FALLBACK_MOVIES;
      }

      const formattedTrending = trendingMovies.slice(0, 10).map((m) => ({
        ...m,
        original_title: m.original_title || m.title,
      }));

      return res.status(200).json({
        success: true,
        type: "trending",
        title: "Trending Movies",
        subtitle:
          "Trending right now — Book tickets to get personalized AI recommendations!",
        isColdStart: true,
        userTopGenres: [],
        movies: formattedTrending,
      });
    }

    // =========================================================================
    // PHASE 2: GENRE FREQUENCY & RECENCY PROFILING
    // Latest booking (b_0) gets the highest recency weight (3.0),
    // older bookings get decaying weights (2.14, 1.67, 1.4...).
    // This allows newly booked genres to IMMEDIATELY shift recommendations!
    // =========================================================================
    const genreFrequency = {};
    const genreDisplayNames = {};
    const bookedMovieIds = new Set();

    // Identify genres from the user's most recent booking
    const latestBooking = userBookings[0];
    const latestGenres = new Set(
      (latestBooking?.genres || [])
        .map((g) => normalizeGenre(genreLabel(g)))
        .filter(Boolean)
    );

    userBookings.forEach((b, bookingIndex) => {
      if (b.movieId) {
        bookedMovieIds.add(String(b.movieId));
      }

      // Recency decay formula: newest booking has highest weight
      const recencyWeight = Math.max(1.0, 3.0 / (1.0 + 0.4 * bookingIndex));

      if (Array.isArray(b.genres)) {
        b.genres.forEach((genre) => {
          const label = genreLabel(genre);
          const norm = normalizeGenre(label);
          if (norm) {
            genreFrequency[norm] =
              (genreFrequency[norm] || 0) + recencyWeight;
            if (!genreDisplayNames[norm]) {
              genreDisplayNames[norm] = label.trim() || norm;
            }
          }
        });
      }
    });

    console.log(
      `[AI Engine] User ${userId} Genre Profile (Recency-Weighted):`,
      genreFrequency,
      `Latest Genres:`,
      Array.from(latestGenres)
    );

    // If bookings had no genres listed, fall back to trending
    if (Object.keys(genreFrequency).length === 0) {
      let trendingMovies = await fetchFromTMDB("/movie/popular?page=1");
      if (trendingMovies.length === 0) trendingMovies = FALLBACK_MOVIES;
      return res.status(200).json({
        success: true,
        type: "trending",
        title: "Trending Movies",
        subtitle: "Popular movies you might enjoy",
        isColdStart: true,
        userTopGenres: [],
        movies: trendingMovies.slice(0, 10).map((m) => ({
          ...m,
          original_title: m.original_title || m.title,
        })),
      });
    }

    // Top genres sorted by computed weight
    const topGenres = Object.entries(genreFrequency)
      .sort((a, b) => b[1] - a[1])
      .map(([norm]) => genreDisplayNames[norm]);

    // =========================================================================
    // PHASE 3: CANDIDATE RETRIEVAL
    // Fetch currently-showing ("now_playing") + "popular" to ensure rich
    // candidate movies across ALL genres (Action, Romance, Comedy, Horror, etc.)
    // =========================================================================
    const [nowPlayingPage1, nowPlayingPage2, popularPage1] = await Promise.all([
      fetchFromTMDB("/movie/now_playing?page=1"),
      fetchFromTMDB("/movie/now_playing?page=2"),
      fetchFromTMDB("/movie/popular?page=1"),
      fetchFromTMDB("/discover/movie?with_original_language=te&sort_by=popularity.desc&page=1"),
      fetchFromTMDB("/discover/movie?with_original_language=hi&sort_by=popularity.desc&page=1"),
    ]);

    let candidateMovies = [
      ...nowPlayingPage1,
      ...nowPlayingPage2,
      ...popularPage1,
    ];

    if (candidateMovies.length === 0) {
      candidateMovies = FALLBACK_MOVIES;
    }

    // Deduplicate candidate movies by id
    const seenIds = new Set();
    const uniqueCandidates = candidateMovies.filter((m) => {
      if (seenIds.has(m.id)) return false;
      seenIds.add(m.id);
      return true;
    });

    // =========================================================================
    // PHASE 4: DYNAMIC CONTENT-BASED SCORING WITH RECENCY SHIFT
    // Score(m) = SUM(genreFrequency[g]) + [3.0 if matches latest booking genre]
    // =========================================================================
    const scoredCandidates = uniqueCandidates.map((movie) => {
      const movieGenreNames = (movie.genre_ids || [])
        .map((id) => TMDB_GENRE_MAP[id])
        .filter(Boolean);

      let score = 0;
      const matchedGenres = [];
      let matchesLatestBooking = false;

      movieGenreNames.forEach((genre) => {
        const norm = normalizeGenre(genre);
        if (genreFrequency[norm]) {
          score += genreFrequency[norm];
          matchedGenres.push(genre);
          if (latestGenres.has(norm)) {
            matchesLatestBooking = true;
          }
        }
      });

      // Explicit recency bonus (+3.0) for candidates matching the newest booked genre!
      // This guarantees the recommended list visibly shifts whenever a new genre is booked!
      if (matchesLatestBooking) {
        score += 3.0;
      }

      return {
        ...movie,
        original_title: movie.original_title || movie.title,
        computedScore: score,
        matchesLatestBooking,
        matchedGenres,
        resolvedGenres: movieGenreNames,
      };
    });

    // Filter out movies the user already booked
    const unbookedCandidates = scoredCandidates.filter(
      (m) => !bookedMovieIds.has(String(m.id))
    );

    // Sort descending by score, tie-breaking by vote_average
    unbookedCandidates.sort((a, b) => {
      if (b.computedScore !== a.computedScore) {
        return b.computedScore - a.computedScore;
      }
      return (b.vote_average || 0) - (a.vote_average || 0);
    });

    // Select candidates matching the latest genre first, plus other top genres
    const latestGenreMatches = unbookedCandidates.filter(
      (m) => m.matchesLatestBooking && m.computedScore > 0
    );
    const otherMatches = unbookedCandidates.filter(
      (m) => !m.matchesLatestBooking && m.computedScore > 0
    );

    // Dynamic blend: prioritize latest genre (at least 3-4 movies) + remaining top genres
    const blendedRecommendations = [
      ...latestGenreMatches.slice(0, 4),
      ...otherMatches.slice(0, 3),
      ...latestGenreMatches.slice(4),
    ].slice(0, 6);

    const finalRecommendations =
      blendedRecommendations.length > 0
        ? blendedRecommendations
        : unbookedCandidates.slice(0, 6);

    const isRecommended = finalRecommendations.some((m) => m.computedScore > 0);

    return res.status(200).json({
      success: true,
      type: isRecommended ? "recommended" : "trending",
      title: isRecommended ? "Recommended For You" : "Trending Movies",
      subtitle: isRecommended
        ? `Personalized based on your favorite genres (${topGenres
            .slice(0, 3)
            .join(", ")})`
        : "Trending movies in theatres",
      isColdStart: false,
      userTopGenres: topGenres.slice(0, 4),
      movies: finalRecommendations,
    });
  } catch (error) {
    console.error("Error in getRecommendations:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while generating recommendations",
      error: error.message,
    });
  }
};

/**
 * POST /api/recommendations/seats
 * Recommend optimal seats based on group size, user seat history, availability, and layout
 */
const getSeatRecommendations = async (req, res) => {
  try {
    const {
      userId = "guest",
      showId = "",
      groupSize = 2,
      companionType = "auto",
      aliases = "",
      deviceIds = [],
      bookedSeats: clientBookedSeats = [],
    } = req.body || {};

    let authoritativeBookedSeats = Array.isArray(clientBookedSeats)
      ? [...clientBookedSeats]
      : [];

    if (showId) {
      let show = null;
      if (mongoose.connection.readyState === 1) {
        const isObjectId = mongoose.isValidObjectId(showId);
        show = isObjectId
          ? await Show.findById(showId).lean()
          : await Show.findOne({ _id: showId }).lean();
      }
      if (!show) {
        show = localStore.getShowById(showId);
      }
      if (show && Array.isArray(show.bookedSeats)) {
        authoritativeBookedSeats = Array.from(
          new Set([...authoritativeBookedSeats, ...show.bookedSeats])
        );
      }
    }

    const idSet = await collectUserIds(userId, aliases);
    const userBookings = await loadUserBookings(idSet, deviceIds);

    const recommendation = recommendSeats({
      bookedSeats: authoritativeBookedSeats,
      groupSize,
      companionType,
      userBookings,
    });

    return res.status(200).json({
      success: true,
      showId: showId || null,
      ...recommendation,
    });
  } catch (error) {
    console.error("Error in getSeatRecommendations:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while generating seat recommendations",
      error: error.message,
    });
  }
};

module.exports = {
  getRecommendations,
  getSeatRecommendations,
};
