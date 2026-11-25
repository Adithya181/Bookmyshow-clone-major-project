const mongoose = require("mongoose");
const FoodItem = require("../models/FoodItem");
const FoodOrder = require("../models/FoodOrder");

// 14 Sample Food & Beverage Items with reasonable INR pricing and representative images
const SAMPLE_FOOD_ITEMS = [
  {
    name: "Classic Salted Popcorn (Small)",
    category: "Popcorn",
    price: 160,
    imageUrl:
      "https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Golden Cheese Popcorn (Medium)",
    category: "Popcorn",
    price: 220,
    imageUrl:
      "https://images.unsplash.com/photo-1585647347384-2593bc35786b?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Caramel & Cheese Crunch Tub (Large)",
    category: "Popcorn",
    price: 290,
    imageUrl:
      "https://images.unsplash.com/photo-1505686994434-e3cc5abf1330?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Butter Blast Popcorn (Jumbo)",
    category: "Popcorn",
    price: 330,
    imageUrl:
      "https://images.unsplash.com/photo-1572177191856-3cde618dee1f?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Crispy Nachos with Warm Cheese Dip",
    category: "Snacks",
    price: 190,
    imageUrl:
      "https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Loaded Mexican Salsa Nachos",
    category: "Snacks",
    price: 220,
    imageUrl:
      "https://images.unsplash.com/photo-1582169296194-e4d644c48063?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Peri Peri Crinkle Fries",
    category: "Snacks",
    price: 180,
    imageUrl:
      "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Classic Chicken / Veg Hot Dog",
    category: "Snacks",
    price: 200,
    imageUrl:
      "https://images.unsplash.com/photo-1619740455993-9e612b1af08a?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Choco Lava Molten Cake",
    category: "Snacks",
    price: 140,
    imageUrl:
      "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Coca Cola Fountain Drink (500ml)",
    category: "Beverages",
    price: 110,
    imageUrl:
      "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Sprite Chill Drink (500ml)",
    category: "Beverages",
    price: 110,
    imageUrl:
      "https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Iced Hazelnut Cold Coffee",
    category: "Beverages",
    price: 150,
    imageUrl:
      "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Movie Buff Combo (Large Popcorn + 2 Cokes)",
    category: "Combos",
    price: 430,
    imageUrl:
      "https://images.unsplash.com/photo-1585647347483-22b66260dfff?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    name: "Nachos & Soda Duo (Cheese Nachos + Coke)",
    category: "Combos",
    price: 280,
    imageUrl:
      "https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
];

const localStore = require("../data/localStore");

// In-memory fallback stores for offline/local resilience
let inMemoryFoodItems = SAMPLE_FOOD_ITEMS.map((item, index) => ({
  _id: `food_${index + 1}`,
  ...item,
  createdAt: new Date(),
  updatedAt: new Date(),
}));

const inMemoryFoodOrders = localStore.foodOrders;

/**
 * POST /api/food/seed
 * Populates MongoDB with sample food and beverage items
 */
const seedFoodItems = async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      await FoodItem.deleteMany({});
      const createdItems = await FoodItem.insertMany(SAMPLE_FOOD_ITEMS);
      return res.status(200).json({
        success: true,
        message: `Successfully seeded ${createdItems.length} food items into MongoDB`,
        items: createdItems,
      });
    } else {
      inMemoryFoodItems = SAMPLE_FOOD_ITEMS.map((item, index) => ({
        _id: `food_${index + 1}`,
        ...item,
        createdAt: new Date(),
        updatedAt: new Date(),
      }));
      return res.status(200).json({
        success: true,
        message: `Seeded ${inMemoryFoodItems.length} food items (in-memory mode)`,
        items: inMemoryFoodItems,
      });
    }
  } catch (error) {
    console.error("Error seeding food items:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while seeding food items",
      error: error.message,
    });
  }
};

/**
 * GET /api/food/items
 * Retrieve all available food and beverage items
 */
const getFoodItems = async (req, res) => {
  try {
    if (mongoose.connection.readyState === 1) {
      let items = await FoodItem.find({ available: true });

      // Auto-seed if database collection is empty
      if (items.length === 0) {
        items = await FoodItem.insertMany(SAMPLE_FOOD_ITEMS);
        console.log(`[Food Pre-Booking] Auto-seeded ${items.length} initial food items`);
      }

      return res.status(200).json({
        success: true,
        count: items.length,
        items,
      });
    } else {
      return res.status(200).json({
        success: true,
        count: inMemoryFoodItems.length,
        items: inMemoryFoodItems,
      });
    }
  } catch (error) {
    console.error("Error fetching food items:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching food items",
      error: error.message,
    });
  }
};

/**
 * POST /api/food/orders
 * Save a completed food pre-booking order linked to a movie booking
 */
const createFoodOrder = async (req, res) => {
  try {
    const { userId, bookingId, items, totalAmount } = req.body;

    if (!userId || !bookingId || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({
        success: false,
        message: "userId, bookingId, and a non-empty items array are required",
      });
    }

    const calculatedTotal =
      typeof totalAmount === "number"
        ? totalAmount
        : items.reduce((sum, it) => sum + (it.price || 0) * (it.quantity || 1), 0);

    const cleanItems = items.map((it) => ({
      foodItemId: String(it.foodItemId || it._id || ""),
      name: it.name,
      quantity: Number(it.quantity) || 1,
      price: Number(it.price) || 0,
    }));

    if (mongoose.connection.readyState === 1) {
      const foodOrder = await FoodOrder.create({
        userId: String(userId),
        bookingId: String(bookingId),
        items: cleanItems,
        totalAmount: calculatedTotal,
        createdAt: new Date(),
      });

      return res.status(201).json({
        success: true,
        message: "Food order saved successfully",
        foodOrder,
      });
    } else {
      const foodOrder = {
        _id: `food_order_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
        userId: String(userId),
        bookingId: String(bookingId),
        items: cleanItems,
        totalAmount: calculatedTotal,
        createdAt: new Date(),
      };
      inMemoryFoodOrders.unshift(foodOrder);
      localStore.save();

      return res.status(201).json({
        success: true,
        message: "Food order saved (persisted to disk)",
        foodOrder,
      });
    }
  } catch (error) {
    console.error("Error saving food order:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while creating food order",
      error: error.message,
    });
  }
};

/**
 * GET /api/food/orders/:userId
 * Return all food orders placed by a specific user
 */
const getFoodOrdersByUser = async (req, res) => {
  try {
    const { userId } = req.params;

    if (!userId) {
      return res.status(400).json({
        success: false,
        message: "userId parameter is required",
      });
    }

    if (mongoose.connection.readyState === 1) {
      const orders = await FoodOrder.find({ userId: String(userId) }).sort({
        createdAt: -1,
      });

      return res.status(200).json({
        success: true,
        count: orders.length,
        orders,
      });
    } else {
      const orders = inMemoryFoodOrders.filter(
        (o) => String(o.userId) === String(userId)
      );

      return res.status(200).json({
        success: true,
        count: orders.length,
        orders,
      });
    }
  } catch (error) {
    console.error("Error fetching food orders:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while fetching food orders",
      error: error.message,
    });
  }
};

/**
 * GET /api/food/orders/booking/:bookingId
 * Retrieve food order details for a specific booking
 */
const getFoodOrderByBooking = async (req, res) => {
  try {
    const { bookingId } = req.params;

    if (mongoose.connection.readyState === 1) {
      const order = await FoodOrder.findOne({ bookingId: String(bookingId) });
      return res.status(200).json({ success: true, order });
    } else {
      const order =
        inMemoryFoodOrders.find((o) => String(o.bookingId) === String(bookingId)) ||
        null;
      return res.status(200).json({ success: true, order });
    }
  } catch (error) {
    console.error("Error fetching food order by bookingId:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error",
      error: error.message,
    });
  }
};

module.exports = {
  seedFoodItems,
  getFoodItems,
  createFoodOrder,
  getFoodOrdersByUser,
  getFoodOrderByBooking,
  SAMPLE_FOOD_ITEMS,
  inMemoryFoodOrders,
};

