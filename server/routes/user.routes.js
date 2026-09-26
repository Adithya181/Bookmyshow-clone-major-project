const express = require("express");
const router = express.Router();
const { syncUser, getUser } = require("../controllers/user.controller");

// POST /api/users/sync — Create or update user after Google OAuth
router.post("/sync", syncUser);

// GET /api/users/:identifier — Retrieve user profile
router.get("/:identifier", getUser);

module.exports = router;
