const express = require("express");
const router = express.Router();
const {
  seedShows,
  getShowsByMovie,
  getShowDetails,
  bookShowSeats,
  releaseShowSeats,
} = require("../controllers/show.controller");

// Seed shows route
router.post("/seed", seedShows);
router.get("/seed", seedShows);

// Single show details (includes bookedSeats)
router.get("/single/:showId", getShowDetails);

// Book/reserve seats on a show
router.patch("/:showId/book-seats", bookShowSeats);

// Release/unbook seats on a show
router.patch("/:showId/release-seats", releaseShowSeats);

// Get all shows for a movie
router.get("/:movieId", getShowsByMovie);

module.exports = router;
