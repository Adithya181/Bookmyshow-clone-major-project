const fs = require("fs");
const path = require("path");

const DATA_DIR = path.join(__dirname);
const DB_FILE = path.join(DATA_DIR, "local_db.json");

// In-memory runtime state
let shows = [];
let bookings = [];
let foodOrders = [];
let reviews = [];
let users = new Map();

/**
 * Initialize and load database from disk
 */
const init = () => {
  try {
    if (!fs.existsSync(DATA_DIR)) {
      fs.mkdirSync(DATA_DIR, { recursive: true });
    }

    if (fs.existsSync(DB_FILE)) {
      const raw = fs.readFileSync(DB_FILE, "utf-8");
      if (raw.trim()) {
        const parsed = JSON.parse(raw);
        shows = Array.isArray(parsed.shows) ? parsed.shows : [];
        bookings = Array.isArray(parsed.bookings) ? parsed.bookings : [];
        foodOrders = Array.isArray(parsed.foodOrders) ? parsed.foodOrders : [];
        reviews = Array.isArray(parsed.reviews) ? parsed.reviews : [];
        if (Array.isArray(parsed.users)) {
          users = new Map(parsed.users.map((u) => [String(u.googleId || u._id || u.email), u]));
        }
        console.log(
          `[LocalStore] Loaded ${shows.length} shows, ${bookings.length} bookings, ${users.size} users from disk.`
        );
        return;
      }
    }

    // Write empty initial file if missing
    save();
  } catch (err) {
    console.error("[LocalStore] Error reading local_db.json, initializing fresh store:", err.message);
    shows = [];
    bookings = [];
    foodOrders = [];
    reviews = [];
    users = new Map();
  }
};

/**
 * Persist current state to disk
 */
const save = () => {
  try {
    const data = {
      shows,
      bookings,
      foodOrders,
      reviews,
      users: Array.from(users.values()),
      lastUpdated: new Date().toISOString(),
    };
    fs.writeFileSync(DB_FILE, JSON.stringify(data, null, 2), "utf-8");
  } catch (err) {
    console.error("[LocalStore] Error writing to local_db.json:", err.message);
  }
};

// Initial load on module require
init();

module.exports = {
  // Direct state access
  get shows() {
    return shows;
  },
  set shows(newShows) {
    shows = newShows;
    save();
  },

  get bookings() {
    return bookings;
  },
  set bookings(newBookings) {
    bookings = newBookings;
    save();
  },

  get foodOrders() {
    return foodOrders;
  },
  set foodOrders(newOrders) {
    foodOrders = newOrders;
    save();
  },

  get reviews() {
    return reviews;
  },
  set reviews(newReviews) {
    reviews = newReviews;
    save();
  },

  get users() {
    return users;
  },

  // Save hook
  save,
  init,

  // Helper show methods
  getShowById: (showId) => {
    return shows.find((s) => String(s._id) === String(showId));
  },

  addOrUpdateShow: (show) => {
    const idx = shows.findIndex((s) => String(s._id) === String(show._id));
    if (idx >= 0) {
      shows[idx] = { ...shows[idx], ...show };
    } else {
      shows.push(show);
    }
    save();
  },

  // Helper booking methods
  addBooking: (booking) => {
    bookings.unshift(booking);
    save();
    return booking;
  },

  findBookingById: (bookingId) => {
    return bookings.find((b) => String(b._id) === String(bookingId));
  },

  updateBooking: (bookingId, patch) => {
    const idx = bookings.findIndex((b) => String(b._id) === String(bookingId));
    if (idx >= 0) {
      bookings[idx] = { ...bookings[idx], ...patch };
      save();
      return bookings[idx];
    }
    return null;
  },

  // Helper user methods
  saveUserRecord: (user) => {
    const key = String(user.googleId || user._id || user.email);
    users.set(key, user);
    save();
    return user;
  },

  getUserRecord: (identifier) => {
    const key = String(identifier);
    if (users.has(key)) return users.get(key);
    for (const u of users.values()) {
      if (
        String(u.googleId) === key ||
        String(u._id) === key ||
        String(u.email) === key
      ) {
        return u;
      }
    }
    return null;
  },

  // Helper review methods
  getReviewsByMovie: (movieId) => {
    return reviews
      .filter((r) => String(r.movieId) === String(movieId))
      .sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
  },

  addReview: (review) => {
    reviews.unshift(review);
    save();
    return review;
  },
};
