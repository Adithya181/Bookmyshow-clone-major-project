const express = require("express");
const router = express.Router();
const {
  handleChatMessage,
  getSuggestions,
} = require("../controllers/chatbot.controller");

// POST /api/chatbot/message — Process conversational queries & return recommendations
router.post("/message", handleChatMessage);

// GET /api/chatbot/suggestions — Return starter question pills
router.get("/suggestions", getSuggestions);

module.exports = router;
