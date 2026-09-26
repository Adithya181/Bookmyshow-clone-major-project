const express = require("express");
const router = express.Router();
const {
  getRecommendations,
} = require("../controllers/recommendation.controller");

// GET /api/recommendations/:userId — Return recommended movies for that user
router.get("/:userId", getRecommendations);

module.exports = router;
