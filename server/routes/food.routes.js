const express = require("express");
const router = express.Router();
const {
  seedFoodItems,
  getFoodItems,
  createFoodOrder,
  getFoodOrdersByUser,
  getFoodOrderByBooking,
} = require("../controllers/food.controller");

// GET /api/food/items — return all available food and beverage items
router.get("/items", getFoodItems);

// POST /api/food/seed — insert/reset sample food items
router.post("/seed", seedFoodItems);

// POST /api/food/orders — save a completed food order
router.post("/orders", createFoodOrder);

// GET /api/food/orders/booking/:bookingId — return food order for a specific booking
router.get("/orders/booking/:bookingId", getFoodOrderByBooking);

// GET /api/food/orders/:userId — return a user's past food orders
router.get("/orders/:userId", getFoodOrdersByUser);

module.exports = router;
