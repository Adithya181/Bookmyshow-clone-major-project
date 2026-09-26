const mongoose = require("mongoose");

const foodOrderItemSchema = new mongoose.Schema(
  {
    foodItemId: {
      type: String,
      default: "",
    },
    name: {
      type: String,
      required: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 1,
    },
    price: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false }
);

const foodOrderSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
      index: true,
    },
    bookingId: {
      type: String,
      required: true,
      index: true,
    },
    items: {
      type: [foodOrderItemSchema],
      required: true,
      validate: [
        (val) => val.length > 0,
        "Food order must contain at least one item",
      ],
    },
    totalAmount: {
      type: Number,
      required: true,
      min: 0,
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model("FoodOrder", foodOrderSchema);
