const BACKEND_URL =
  process.env.REACT_APP_BACKEND_URL || "http://localhost:5001";

/**
 * Format Date to local YYYY-MM-DD
 */
export const formatLocalDate = (dateObj = new Date()) => {
  const y = dateObj.getFullYear();
  const m = String(dateObj.getMonth() + 1).padStart(2, "0");
  const d = String(dateObj.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
};

/**
 * Parse YYYY-MM-DD + optional showtime ("07:30 PM") into a local Date
 */
export const parseShowDateTime = (dateStr, timeStr = "") => {
  if (!dateStr || typeof dateStr !== "string") return null;
  const dateMatch = dateStr.trim().match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!dateMatch) {
    const parsed = new Date(dateStr);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
  }

  const year = parseInt(dateMatch[1], 10);
  const month = parseInt(dateMatch[2], 10) - 1;
  const day = parseInt(dateMatch[3], 10);

  if (!timeStr || typeof timeStr !== "string" || !timeStr.trim()) {
    return new Date(year, month, day, 23, 59, 59, 999);
  }

  const ampmMatch = timeStr.trim().toUpperCase().match(/^(\d{1,2}):(\d{2})\s*(AM|PM)$/);
  if (ampmMatch) {
    let hours = parseInt(ampmMatch[1], 10);
    const minutes = parseInt(ampmMatch[2], 10);
    const meridiem = ampmMatch[3];
    if (meridiem === "PM" && hours !== 12) hours += 12;
    if (meridiem === "AM" && hours === 12) hours = 0;
    return new Date(year, month, day, hours, minutes, 0, 0);
  }

  return new Date(year, month, day, 23, 59, 59, 999);
};

/**
 * Check whether a showtime is strictly in the future
 */
export const isShowInFuture = (dateStr, timeStr = "") => {
  const dt = parseShowDateTime(dateStr, timeStr);
  if (!dt) return true;
  return dt.getTime() > Date.now();
};

/**
 * Check whether a booking has passed its scheduled showtime
 */
export const isBookingExpired = (booking) => {
  if (!booking || booking.status === "CANCELLED") return false;
  if (booking.isExpired === true || booking.effectiveStatus === "EXPIRED") {
    return true;
  }
  const dt = parseShowDateTime(booking.date, booking.time || booking.showtime);
  if (!dt) return false;
  return dt.getTime() <= Date.now();
};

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
 * Collect user aliases and device booking IDs (scoped ONLY to the current user)
 * from localStorage so personalization & bookings stay isolated per account.
 */
const getCurrentUserAliases = (userId) => {
  const resolvedId = userId || getCurrentUserId();
  const aliases = new Set([String(resolvedId)]);

  if (typeof window !== "undefined") {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      if (storedUser) {
        [storedUser.googleId, storedUser._id, storedUser.email].forEach((id) => {
          if (id) aliases.add(String(id));
        });
      } else {
        const guestId = localStorage.getItem("bms_guest_id");
        if (guestId) aliases.add(String(guestId));
        aliases.add("guest");
        aliases.add("guest_user");
      }
    } catch (e) {
      console.warn("Could not read user aliases:", e);
    }
  }

  return { resolvedId: String(resolvedId), aliases };
};

const filterDeviceBookingsForUser = (deviceBookings = [], aliases = new Set()) => {
  return deviceBookings.filter((b) => {
    if (!b || !b.userId) return false;
    return aliases.has(String(b.userId));
  });
};

const getUserRecommendationContext = (userId) => {
  const { resolvedId, aliases } = getCurrentUserAliases(userId);
  let deviceBookingIds = [];

  if (typeof window !== "undefined") {
    try {
      const deviceBookings = JSON.parse(
        localStorage.getItem("bms_device_bookings") || "[]"
      );
      deviceBookingIds = filterDeviceBookingsForUser(deviceBookings, aliases)
        .map((b) => String(b._id))
        .filter(Boolean);
    } catch (e) {
      console.warn("Could not read device bookings:", e);
    }
  }

  return {
    resolvedId,
    aliases: Array.from(aliases),
    deviceBookingIds,
  };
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
    let enrichedPayload = { ...bookingData };
    if (typeof window !== "undefined") {
      try {
        const storedUser = JSON.parse(localStorage.getItem("user") || "null");
        if (storedUser) {
          enrichedPayload.userEmail =
            enrichedPayload.userEmail || storedUser.email || "";
          enrichedPayload.userName =
            enrichedPayload.userName || storedUser.name || storedUser.given_name || "";
        }
      } catch (e) {}
    }

    const response = await fetch(`${BACKEND_URL}/api/bookings`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(enrichedPayload),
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
  const { resolvedId, aliases } = getCurrentUserAliases(userId);

  let localDeviceBookings = [];
  let deviceBookingIds = [];
  if (typeof window !== "undefined") {
    try {
      const allDeviceBookings = JSON.parse(
        localStorage.getItem("bms_device_bookings") || "[]"
      );
      localDeviceBookings = filterDeviceBookingsForUser(allDeviceBookings, aliases);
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
  const { resolvedId, aliases, deviceBookingIds } =
    getUserRecommendationContext(userId);
  try {
    const query = new URLSearchParams({
      t: String(Date.now()),
      aliases: aliases.join(","),
      ...(deviceBookingIds.length > 0
        ? { deviceIds: deviceBookingIds.join(",") }
        : {}),
    });

    const response = await fetch(
      `${BACKEND_URL}/api/recommendations/${encodeURIComponent(resolvedId)}?${query.toString()}`,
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

    // Also check local device bookings scoped to current user
    if (!activeBooking && typeof window !== "undefined") {
      try {
        const { aliases } = getCurrentUserAliases(resolvedId);
        const deviceBookings = filterDeviceBookingsForUser(
          JSON.parse(localStorage.getItem("bms_device_bookings") || "[]"),
          aliases
        );
        const found = deviceBookings.find(
          (b) =>
            String(b.movieId) === String(movieId) &&
            b.status !== "CANCELLED" &&
            !isBookingExpired(b)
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
    // Fallback to checking local device bookings scoped to current user
    let fallbackBooking = null;
    if (typeof window !== "undefined") {
      try {
        const { aliases } = getCurrentUserAliases(resolvedId);
        const deviceBookings = filterDeviceBookingsForUser(
          JSON.parse(localStorage.getItem("bms_device_bookings") || "[]"),
          aliases
        );
        fallbackBooking =
          deviceBookings.find(
            (b) =>
              String(b.movieId) === String(movieId) &&
              b.status !== "CANCELLED" &&
              !isBookingExpired(b)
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

/**
 * Fallback local seat recommender when offline
 */
const recommendSeatsLocally = (
  bookedSeats = [],
  groupSize = 2,
  companionType = "auto"
) => {
  const mode = String(companionType || "auto").toLowerCase();
  const rowsByMode = {
    family: ["C", "B", "D", "E", "F", "A"],
    friends: ["E", "F", "D", "C", "B", "A"],
    couple: ["E", "F", "D", "C", "B", "A"],
    solo: ["D", "C", "E", "B", "F", "A"],
    auto: ["D", "C", "E", "B", "F", "A"],
  };
  const rows = rowsByMode[mode] || rowsByMode.auto;
  const cols = [5, 4, 6, 3, 7, 2, 8, 1, 9, 10];
  const booked = new Set(bookedSeats);
  const count = Math.min(Math.max(Number(groupSize) || 2, 1), 8);

  for (const row of rows) {
    for (let start = 1; start <= 10 - count + 1; start++) {
      const candidate = [];
      for (let i = 0; i < count; i++) {
        candidate.push(`${row}${start + i}`);
      }
      if (candidate.every((s) => !booked.has(s))) {
        const avgCol = start + (count - 1) / 2;
        if (Math.abs(avgCol - 5.5) <= 2.5 || row === "A" || row === "F") {
          return {
            success: true,
            recommendedSeats: candidate,
            alternateOptions: [],
            groupSize: count,
            companionType: mode,
            isContiguous: true,
            zone: row === "D" || row === "C" ? "Center Prime View" : "Standard Section",
            reason: `Selected contiguous seats in Row ${row} tailored for ${
              mode === "auto" ? "your group" : mode
            }.`,
          };
        }
      }
    }
  }

  const picked = [];
  for (const row of rows) {
    for (const col of cols) {
      const seat = `${row}${col}`;
      if (!booked.has(seat) && picked.length < count) {
        picked.push(seat);
      }
    }
  }
  return {
    success: true,
    recommendedSeats: picked,
    alternateOptions: [],
    groupSize: picked.length,
    companionType: mode,
    isContiguous: false,
    zone: "Best Available",
    reason: "Selected the best remaining seats available for your group.",
  };
};

/**
 * Get AI-recommended optimal seats based on group size, companion context, seat availability, layout & past preferences
 */
export const getSeatRecommendations = async ({
  userId = null,
  showId = "",
  groupSize = 2,
  companionType = "auto",
  bookedSeats = [],
} = {}) => {
  const { resolvedId, aliases, deviceBookingIds } =
    getUserRecommendationContext(userId);
  try {
    const response = await fetch(`${BACKEND_URL}/api/recommendations/seats`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId: resolvedId,
        showId,
        groupSize,
        companionType,
        aliases: aliases.join(","),
        deviceIds: deviceBookingIds,
        bookedSeats,
      }),
    });

    if (!response.ok) {
      throw new Error(`Seat recommendation failed: ${response.statusText}`);
    }

    return await response.json();
  } catch (error) {
    console.warn("[API] getSeatRecommendations fallback:", error);
    return recommendSeatsLocally(bookedSeats, groupSize, companionType);
  }
};

/**
 * Fetch available promo codes / offers
 */
export const getPromoCodes = async () => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/promos?t=${Date.now()}`, {
      cache: "no-store",
    });
    if (!response.ok) {
      throw new Error(`Fetch promos failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.warn("[API] getPromoCodes fallback:", error);
    return {
      success: true,
      promos: [
        {
          code: "BMS50",
          title: "Flat ₹50 Off Tickets",
          description: "Flat ₹50 off on movie tickets (min. ticket value ₹300)",
          target: "tickets",
        },
        {
          code: "MOVIE20",
          title: "20% Off Movie Tickets",
          description: "Get 20% off on ticket subtotal up to ₹150",
          target: "tickets",
        },
        {
          code: "SNACK30",
          title: "30% Off Cinema Snacks",
          description: "Save 30% on F&B pre-booking up to ₹100",
          target: "food",
        },
        {
          code: "WEEKEND100",
          title: "₹100 Off Combo Order",
          description: "Flat ₹100 off on total order of ₹600 or more",
          target: "total",
        },
      ],
    };
  }
};

/**
 * Validate a promo code against ticket and food totals
 */
export const validatePromoCode = async ({
  code,
  ticketAmount = 0,
  foodAmount = 0,
}) => {
  try {
    const response = await fetch(`${BACKEND_URL}/api/promos/validate`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ code, ticketAmount, foodAmount }),
    });
    const data = await response.json().catch(() => ({}));
    if (!response.ok) {
      return {
        success: false,
        valid: false,
        message: data.message || "Invalid promo code.",
      };
    }
    return data;
  } catch (error) {
    console.error("[API] validatePromoCode error:", error);
    return {
      success: false,
      valid: false,
      message: "Unable to validate promo code right now.",
    };
  }
};

/**
 * Fetch verified reviews and review eligibility for a movie
 */
export const getMovieReviews = async (movieId) => {
  const { resolvedId, aliases, deviceBookingIds } =
    getUserRecommendationContext(null);
  try {
    const query = new URLSearchParams({
      userId: resolvedId,
      aliases: aliases.join(","),
      ...(deviceBookingIds.length > 0
        ? { deviceIds: deviceBookingIds.join(",") }
        : {}),
      t: String(Date.now()),
    });
    const response = await fetch(
      `${BACKEND_URL}/api/reviews/${encodeURIComponent(movieId)}?${query.toString()}`,
      { cache: "no-store" }
    );
    if (!response.ok) {
      throw new Error(`Fetch reviews failed: ${response.statusText}`);
    }
    return await response.json();
  } catch (error) {
    console.error("[API] getMovieReviews error:", error);
    return {
      success: false,
      totalReviews: 0,
      averageRating: 0,
      reviews: [],
      canReview: false,
      hasExpiredBooking: false,
      hasAlreadyReviewed: false,
    };
  }
};

/**
 * Submit a verified review for a movie (requires an Expired booking)
 */
export const submitMovieReview = async ({
  movieId,
  movieTitle = "",
  rating,
  comment,
}) => {
  const { resolvedId, aliases, deviceBookingIds } =
    getUserRecommendationContext(null);
  let userName = "";
  if (typeof window !== "undefined") {
    try {
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      userName = storedUser?.name || storedUser?.given_name || "";
    } catch (e) {}
  }

  const response = await fetch(`${BACKEND_URL}/api/reviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      userId: resolvedId,
      userName,
      movieId: String(movieId),
      movieTitle,
      rating,
      comment,
      aliases,
      deviceIds: deviceBookingIds,
    }),
  });

  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.message || "Failed to submit review.");
  }
  return data;
};






