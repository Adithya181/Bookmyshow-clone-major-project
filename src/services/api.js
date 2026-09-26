const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || "http://localhost:5001";

/**
 * Consistently retrieves current user identifier:
 * - If logged in: returns googleId or _id or email
 * - If not logged in: generates & persists a stable guest session ID in localStorage
 * This ensures recommendations shift dynamically even for guest testers!
 */
export const getCurrentUserId = () => {
  try {
    const storedUser = localStorage.getItem("user");
    if (storedUser) {
      const user = JSON.parse(storedUser);
      if (user?.googleId) return String(user.googleId);
      if (user?._id) return String(user._id);
      if (user?.email) return String(user.email);
    }
  } catch (e) {
    console.warn("Error parsing user from localStorage:", e);
  }

  let guestId = localStorage.getItem("bms_guest_id");
  if (!guestId) {
    guestId = "guest_" + Math.random().toString(36).substring(2, 9);
    localStorage.setItem("bms_guest_id", guestId);
  }
  return guestId;
};

/**
 * Sync user profile with MongoDB after Google OAuth sign-in
 * @param {Object} userData - { googleId, name, email, preferredGenres }
 */
export const syncUser = async (userData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/users/sync`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(userData),
    });
    if (!response.ok) {
      throw new Error(`User sync failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] syncUser error:", error);
    return null;
  }
};

/**
 * Save a completed ticket booking after payment
 * @param {Object} bookingData - { movieId, movieTitle, genres, theatre, showtime, seats, userId }
 */
export const createBooking = async (bookingData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(bookingData),
    });
    if (!response.ok) {
      throw new Error(`Booking creation failed: ${response.statusText}`);
    }

    // Dispatch global event so Home page instantly knows to refresh recommendations
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("bmsBookingCreated", { detail: bookingData })
      );
    }

    return await response.json();
  } catch (error) {
    console.error("[API] createBooking error:", error);
    throw error;
  }
};

/**
 * Get past bookings for a specific user
 * @param {string} userId - Google ID or MongoDB ID
 */
export const getUserBookings = async (userId) => {
  const resolvedId = userId || getCurrentUserId();
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/bookings/${encodeURIComponent(resolvedId)}?t=${Date.now()}`,
      { cache: "no-store" }
    );
    if (!response.ok) {
      throw new Error(`Fetch bookings failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] getUserBookings error:", error);
    return { success: false, bookings: [] };
  }
};

/**
 * Get AI-powered or trending movie recommendations for a user
 * @param {string} userId - Google ID or MongoDB ID (or persistent guest ID)
 */
export const getRecommendations = async (userId) => {
  const resolvedId = userId || getCurrentUserId();
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/recommendations/${encodeURIComponent(resolvedId)}?t=${Date.now()}`,
      { cache: "no-store" }
    );
    if (!response.ok) {
      throw new Error(`Fetch recommendations failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] getRecommendations error:", error);
    return { success: false, type: "trending", movies: [] };
  }
};

/**
 * Fetch all available food & beverage items for pre-booking
 */
export const getFoodItems = async () => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/food/items?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Fetch food items failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] getFoodItems error:", error);
    return { success: false, items: [] };
  }
};

/**
 * Save a completed food pre-booking order linked to a movie booking
 * @param {Object} orderData - { userId, bookingId, items, totalAmount }
 */
export const createFoodOrder = async (orderData) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/food/orders`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(orderData),
    });
    if (!response.ok) {
      throw new Error(`Food order failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] createFoodOrder error:", error);
    throw error;
  }
};

/**
 * Get past food orders for a user
 * @param {string} userId
 */
export const getUserFoodOrders = async (userId) => {
  const resolvedId = userId || getCurrentUserId();
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/food/orders/${encodeURIComponent(resolvedId)}?t=${Date.now()}`,
      { cache: "no-store" }
    );
    if (!response.ok) {
      throw new Error(`Fetch user food orders failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] getUserFoodOrders error:", error);
    return { success: false, orders: [] };
  }
};

/**
 * Get food order details for a specific booking ID
 * @param {string} bookingId
 */
export const getFoodOrderByBooking = async (bookingId) => {
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/food/orders/booking/${encodeURIComponent(bookingId)}?t=${Date.now()}`,
      { cache: "no-store" }
    );
    if (!response.ok) {
      throw new Error(`Fetch food order by booking failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] getFoodOrderByBooking error:", error);
    return { success: false, order: null };
  }
};

/**
 * Fetch all upcoming shows for a movie
 * @param {string} movieId
 * @param {string} movieTitle
 */
export const getShowsByMovie = async (movieId, movieTitle = "") => {
  try {
    const query = movieTitle ? `?movieTitle=${encodeURIComponent(movieTitle)}` : "";
    const response = await fetch(
      `${BACKEND_URL}/api/shows/${encodeURIComponent(movieId)}${query}`,
      { cache: "no-store" }
    );
    if (!response.ok) {
      throw new Error(`Fetch shows failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] getShowsByMovie error:", error);
    return { success: false, shows: [] };
  }
};

/**
 * Fetch single show detail (including bookedSeats)
 * @param {string} showId
 */
export const getShowDetails = async (showId) => {
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/shows/single/${encodeURIComponent(showId)}?t=${Date.now()}`,
      { cache: "no-store" }
    );
    if (!response.ok) {
      throw new Error(`Fetch show details failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] getShowDetails error:", error);
    return { success: false, show: null };
  }
};

/**
 * Reserve/book seats on a show
 * @param {string} showId
 * @param {Array<string>} seats
 */
export const bookShowSeats = async (showId, seats) => {
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/shows/${encodeURIComponent(showId)}/book-seats`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seats }),
      }
    );
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Seat booking failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] bookShowSeats error:", error);
    throw error;
  }
};

/**
 * Release/unbook seats from a show
 * @param {string} showId
 * @param {Array<string>} seats
 */
export const releaseShowSeats = async (showId, seats) => {
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/shows/${encodeURIComponent(showId)}/release-seats`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ seats }),
      }
    );
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Release seats failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] releaseShowSeats error:", error);
    throw error;
  }
};

/**
 * Cancel/unbook an existing movie booking
 * @param {string} bookingId
 */
export const cancelBooking = async (bookingId) => {
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/bookings/${encodeURIComponent(bookingId)}/cancel`,
      {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
      }
    );
    if (!response.ok) {
      const errData = await response.json().catch(() => ({}));
      throw new Error(errData.message || `Cancellation failed: ${response.statusText}`);
    }

    // Dispatch global event so other pages/components know a booking was cancelled
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("bmsBookingCancelled", { detail: { bookingId } })
      );
    }

    return await response.json();
  } catch (error) {
    console.error("[API] cancelBooking error:", error);
    throw error;
  }
};

/**
 * Check if the user already has an active confirmed booking for this movie
 * @param {string} userId
 * @param {string} movieId
 */
export const checkActiveBooking = async (userId, movieId) => {
  const resolvedId = userId || getCurrentUserId();
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/bookings/check-active?userId=${encodeURIComponent(
        resolvedId
      )}&movieId=${encodeURIComponent(movieId)}&t=${Date.now()}`,
      { cache: "no-store" }
    );
    if (!response.ok) {
      return { success: false, hasActiveBooking: false, booking: null };
    }
    return await response.json();
  } catch (error) {
    console.error("[API] checkActiveBooking error:", error);
    return { success: false, hasActiveBooking: false, booking: null };
  }
};


