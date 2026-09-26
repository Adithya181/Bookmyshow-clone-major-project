const mongoose = require("mongoose");
const Booking = require("../models/Booking");
const User = require("../models/User");
const { inMemoryBookings } = require("./booking.controller");

/**
 * ============================================================================
 * RECOMMENDATION ALGORITHM: CONTENT-BASED FILTERING VIA GENRE FREQUENCY
 * ============================================================================
 *
 * Course Project Module: AI-Powered Movie Recommendation Engine
 *
 * CONCEPT & RATIONALE:
 * Content-based recommendation engines recommend items by comparing the
 * attributes of items (in our case, movie genres like Action, Comedy, Drama)
 * with a user profile generated from the user's historical interactions
 * (past ticket bookings).
 *
 * ALGORITHM PHASES:
 * ----------------------------------------------------------------------------
 * 1. USER PROFILE EXTRACTION:
 *    - Query MongoDB to retrieve all historical bookings for the user.
 *    - If no booking history is found (Cold-Start Problem), gracefully fall
 *      back to TMDB Trending / Top-Rated movies and tag them as "Trending".
 *
 * 2. GENRE FREQUENCY VECTOR GENERATION:
 *    - Extract genres from every booked movie.
 *    - Compute frequency distribution W(g) = count(g in past bookings).
 *    - For example, if a user booked 3 Action films, 2 Sci-Fi, and 1 Comedy,
 *      then W("Action") = 3, W("Sci-Fi") = 2, W("Comedy") = 1.
 *
 * 3. CANDIDATE MOVIE RETRIEVAL:
 *    - Fetch the latest "Now Showing" / "Now Playing" movies from the TMDB API.
 *
 * 4. WEIGHTED OVERLAP SCORING:
 *    - For each currently-showing candidate movie 'm' with genres G(m):
 *        Score(m) = SUM_{g in G(m)} W(g)
 *    - A movie that features multiple genres the user frequently books
 *      receives a higher weighted score.
 *    - A micro-weight based on TMDB vote_average (0.01 * rating) is added
 *      as a deterministic tie-breaker for movies with identical genre scores.
 *
 * 5. FILTERING & TOP-N SELECTION:
 *    - Filter out movies the user has already booked to promote discovery.
 *    - Filter candidates where Score(m) > 0 (movies relevant to the user).
 *    - Sort candidate movies in descending order of their computed score.
 *    - Return the top 5 to 6 highest-scoring movies with type = "recommended".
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
 * Handles aliases such as "sci-fi" -> "science fiction".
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

/**
 * Fetch movies from TMDB with graceful fallback if network/API key fails
 */
const fetchFromTMDB = async (endpoint) => {
  const apiKey =
    process.env.TMDB_API_KEY || "3e0fc37a44e1901689f3c715146fea83";
  const url = `https://api.themoviedb.org/3${endpoint}${
    endpoint.includes("?") ? "&" : "?"
  }api_key=${apiKey}&language=en-US`;

  try {
    const res = await fetch(url, { headers: { Accept: "application/json" } });
    if (!res.ok) {
      throw new Error(`TMDB HTTP error ${res.status}: ${res.statusText}`);
    }
    const data = await res.json();
    return data.results || [];
  } catch (error) {
    console.warn(`[TMDB Fetch Warning] Failed for ${endpoint}:`, error.message);
    return [];
  }
};

/**
 * Fallback static movies in case external internet connection is restricted
 */
const FALLBACK_MOVIES = [
  {
    id: 693134,
    title: "Dune: Part Two",
    original_title: "Dune: Part Two",
    poster_path: "/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg",
    backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5200bm.jpg",
    genre_ids: [878, 12],
    vote_average: 8.3,
  },
  {
    id: 823464,
    title: "Godzilla x Kong: The New Empire",
    original_title: "Godzilla x Kong: The New Empire",
    poster_path: "/bQ2ywAy0z7ZLW9fdCOVh0gGIXbf.jpg",
    backdrop_path: "/qrGtVFxaD8c7et0j3sjYneodmvi.jpg",
    genre_ids: [28, 878, 12],
    vote_average: 7.2,
  },
  {
    id: 573435,
    title: "Bad Boys: Ride or Die",
    original_title: "Bad Boys: Ride or Die",
    poster_path: "/nP6RliHjxsz4irTKsxe8FRhKZYl.jpg",
    backdrop_path: "/gKkl37BQuKTanygYQG1pyYgLVgf.jpg",
    genre_ids: [28, 35, 80],
    vote_average: 7.6,
  },
  {
    id: 519182,
    title: "Despicable Me 4",
    original_title: "Despicable Me 4",
    poster_path: "/wWba3TaojhK7NdycRhoQpsG0FaH.jpg",
    backdrop_path: "/lgkGlzcQ90VPyH2q97nf4nZc24q.jpg",
    genre_ids: [16, 10751, 35, 28],
    vote_average: 7.3,
  },
  {
    id: 1022789,
    title: "Inside Out 2",
    original_title: "Inside Out 2",
    poster_path: "/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
    backdrop_path: "/stKGOmPAgR6t99xchv7j907vVog.jpg",
    genre_ids: [16, 10751, 18, 35],
    vote_average: 7.7,
  },
  {
    id: 533535,
    title: "Deadpool & Wolverine",
    original_title: "Deadpool & Wolverine",
    poster_path: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
    backdrop_path: "/yDHYTfA3R0jFYba16jBB1jv822.jpg",
    genre_ids: [28, 35, 878],
    vote_average: 7.8,
  },
];

/**
 * GET /api/recommendations/:userId
 * Main recommendation handler.
 */
const getRecommendations = async (req, res) => {
  try {
    const { userId } = req.params;

    // Step 1: Pull user's past bookings
    let userBookings = [];

    if (userId && userId !== "guest" && userId !== "null" && userId !== "undefined") {
      if (mongoose.connection.readyState === 1) {
        const isObjectId = mongoose.isValidObjectId(userId);
        const user = await User.findOne({
          $or: [
            { googleId: String(userId) },
            ...(isObjectId ? [{ _id: userId }] : []),
          ],
        });

        const idList = [String(userId)];
        if (user) {
          idList.push(String(user._id));
          idList.push(String(user.googleId));
        }

        userBookings = await Booking.find({
          userId: { $in: Array.from(new Set(idList)) },
        }).sort({ bookedAt: -1 });
      } else {
        userBookings = inMemoryBookings.filter(
          (b) => String(b.userId) === String(userId)
        );
      }
    }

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

      // Ensure every movie has original_title and consistent fields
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
    // PHASE 2: GENRE FREQUENCY PROFILING
    // Count how many times each genre occurs across the user's booking history.
    // E.g. Action: 3, Comedy: 1
    // =========================================================================
    const genreFrequency = {};
    const genreDisplayNames = {}; // maps normalized genre to capitalized original display name
    const bookedMovieIds = new Set();

    userBookings.forEach((b) => {
      if (b.movieId) {
        bookedMovieIds.add(String(b.movieId));
      }

      if (Array.isArray(b.genres)) {
        b.genres.forEach((genre) => {
          const norm = normalizeGenre(genre);
          if (norm) {
            genreFrequency[norm] = (genreFrequency[norm] || 0) + 1;
            if (!genreDisplayNames[norm]) {
              genreDisplayNames[norm] =
                typeof genre === "string" ? genre.trim() : norm;
            }
          }
        });
      }
    });

    console.log(
      `[AI Engine] User ${userId} Genre Profile:`,
      genreFrequency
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

    // Identify user's top genres sorted by frequency
    const topGenres = Object.entries(genreFrequency)
      .sort((a, b) => b[1] - a[1])
      .map(([norm]) => genreDisplayNames[norm]);

    // =========================================================================
    // PHASE 3: CANDIDATE RETRIEVAL
    // Fetch currently-showing movies ("now_playing") from TMDB
    // =========================================================================
    const [nowPlayingPage1, nowPlayingPage2] = await Promise.all([
      fetchFromTMDB("/movie/now_playing?page=1"),
      fetchFromTMDB("/movie/now_playing?page=2"),
    ]);

    let candidateMovies = [...nowPlayingPage1, ...nowPlayingPage2];

    // If TMDB returned empty, fetch popular or fallback
    if (candidateMovies.length === 0) {
      candidateMovies = await fetchFromTMDB("/movie/popular?page=1");
    }
    if (candidateMovies.length === 0) {
      candidateMovies = FALLBACK_MOVIES;
    }

    // Remove duplicates by movie id
    const seenIds = new Set();
    const uniqueCandidates = candidateMovies.filter((m) => {
      if (seenIds.has(m.id)) return false;
      seenIds.add(m.id);
      return true;
    });

    // =========================================================================
    // PHASE 4: CONTENT-BASED SCORING
    // Score each candidate movie by genre overlap weighted by frequency:
    // Score(m) = SUM_{g in m.genres} frequency[g]
    // =========================================================================
    const scoredCandidates = uniqueCandidates.map((movie) => {
      // Resolve genre IDs to genre names
      const movieGenreNames = (movie.genre_ids || [])
        .map((id) => TMDB_GENRE_MAP[id])
        .filter(Boolean);

      let score = 0;
      const matchedGenres = [];

      movieGenreNames.forEach((genre) => {
        const norm = normalizeGenre(genre);
        if (genreFrequency[norm]) {
          score += genreFrequency[norm];
          matchedGenres.push(genre);
        }
      });

      return {
        ...movie,
        original_title: movie.original_title || movie.title,
        computedScore: score,
        matchedGenres,
        resolvedGenres: movieGenreNames,
      };
    });

    // Filter out movies the user already booked (avoid redundant recommendations)
    const unbookedCandidates = scoredCandidates.filter(
      (m) => !bookedMovieIds.has(String(m.id))
    );

    // =========================================================================
    // PHASE 5: RANKING & TOP-N SELECTION
    // Sort descending by score, tie-breaking by vote_average rating
    // =========================================================================
    unbookedCandidates.sort((a, b) => {
      if (b.computedScore !== a.computedScore) {
        return b.computedScore - a.computedScore;
      }
      return (b.vote_average || 0) - (a.vote_average || 0);
    });

    // Select top 5-6 movies that have a positive genre overlap score
    const topRecommendations = unbookedCandidates
      .filter((m) => m.computedScore > 0)
      .slice(0, 6);

    // If no candidate matched any genre, fall back to top rated unbooked movies
    const finalRecommendations =
      topRecommendations.length > 0
        ? topRecommendations
        : unbookedCandidates.slice(0, 6);

    const isRecommended = topRecommendations.length > 0;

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
      genreFrequency,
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

module.exports = {
  getRecommendations,
};
