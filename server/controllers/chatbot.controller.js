const localStore = require("../data/localStore");

/**
 * Standard TMDB Genre Mapping
 */
const TMDB_GENRES = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  35: "Comedy",
  80: "Crime",
  99: "Documentary",
  18: "Drama",
  10751: "Family",
  14: "Fantasy",
  36: "History",
  27: "Horror",
  10402: "Music",
  9648: "Mystery",
  10749: "Romance",
  878: "Science Fiction",
  10770: "TV Movie",
  53: "Thriller",
  10752: "War",
  37: "Western",
};

/**
 * Comprehensive Catalog of Currently Playing & Featured Movies
 */
const CATALOG_MOVIES = [
  {
    id: 533535,
    title: "Deadpool & Wolverine",
    original_title: "Deadpool & Wolverine",
    poster_path: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
    backdrop_path: "/yDHYTfA3R0jFYba16jBB1jv822.jpg",
    genre_ids: [28, 35, 878],
    genres: ["Action", "Comedy", "Science Fiction"],
    vote_average: 7.8,
    overview:
      "A listless Wade Wilson toils away in civilian life with his days as the morally flexible mercenary Deadpool behind him. But when his homeworld faces an existential threat, Wade must reluctantly suit-up again with an even more reluctant Wolverine.",
  },
  {
    id: 693134,
    title: "Dune: Part Two",
    original_title: "Dune: Part Two",
    poster_path: "/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg",
    backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5200bm.jpg",
    genre_ids: [878, 12],
    genres: ["Science Fiction", "Adventure"],
    vote_average: 8.3,
    overview:
      "Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a path of revenge against the conspirators who destroyed his family.",
  },
  {
    id: 1022789,
    title: "Inside Out 2",
    original_title: "Inside Out 2",
    poster_path: "/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
    backdrop_path: "/stKGOmPAgR6t99xchv7j907vVog.jpg",
    genre_ids: [16, 10751, 18, 35],
    genres: ["Animation", "Family", "Comedy", "Drama"],
    vote_average: 7.7,
    overview:
      "Teenager Riley's mind headquarters undergoes a sudden demolition to make room for unexpected new Emotions: Anxiety, Envy, Ennui, and Embarrassment.",
  },
  {
    id: 823464,
    title: "Godzilla x Kong: The New Empire",
    original_title: "Godzilla x Kong: The New Empire",
    poster_path: "/bQ2ywAy0z7ZLW9fdCOVh0gGIXbf.jpg",
    backdrop_path: "/qrGtVFxaD8c7et0j3sjYneodmvi.jpg",
    genre_ids: [28, 878, 12],
    genres: ["Action", "Science Fiction", "Adventure"],
    vote_average: 7.2,
    overview:
      "Following their explosive showdown, Godzilla and Kong must reunite against a colossal undiscovered threat hidden within our world, challenging their very existence.",
  },
  {
    id: 573435,
    title: "Bad Boys: Ride or Die",
    original_title: "Bad Boys: Ride or Die",
    poster_path: "/nP6RliHjxsz4irTKsxe8FRhKZYl.jpg",
    backdrop_path: "/gKkl37BQuKTanygYQG1pyYgLVgf.jpg",
    genre_ids: [28, 35, 80],
    genres: ["Action", "Comedy", "Crime"],
    vote_average: 7.6,
    overview:
      "Miami's favorite Bad Boys are back with their iconic mix of edge-of-your-seat action and outrageous comedy, but this time they're on the run when Captain Howard is framed.",
  },
  {
    id: 519182,
    title: "Despicable Me 4",
    original_title: "Despicable Me 4",
    poster_path: "/wWba3TaojhK7NdycRhoQpsG0FaH.jpg",
    backdrop_path: "/lgkGlzcQ90VPyH2q97nf4nZc24q.jpg",
    genre_ids: [16, 10751, 35],
    genres: ["Animation", "Family", "Comedy"],
    vote_average: 7.3,
    overview:
      "Gru and Lucy and their girls welcome a new member to the family, Gru Jr., who is intent on tormenting his dad. A new nemesis surfaces and forces the family to go on the run.",
  },
  {
    id: 1072790,
    title: "Anyone But You",
    original_title: "Anyone But You",
    poster_path: "/5qHoazZIAwgRiYfENFl3vHGipzb.jpg",
    backdrop_path: "/jXJxMcVWnnFuHNx1ImJ12GC3L92.jpg",
    genre_ids: [10749, 35],
    genres: ["Romance", "Comedy"],
    vote_average: 7.0,
    overview:
      "After an amazing first date, Bea and Ben's fiery attraction turns ice cold — until they find themselves unexpectedly reunited at a destination wedding in Australia.",
  },
  {
    id: 762441,
    title: "A Quiet Place: Day One",
    original_title: "A Quiet Place: Day One",
    poster_path: "/yrpPYK2HgVuCVFlKiANvxne3Dq.jpg",
    backdrop_path: "/2RVcJbWFmICRDsHgRI8Fvh69RsG.jpg",
    genre_ids: [27, 878, 53],
    genres: ["Horror", "Science Fiction", "Thriller"],
    vote_average: 6.9,
    overview:
      "Experience the day the world went quiet in New York City as monstrous extraterrestrial creatures with ultra-sensitive hearing descend upon Earth.",
  },
  {
    id: 1226578,
    title: "Longlegs",
    original_title: "Longlegs",
    poster_path: "/5aj8vVGFwGV2VJhw26ABwhOH3nR.jpg",
    backdrop_path: "/iKaA9X3M3Kq130rQdZ70Rj0iF7O.jpg",
    genre_ids: [27, 9648, 53],
    genres: ["Horror", "Mystery", "Thriller"],
    vote_average: 6.7,
    overview:
      "FBI Agent Lee Harker is assigned to an unsolved serial killer case that takes an unexpected turn, revealing evidence of the occult and a personal connection.",
  },
  {
    id: 746036,
    title: "The Fall Guy",
    original_title: "The Fall Guy",
    poster_path: "/tMefBSflR6PGQLv7WvFPpKLZkyk.jpg",
    backdrop_path: "/H5HGrF2aAms19Ud9O0Xo5Xq0rR.jpg",
    genre_ids: [28, 35, 10749],
    genres: ["Action", "Comedy", "Romance"],
    vote_average: 7.2,
    overview:
      "A battle-scarred stuntman is drafted back into service when the star of his ex-girlfriend's high-budget movie disappears, leading him into a sinister conspiracy.",
  },
  {
    id: 872585,
    title: "Oppenheimer",
    original_title: "Oppenheimer",
    poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
    backdrop_path: "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg",
    genre_ids: [18, 36],
    genres: ["Drama", "History"],
    vote_average: 8.1,
    overview:
      "The story of J. Robert Oppenheimer's role in the development of the atomic bomb during World War II with the Manhattan Project.",
  },
];

/**
 * Fetch live movies from TMDB to supplement catalog if available
 */
const fetchLiveTMDB = async () => {
  const apiKey = process.env.TMDB_API_KEY || "3e0fc37a44e1901689f3c715146fea83";
  try {
    const res = await fetch(
      `https://api.themoviedb.org/3/movie/now_playing?api_key=${apiKey}&language=en-US&page=1`
    );
    if (!res.ok) return [];
    const data = await res.json();
    return (data.results || []).map((m) => ({
      id: m.id,
      title: m.title || m.original_title,
      original_title: m.original_title,
      poster_path: m.poster_path,
      backdrop_path: m.backdrop_path,
      genre_ids: m.genre_ids || [],
      genres: (m.genre_ids || []).map((g) => TMDB_GENRES[g]).filter(Boolean),
      vote_average: m.vote_average,
      overview: m.overview,
    }));
  } catch (err) {
    return [];
  }
};

/**
 * CineBot NLP & Recommendation Intelligence Engine
 */
const generateBotResponse = async (userPrompt, userId = "") => {
  const query = (userPrompt || "").trim().toLowerCase();

  // 1. Gather User Context (Past bookings & genres)
  let userBookings = [];
  let userPreferredGenres = [];
  if (userId) {
    userBookings = (localStore.bookings || []).filter(
      (b) => String(b.userId) === String(userId) && b.status !== "CANCELLED"
    );
    const user = localStore.getUserRecord(userId);
    if (user && Array.isArray(user.preferredGenres)) {
      userPreferredGenres = user.preferredGenres;
    }
  }

  // 2. Fetch or merge movies
  const liveMovies = await fetchLiveTMDB();
  const allMoviesMap = new Map();
  [...CATALOG_MOVIES, ...liveMovies].forEach((m) => {
    if (!allMoviesMap.has(m.id)) {
      allMoviesMap.set(m.id, m);
    }
  });
  const allMovies = Array.from(allMoviesMap.values());

  // 3. Optional Gemini API Integration if key is configured
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  if (geminiKey) {
    try {
      const geminiResponse = await callGeminiAPI(geminiKey, userPrompt, allMovies, userBookings);
      if (geminiResponse && geminiResponse.reply) {
        return geminiResponse;
      }
    } catch (geminiErr) {
      console.warn("[Chatbot] Gemini call error, falling back to built-in NLP engine:", geminiErr.message);
    }
  }

  // 4. Built-in Smart Intent & Genre Resolution Engine
  const cleanQuery = query.replace(/[^\w\s]/gi, " ").replace(/\s+/g, " ").trim();

  // A. GREETINGS & INTRO
  if (
    cleanQuery === "hi" ||
    cleanQuery === "hello" ||
    cleanQuery === "hey" ||
    cleanQuery.includes("who are you") ||
    cleanQuery.includes("hello") ||
    cleanQuery.startsWith("hi ") ||
    cleanQuery.startsWith("help")
  ) {
    const greeting =
      userBookings.length > 0
        ? `Hey there! Welcome back to BookMyShow! 🍿 I'm **CineBot**, and I see you've recently watched **${userBookings[0].movieTitle}**.`
        : "Hey there! I'm **CineBot**, your personal BookMyShow AI movie concierge! 🎬✨";

    return {
      reply: `${greeting}\n\nI can recommend top-rated movies based on your mood, help you check showtimes across premium IMAX & Dolby Atmos theatres, or suggest delicious snacks for your show.\n\nWhat kind of movie are you in the mood for today?`,
      recommendedMovies: allMovies.slice(0, 3),
      suggestedPrompts: [
        "🔥 What's trending right now?",
        "😂 Best comedy movies to laugh",
        "⚡ High-octane action thrillers",
        "🍿 What snacks should I get?",
      ],
    };
  }

  // B. USER BOOKINGS / MY TICKETS
  if (
    query.includes("my booking") ||
    query.includes("booked") ||
    query.includes("my ticket") ||
    query.includes("past booking")
  ) {
    if (userBookings.length > 0) {
      const bookingList = userBookings
        .slice(0, 3)
        .map(
          (b, i) =>
            `${i + 1}. **${b.movieTitle}** at ${b.theatre}\n   📅 ${b.date} • ${b.time} | 🎟️ Seats: ${(b.seats || []).join(", ")} | Status: **Confirmed**`
        )
        .join("\n\n");

      return {
        reply: `Here are your current confirmed bookings! 🎟️\n\n${bookingList}\n\nYou can manage or cancel tickets anytime on the **My Bookings** page. Would you like snack recommendations for your upcoming show?`,
        recommendedMovies: allMovies.filter((m) =>
          userBookings.some((b) => String(b.movieId) === String(m.id))
        ).slice(0, 3),
        suggestedPrompts: [
          "🍿 Recommend snacks for my movie",
          "🎬 Recommend similar movies to watch",
          "📍 Check theatre amenities & IMAX",
        ],
      };
    } else {
      return {
        reply:
          "You don't have any confirmed bookings yet! Let's find you a great movie to watch tonight. What genres or actors do you usually enjoy?",
        recommendedMovies: allMovies.slice(0, 3),
        suggestedPrompts: [
          "🔥 Recommend top movies today",
          "💥 Best action movies",
          "🍿 View snack menu",
        ],
      };
    }
  }

  // C. THEATRES, SHOWTIMES & IMAX
  if (
    query.includes("theatre") ||
    query.includes("theater") ||
    query.includes("imax") ||
    query.includes("showtime") ||
    query.includes("timing") ||
    query.includes("screen") ||
    query.includes("pvr") ||
    query.includes("inox")
  ) {
    return {
      reply: `Here are our top premium multiplex theatre formats in your city! 🏛️🎬\n\n- **PVR: Forum Mall (Koramangala)**: Experience giant-screen **IMAX Laser 2D** (₹420) and **Audi 2 4K Dolby Atmos** (₹280).\n- **INOX: Garuda Mall (MG Road)**: VIP **Insignia Luxe** with plush recliners (₹380) and **Audi 1 Dolby 7.1** (₹240).\n- **PVR Superplex: Phoenix Marketcity**: High-motion sensory **4DX 3D** (₹450) and Dolby Atmos.\n- **Cinepolis: Royal Meenakshi**: Panoramic **Macro XE 3D** with high-gain projection.\n\nAll theatres support instant **M-Tickets** and pre-booked hot food delivered right to your seat!`,
      recommendedMovies: allMovies
        .filter((m) => m.genres.includes("Action") || m.genres.includes("Science Fiction"))
        .slice(0, 3),
      suggestedPrompts: [
        "🎟️ Shows for Deadpool & Wolverine",
        "🌌 Shows for Dune: Part Two",
        "🍿 What snacks are available?",
      ],
    };
  }

  // D. FOOD, SNACKS & BEVERAGES
  if (
    query.includes("food") ||
    query.includes("snack") ||
    query.includes("popcorn") ||
    query.includes("nacho") ||
    query.includes("coke") ||
    query.includes("drink") ||
    query.includes("beverage") ||
    query.includes("combo") ||
    query.includes("eat")
  ) {
    return {
      reply: `Movie night isn't complete without snacks! 🍿🥤 Here are our most popular cinema concessions:\n\n1. **Movie Buff Combo** (₹430) - Large crunchy popcorn tub + 2 chilled fountain Cokes.\n2. **Crispy Nachos with Warm Cheese Dip** (₹190) - Golden tortilla chips with jalapeno salsa.\n3. **Golden Cheese Popcorn** (₹220) - Coated in rich savory cheddar.\n4. **Peri Peri Crinkle Fries** (₹180) - Hot, crispy fries tossed in zesty peri-peri seasoning.\n5. **Choco Lava Molten Cake** (₹140) - Warm decadent dessert.\n\nYou can add any of these during seat checkout with one click!`,
      recommendedMovies: allMovies.slice(0, 3),
      suggestedPrompts: [
        "🎟️ Book a movie now",
        "😂 Recommend a funny movie",
        "🔥 Show all trending movies",
      ],
    };
  }

  // E. MOOD & GENRE INTENT MAPPING
  let matchedGenres = [];
  let moodDescription = "";

  if (
    query.includes("laugh") ||
    query.includes("funny") ||
    query.includes("comedy") ||
    query.includes("humor") ||
    query.includes("fun")
  ) {
    matchedGenres.push("Comedy", "Animation");
    moodDescription = "comedy and lighthearted laughs";
  } else if (
    query.includes("action") ||
    query.includes("fight") ||
    query.includes("adrenaline") ||
    query.includes("superhero") ||
    query.includes("thrill") ||
    query.includes("explosive")
  ) {
    matchedGenres.push("Action", "Thriller", "Adventure");
    moodDescription = "action-packed adrenaline rushes";
  } else if (
    query.includes("love") ||
    query.includes("romance") ||
    query.includes("romantic") ||
    query.includes("date") ||
    query.includes("couple")
  ) {
    matchedGenres.push("Romance", "Comedy");
    moodDescription = "romantic date-night favorites";
  } else if (
    query.includes("scary") ||
    query.includes("horror") ||
    query.includes("spooky") ||
    query.includes("creepy") ||
    query.includes("ghost") ||
    query.includes("haunted")
  ) {
    matchedGenres.push("Horror", "Mystery", "Thriller");
    moodDescription = "spine-chilling horror and suspense";
  } else if (
    query.includes("sci-fi") ||
    query.includes("science fiction") ||
    query.includes("space") ||
    query.includes("alien") ||
    query.includes("futuristic") ||
    query.includes("dune")
  ) {
    matchedGenres.push("Science Fiction", "Adventure");
    moodDescription = "mind-bending sci-fi epics";
  } else if (
    query.includes("family") ||
    query.includes("kid") ||
    query.includes("children") ||
    query.includes("animation") ||
    query.includes("cartoon")
  ) {
    matchedGenres.push("Animation", "Family");
    moodDescription = "fun family and animation adventures";
  } else if (
    query.includes("drama") ||
    query.includes("emotional") ||
    query.includes("history") ||
    query.includes("serious") ||
    query.includes("true story")
  ) {
    matchedGenres.push("Drama", "History");
    moodDescription = "deep, compelling drama & historical cinema";
  }

  // F. SPECIFIC MOVIE NAME LOOKUPS
  for (const m of allMovies) {
    if (query.includes(m.title.toLowerCase()) || query.includes(m.original_title.toLowerCase())) {
      return {
        reply: `Here's everything you need to know about **${m.title}**! 🎬\n\n⭐ **Rating:** ${m.vote_average}/10 • **Genres:** ${m.genres.join(", ")}\n\n📖 **Overview:** ${m.overview}\n\nTickets and showtimes are available across top theatres right now. Click below to pick your seats!`,
        recommendedMovies: [m],
        suggestedPrompts: [
          `🎟️ Book tickets for ${m.title}`,
          "🍿 Recommend snacks for this show",
          "🎬 Show similar movies",
        ],
      };
    }
  }

  // G. GENRE / MOOD MATCHED RESULTS
  if (matchedGenres.length > 0) {
    const scored = allMovies
      .map((m) => {
        let score = 0;
        matchedGenres.forEach((g) => {
          if (m.genres.includes(g)) score += 3;
        });
        score += (m.vote_average || 5) * 0.2;
        return { ...m, score };
      })
      .filter((m) => m.score > 1.5)
      .sort((a, b) => b.score - a.score)
      .slice(0, 4);

    const titleList = scored
      .map((m) => `• **${m.title}** (⭐ ${m.vote_average}/10) - ${m.genres.slice(0, 2).join(", ")}`)
      .join("\n");

    return {
      reply: `Here are the highest-rated recommendations for **${moodDescription}** currently in theatres! 🍿✨\n\n${titleList}\n\nClick on any movie card below to check showtimes and book your seats instantly!`,
      recommendedMovies: scored,
      suggestedPrompts: [
        "🎟️ Check available IMAX times",
        "🍿 Add snacks to my booking",
        "💑 Show romantic options",
        "🔥 Show all trending movies",
      ],
    };
  }

  // H. GENERAL / DEFAULT SMART RECOMMENDATION
  // Fall back to top-rated trending movies, taking user history into account
  let topPicks = [...allMovies].sort((a, b) => (b.vote_average || 0) - (a.vote_average || 0));
  if (userPreferredGenres.length > 0) {
    topPicks = topPicks.sort((a, b) => {
      const aMatch = a.genres.some((g) => userPreferredGenres.includes(g)) ? 1 : 0;
      const bMatch = b.genres.some((g) => userPreferredGenres.includes(g)) ? 1 : 0;
      return bMatch - aMatch;
    });
  }

  return {
    reply: `I'd love to help you find your next movie! 🎬 Here are the top-rated and most popular movies filling theatres today.\n\nTell me what genre you like, your current mood, or which actors you love, and I'll tailor the perfect recommendation for you!`,
    recommendedMovies: topPicks.slice(0, 4),
    suggestedPrompts: [
      "🔥 What's trending right now?",
      "😂 Funny movies to watch with friends",
      "⚡ Fast-paced action thrillers",
      "💑 Romantic movies for date night",
    ],
  };
};

/**
 * Helper to call Gemini 1.5 Flash API when API key is provided
 */
const callGeminiAPI = async (apiKey, userPrompt, allMovies, userBookings) => {
  const movieList = allMovies
    .map((m) => `- ${m.title} (ID: ${m.id}, Genres: ${m.genres.join(", ")}, Rating: ${m.vote_average}/10)`)
    .join("\n");

  const bookingsText =
    userBookings.length > 0
      ? userBookings.map((b) => `${b.movieTitle} (${b.theatre}, ${b.date})`).join("; ")
      : "No bookings yet.";

  const systemInstruction = `You are CineBot, an enthusiastic, knowledgeable AI movie recommendation assistant for BookMyShow.
Your goal is to recommend movies currently in theatres from this exact list:
${movieList}

User Booking History: ${bookingsText}

Guidelines:
1. Be warm, engaging, and film-savvy (use cinema emojis like 🎬, 🍿, ⭐, 🎟️).
2. When recommending movies, explicitly name the titles from the list so the user can book them.
3. Keep responses concise (under 120 words), well-formatted with markdown bullet points.
4. Always invite the user to pick their seats or ask for snack pairings.`;

  const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

  const res = await fetch(endpoint, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      contents: [{ role: "user", parts: [{ text: `${systemInstruction}\n\nUser Question: ${userPrompt}` }] }],
    }),
  });

  if (!res.ok) {
    throw new Error(`Gemini API returned status ${res.status}`);
  }

  const data = await res.json();
  const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";

  // Extract matched movies from rawText
  const matchedMovies = allMovies.filter((m) =>
    rawText.toLowerCase().includes(m.title.toLowerCase())
  );

  return {
    reply: rawText,
    recommendedMovies: matchedMovies.length > 0 ? matchedMovies.slice(0, 4) : allMovies.slice(0, 3),
    suggestedPrompts: [
      "🎟️ How do I select seats?",
      "🍿 Recommend snacks for my movie",
      "🔥 Show other trending movies",
    ],
  };
};

/**
 * POST /api/chatbot/message
 * Main conversational endpoint
 */
const handleChatMessage = async (req, res) => {
  try {
    const { message, userId, conversationHistory } = req.body;

    if (!message || typeof message !== "string") {
      return res.status(400).json({
        success: false,
        message: "A non-empty 'message' string is required.",
      });
    }

    const botResponse = await generateBotResponse(message, userId);

    return res.status(200).json({
      success: true,
      reply: botResponse.reply,
      recommendedMovies: botResponse.recommendedMovies || [],
      suggestedPrompts: botResponse.suggestedPrompts || [],
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    console.error("[Chatbot Error]", error);
    return res.status(500).json({
      success: false,
      message: "An error occurred while generating recommendation.",
      error: error.message,
    });
  }
};

/**
 * GET /api/chatbot/suggestions
 * Starter prompts and quick-topic pills
 */
const getSuggestions = async (req, res) => {
  const suggestions = [
    { label: "🔥 Trending Movies", prompt: "What are the most popular movies trending right now?" },
    { label: "😂 Comedy & Fun", prompt: "Recommend the best funny movies to watch with friends" },
    { label: "⚡ Action Thrillers", prompt: "I want a high-octane action movie with great stunts" },
    { label: "💑 Date Night", prompt: "Recommend romantic movies suitable for a date night" },
    { label: "🍿 Cinema Snacks", prompt: "What are the best food and beverage snacks to order?" },
    { label: "🎟️ IMAX & Theatres", prompt: "Which theatres have IMAX screens and what are the ticket prices?" },
  ];

  return res.status(200).json({
    success: true,
    suggestions,
  });
};

module.exports = {
  handleChatMessage,
  getSuggestions,
};
