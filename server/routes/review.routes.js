const express = require("express");
const router = express.Router();
const {
  getReviewsByMovie,
  createReview,
} = require("../controllers/review.controller");

// GET /api/reviews/:movieId — Get all verified reviews and user review eligibility
router.get("/:movieId", getReviewsByMovie);

// POST /api/reviews — Submit a verified review (requires an Expired booking)
router.post("/", createReview);

module.exports = router;
