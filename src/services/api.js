const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || "http://localhost:5000";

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
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/bookings/${encodeURIComponent(userId)}`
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
 * @param {string} userId - Google ID or MongoDB ID (or "guest")
 */
export const getRecommendations = async (userId = "guest") => {
  try {
    const response = await fetch(
      `${BACKEND_URL}/api/recommendations/${encodeURIComponent(userId)}`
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
