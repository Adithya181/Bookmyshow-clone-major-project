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

    const result = await response.json();
    const savedBooking = result?.booking || bookingData;

    // Persist to local device storage so data is NEVER lost even on logout
    if (typeof window !== "undefined" && savedBooking) {
      try {
        const stored = JSON.parse(
          localStorage.getItem("bms_device_bookings") || "[]"
        );
        const filtered = stored.filter(
          (b) => String(b._id) !== String(savedBooking._id)
        );
        filtered.unshift(savedBooking);
        localStorage.setItem("bms_device_bookings", JSON.stringify(filtered));
      } catch (storageErr) {
        console.warn("Could not save device booking:", storageErr);
      }
    }

    // Dispatch global event so Home page instantly knows to refresh recommendations
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("bmsBookingCreated", { detail: savedBooking })
      );
    }

    return result;
  } catch (error) {
    console.error("[API] createBooking error:", error);
    throw error;
  }
};

/**
 * Get past bookings for a specific user
 * Automatically merges backend account bookings with device bookings so logging out
 * or switching accounts NEVER wipes your booking history!
 * @param {string} userId - Google ID or MongoDB ID
 */
export const getUserBookings = async (userId) => {
  const resolvedId = userId || getCurrentUserId();

  let localDeviceBookings = [];
  let deviceBookingIds = [];
  if (typeof window !== "undefined") {
    try {
      localDeviceBookings = JSON.parse(
        localStorage.getItem("bms_device_bookings") || "[]"
      );
      deviceBookingIds = localDeviceBookings
        .map((b) => String(b._id))
        .filter(Boolean);
    } catch (e) {
      console.warn("Error reading local device bookings:", e);
    }
  }

  try {
    const queryParams = new URLSearchParams({
      t: Date.now(),
      ...(deviceBookingIds.length > 0 ? { deviceIds: deviceBookingIds.join(",") } : {}),
    });

    const response = await fetch(
      `${BACKEND_URL}/api/bookings/${encodeURIComponent(resolvedId)}?${queryParams.toString()}`,
      { cache: "no-store" }
    );
    if (!response.ok) {
      throw new Error(`Fetch bookings failed: ${response.statusText}`);
    }
    const data = await response.json();
    const backendBookings = Array.isArray(data.bookings) ? data.bookings : [];

    // Merge backend bookings with local device bookings to guarantee persistence across logouts
    const backendMap = new Map(backendBookings.map((b) => [String(b._id), b]));
    const merged = [...backendBookings];
    for (const lb of localDeviceBookings) {
      if (!backendMap.has(String(lb._id))) {
        merged.push(lb);
      }
    }
    merged.sort((a, b) => new Date(b.bookedAt || 0) - new Date(a.bookedAt || 0));

    return {
      success: true,
      count: merged.length,
      bookings: merged,
    };
  } catch (error) {
    console.error("[API] getUserBookings error:", error);
    // Graceful offline/fallback: return local device bookings if available
    return {
      success: true,
      count: localDeviceBookings.length,
      bookings: localDeviceBookings,
    };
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

    const result = await response.json();

    // Update local device storage status as well
    if (typeof window !== "undefined") {
      try {
        const stored = JSON.parse(
          localStorage.getItem("bms_device_bookings") || "[]"
        );
        const updated = stored.map((b) =>
          String(b._id) === String(bookingId)
            ? { ...b, status: "CANCELLED", cancelledAt: new Date() }
            : b
        );
        localStorage.setItem("bms_device_bookings", JSON.stringify(updated));
      } catch (storageErr) {
        console.warn("Could not update device booking status:", storageErr);
      }
    }

    // Dispatch global event so other pages/components know a booking was cancelled
    if (typeof window !== "undefined") {
      window.dispatchEvent(
        new CustomEvent("bmsBookingCancelled", { detail: { bookingId } })
      );
    }

    return result;
  } catch (error) {
    console.error("[API] cancelBooking error:", error);
    throw error;
  }
};

/**
 * Check if the user already has an active confirmed booking for this movie
 * Checks backend and local device bookings so disclaimer is preserved across logouts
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

    let activeBooking = null;
    if (response.ok) {
      const data = await response.json();
      if (data && data.hasActiveBooking && data.booking) {
        activeBooking = data.booking;
      }
    }

    // Also check local device bookings in case user logged out or session switched
    if (!activeBooking && typeof window !== "undefined") {
      try {
        const deviceBookings = JSON.parse(
          localStorage.getItem("bms_device_bookings") || "[]"
        );
        const found = deviceBookings.find(
          (b) =>
            String(b.movieId) === String(movieId) &&
            b.status !== "CANCELLED"
        );
        if (found) {
          activeBooking = found;
        }
      } catch (e) {}
    }

    return {
      success: true,
      hasActiveBooking: Boolean(activeBooking),
      booking: activeBooking || null,
    };
  } catch (error) {
    console.error("[API] checkActiveBooking error:", error);
    // Fallback to checking local device bookings
    let fallbackBooking = null;
    if (typeof window !== "undefined") {
      try {
        const deviceBookings = JSON.parse(
          localStorage.getItem("bms_device_bookings") || "[]"
        );
        fallbackBooking =
          deviceBookings.find(
            (b) =>
              String(b.movieId) === String(movieId) &&
              b.status !== "CANCELLED"
          ) || null;
      } catch (e) {}
    }
    return {
      success: true,
      hasActiveBooking: Boolean(fallbackBooking),
      booking: fallbackBooking,
    };
  }
};

/**
 * Send a message to CineBot AI Chatbot for movie recommendations and booking advice
 * @param {string} message - User query or prompt
 * @param {Array} conversationHistory - Prior messages in the current session
 * @param {string} userId - Optional user ID for personalized history
 */
export const sendChatMessage = async (
  message,
  conversationHistory = [],
  userId = null
) => {
  const resolvedId = userId || getCurrentUserId();
  try {
    const response = await fetch(`${BACKEND_URL}/api/chatbot/message`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        message,
        userId: resolvedId,
        conversationHistory,
      }),
    });

    if (!response.ok) {
      throw new Error(`Chatbot error: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.error("[API] sendChatMessage error:", error);
    // Graceful offline fallback
    return {
      success: true,
      reply:
        "I'm here to help with your movie choices! 🎬 You can explore top-rated action hits like **Deadpool & Wolverine**, sci-fi epics like **Dune: Part Two**, or family fun with **Inside Out 2**. Click on any movie card to book seats directly!",
      recommendedMovies: [
        {
          id: 533535,
          title: "Deadpool & Wolverine",
          poster_path: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
          vote_average: 7.8,
          genres: ["Action", "Comedy", "Science Fiction"],
          overview: "Wade Wilson teams up with a reluctant Wolverine to save his homeworld.",
        },
        {
          id: 693134,
          title: "Dune: Part Two",
          poster_path: "/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg",
          vote_average: 8.3,
          genres: ["Science Fiction", "Adventure"],
          overview: "Paul Atreides unites with the Fremen on a path of revenge.",
        },
        {
          id: 1022789,
          title: "Inside Out 2",
          poster_path: "/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
          vote_average: 7.7,
          genres: ["Animation", "Family", "Comedy"],
          overview: "Riley enters high school as new emotions take over headquarters.",
        },
      ],
      suggestedPrompts: [
        "🔥 What's trending right now?",
        "😂 Best comedy movies",
        "🍿 What snacks should I get?",
      ],
    };
  }
};

/**
 * Fetch starter suggestions for the Chatbot
 */
export const getChatbotSuggestions = async () => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/chatbot/suggestions`, {
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error("Failed to fetch suggestions");
    }
    return await response.json();
  } catch (error) {
    console.warn("[API] getChatbotSuggestions warning:", error);
    return {
      success: true,
      suggestions: [
        { label: "🔥 Trending Movies", prompt: "What are the most popular movies trending right now?" },
        { label: "😂 Comedy & Fun", prompt: "Recommend the best funny movies to watch with friends" },
        { label: "⚡ Action Thrillers", prompt: "I want a high-octane action movie with great stunts" },
        { label: "💑 Date Night", prompt: "Recommend romantic movies suitable for a date night" },
        { label: "🍿 Cinema Snacks", prompt: "What are the best food and beverage snacks to order?" },
        { label: "🎟️ IMAX & Theatres", prompt: "Which theatres have IMAX screens and what are the ticket prices?" },
      ],
    };
  }
};





