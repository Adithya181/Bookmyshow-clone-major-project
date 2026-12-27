const localStore = require("../data/localStore");
const { isShowInFuture } = require("../utils/showTimeUtils");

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
      `https://api.themoviedb.org/3/movie/now_playing?api_key=${apiKey}&language=en-US&page=1`,
      { signal: AbortSignal.timeout(3000) }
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
const generateBotResponse = async (
  userPrompt,
  userId = "",
  conversationHistory = []
) => {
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

  // 3. Optional Multi-Turn LLM Integration (Gemini / OpenAI) with automatic rule-based fallback
  const llmResponse = await tryLLMProviders({
    userPrompt,
    conversationHistory,
    allMovies,
    userBookings,
  });
  if (llmResponse && llmResponse.reply) {
    return llmResponse;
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
    engine: "rule-based",
  };
};

/**
 * Summarize upcoming shows (theatres, screen formats, prices, times) for LLM context
 */
const buildShowtimeSummary = () => {
  const now = new Date();
  const futureShows = (localStore.shows || []).filter((s) =>
    isShowInFuture(s.date, s.time, now)
  );

  if (futureShows.length === 0) {
    return "Theatres: PVR Forum Mall (IMAX Laser 2D ₹420, Dolby Atmos ₹280), INOX Garuda Mall (Dolby 7.1 ₹240, Insignia Luxe ₹380), Cinepolis Royal Meenakshi (Macro XE 3D ₹300, Dolby 7.1 ₹220), PVR Superplex Phoenix (4DX 3D ₹450, Dolby Atmos ₹270), Miraj Cinemas (₹210), Gopalan Cinemas (₹190).";
  }

  // Group unique (movieTitle, theatre, screen, price) with sample upcoming times
  const grouped = new Map();
  for (const s of futureShows) {
    const key = `${s.movieTitle}|${s.theatre}|${s.screen}|${s.price}`;
    if (!grouped.has(key)) {
      grouped.set(key, {
        movieTitle: s.movieTitle,
        theatre: s.theatre,
        screen: s.screen,
        price: s.price,
        times: new Set(),
      });
    }
    const entry = grouped.get(key);
    if (entry.times.size < 3) {
      entry.times.add(`${s.date} ${s.time}`);
    }
    if (grouped.size >= 24) break;
  }

  return Array.from(grouped.values())
    .map(
      (g) =>
        `- ${g.movieTitle} @ ${g.theatre} [${g.screen}] ₹${g.price}/seat (${Array.from(
          g.times
        ).join(", ")})`
    )
    .join("\n");
};

/**
 * Build shared system prompt for Gemini & OpenAI
 */
const buildSystemInstruction = (allMovies, userBookings) => {
  const movieList = allMovies
    .slice(0, 20)
    .map(
      (m) =>
        `- ID:${m.id} | "${m.title}" | Genres: ${(m.genres || []).join(", ")} | Rating: ${m.vote_average}/10`
    )
    .join("\n");

  const bookingsText =
    userBookings.length > 0
      ? userBookings
          .slice(0, 5)
          .map((b) => `${b.movieTitle} (${b.theatre}, ${b.date} ${b.time || ""})`)
          .join("; ")
      : "No bookings yet.";

  const showtimeSummary = buildShowtimeSummary();

  return `You are CineBot, a warm, knowledgeable AI movie concierge for BookMyShow Clone.

Available Movies:
${movieList}

Sample Upcoming Showtimes & Ticket Pricing:
${showtimeSummary}

Snacks & Promos:
- Snacks: Salted/Cheese/Caramel Popcorn (₹160–₹330), Cheese/Salsa Nachos (₹190–₹220), Hot Dog (₹200), Cold Coffee (₹150), Movie Buff Combo (₹430).
- Promos: BMS50 (₹50 off min ₹300 tickets), MOVIE20 (20% off tickets up to ₹150), SNACK30 (30% off snacks up to ₹100), WEEKEND100 (₹100 off total ≥ ₹600).

User Booking History: ${bookingsText}

Respond ONLY with valid JSON matching this schema:
{
  "reply": "Concise markdown reply (under 140 words) with cinema emojis and bullet points where helpful. Respect budget, format (IMAX/4DX/Dolby), and seat count constraints.",
  "matchedMovieIds": [number],
  "suggestedPrompts": ["3 short follow-up prompts with emojis"],
  "bookingIntent": null or { "movieId": number, "movieTitle": "string", "seatCount": number, "format": "string", "maxBudget": number|null }
}`;
};

/**
 * Normalize raw LLM JSON output into CineBot's response shape
 */
const parseLLMJsonResponse = (rawText, allMovies, engineName) => {
  if (!rawText || typeof rawText !== "string") return null;

  let parsed = null;
  try {
    const cleaned = rawText
      .trim()
      .replace(/^```json\s*/i, "")
      .replace(/^```\s*/i, "")
      .replace(/```$/i, "")
      .trim();
    parsed = JSON.parse(cleaned);
  } catch (e) {
    // Fallback if model returned plain text instead of JSON
    const matchedMovies = allMovies.filter((m) =>
      rawText.toLowerCase().includes(m.title.toLowerCase())
    );
    return {
      reply: rawText.trim(),
      recommendedMovies:
        matchedMovies.length > 0 ? matchedMovies.slice(0, 4) : allMovies.slice(0, 3),
      suggestedPrompts: [
        "🎟️ How do I select seats?",
        "🍿 Recommend snacks for my movie",
        "🔥 Show other trending movies",
      ],
      bookingIntent: null,
      engine: engineName,
    };
  }

  const reply = String(parsed.reply || "").trim();
  if (!reply) return null;

  const idSet = new Set(
    Array.isArray(parsed.matchedMovieIds)
      ? parsed.matchedMovieIds.map((id) => Number(id))
      : []
  );

  let recommendedMovies = allMovies.filter((m) => idSet.has(Number(m.id)));
  if (recommendedMovies.length === 0) {
    recommendedMovies = allMovies.filter((m) =>
      reply.toLowerCase().includes(m.title.toLowerCase())
    );
  }
  if (recommendedMovies.length === 0) {
    recommendedMovies = allMovies.slice(0, 3);
  }

  const suggestedPrompts =
    Array.isArray(parsed.suggestedPrompts) && parsed.suggestedPrompts.length > 0
      ? parsed.suggestedPrompts.slice(0, 4).map(String)
      : [
          "🎟️ Show IMAX timings",
          "🍿 Add popcorn & combos",
          "🔥 What else is trending?",
        ];

  const bookingIntent =
    parsed.bookingIntent && parsed.bookingIntent.movieId
      ? {
          movieId: Number(parsed.bookingIntent.movieId),
          movieTitle: String(parsed.bookingIntent.movieTitle || ""),
          seatCount: Number(parsed.bookingIntent.seatCount) || 2,
          format: String(parsed.bookingIntent.format || ""),
          maxBudget: parsed.bookingIntent.maxBudget
            ? Number(parsed.bookingIntent.maxBudget)
            : null,
        }
      : null;

  return {
    reply,
    recommendedMovies: recommendedMovies.slice(0, 4),
    suggestedPrompts,
    bookingIntent,
    engine: engineName,
  };
};

/**
 * Call Google Gemini API with multi-turn conversationHistory
 */
const callGeminiAPI = async (
  apiKey,
  userPrompt,
  conversationHistory,
  allMovies,
  userBookings
) => {
  const cleanKey = String(apiKey || "").trim();
  const candidateModels = Array.from(
    new Set(
      [
        process.env.GEMINI_MODEL,
        "gemini-flash-latest",
        "gemini-3-flash-preview",
        "gemini-3.5-flash-lite",
      ].filter(Boolean)
    )
  );
  const systemInstruction = buildSystemInstruction(allMovies, userBookings);

  const historyTurns = (Array.isArray(conversationHistory) ? conversationHistory : [])
    .slice(-8)
    .filter((m) => m && m.content)
    .map((m) => ({
      role: m.role === "assistant" || m.role === "model" ? "model" : "user",
      parts: [{ text: String(m.content) }],
    }));

  const contents = [
    ...historyTurns,
    { role: "user", parts: [{ text: String(userPrompt) }] },
  ];

  let lastStatus = null;
  for (const model of candidateModels) {
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      cleanKey
    )}`;

    const res = await fetch(endpoint, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(20000),
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: systemInstruction }] },
        contents,
        generationConfig: {
          temperature: 0.6,
          responseMimeType: "application/json",
        },
      }),
    });

    if (res.status === 404) {
      lastStatus = 404;
      continue;
    }

    if (!res.ok) {
      throw new Error(`Gemini API returned status ${res.status}`);
    }

    const data = await res.json();
    const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "";
    return parseLLMJsonResponse(rawText, allMovies, "gemini");
  }

  throw new Error(`Gemini API returned status ${lastStatus || 404}`);
};

/**
 * Call OpenAI Chat Completions API with multi-turn conversationHistory
 */
const callOpenAIAPI = async (
  apiKey,
  userPrompt,
  conversationHistory,
  allMovies,
  userBookings
) => {
  const model = process.env.OPENAI_MODEL || "gpt-4o-mini";
  const systemInstruction = buildSystemInstruction(allMovies, userBookings);

  const historyMessages = (Array.isArray(conversationHistory) ? conversationHistory : [])
    .slice(-8)
    .filter((m) => m && m.content)
    .map((m) => ({
      role: m.role === "assistant" ? "assistant" : "user",
      content: String(m.content),
    }));

  const messages = [
    { role: "system", content: systemInstruction },
    ...historyMessages,
    { role: "user", content: String(userPrompt) },
  ];

  const res = await fetch("https://api.openai.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${apiKey}`,
    },
    signal: AbortSignal.timeout(20000),
    body: JSON.stringify({
      model,
      messages,
      temperature: 0.6,
      response_format: { type: "json_object" },
    }),
  });

  if (!res.ok) {
    throw new Error(`OpenAI API returned status ${res.status}`);
  }

  const data = await res.json();
  const rawText = data?.choices?.[0]?.message?.content || "";
  return parseLLMJsonResponse(rawText, allMovies, "openai");
};

/**
 * Try configured LLM providers (Gemini / OpenAI) in priority order, returning null on failure
 */
const tryLLMProviders = async ({
  userPrompt,
  conversationHistory,
  allMovies,
  userBookings,
}) => {
  const geminiKey = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  const openaiKey = process.env.OPENAI_API_KEY;
  const preferred = (process.env.LLM_PROVIDER || "").trim().toLowerCase();

  const providers = [];
  if (preferred === "openai") {
    if (openaiKey) providers.push({ name: "openai", fn: () => callOpenAIAPI(openaiKey, userPrompt, conversationHistory, allMovies, userBookings) });
    if (geminiKey) providers.push({ name: "gemini", fn: () => callGeminiAPI(geminiKey, userPrompt, conversationHistory, allMovies, userBookings) });
  } else {
    if (geminiKey) providers.push({ name: "gemini", fn: () => callGeminiAPI(geminiKey, userPrompt, conversationHistory, allMovies, userBookings) });
    if (openaiKey) providers.push({ name: "openai", fn: () => callOpenAIAPI(openaiKey, userPrompt, conversationHistory, allMovies, userBookings) });
  }

  for (const provider of providers) {
    try {
      const result = await provider.fn();
      if (result && result.reply) {
        return result;
      }
    } catch (err) {
      console.warn(
        `[Chatbot] ${provider.name} call failed, trying fallback:`,
        err.message
      );
    }
  }

  return null;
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

    const botResponse = await generateBotResponse(
      message,
      userId,
      conversationHistory
    );

    return res.status(200).json({
      success: true,
      reply: botResponse.reply,
      recommendedMovies: botResponse.recommendedMovies || [],
      suggestedPrompts: botResponse.suggestedPrompts || [],
      bookingIntent: botResponse.bookingIntent || null,
      engine: botResponse.engine || "rule-based",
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
