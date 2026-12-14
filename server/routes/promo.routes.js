const express = require("express");
const router = express.Router();
const { getPromos, validatePromo } = require("../controllers/promo.controller");

// GET /api/promos — List available promo offers
router.get("/", getPromos);

// POST /api/promos/validate — Validate promo code and calculate discount
router.post("/validate", validatePromo);

module.exports = router;
