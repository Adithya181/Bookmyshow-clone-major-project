const express = require("express");
const router = express.Router();
const {
  getRecommendations,
  getSeatRecommendations,
} = require("../controllers/recommendation.controller");

// POST /api/recommendations/seats — Return AI seat recommendations for a show & group size
router.post("/seats", getSeatRecommendations);

// GET /api/recommendations/:userId — Return recommended movies for that user
router.get("/:userId", getRecommendations);

module.exports = router;
