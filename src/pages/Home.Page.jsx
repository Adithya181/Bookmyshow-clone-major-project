import React, { useEffect, useState } from "react";
import axios from "axios";
import { getRecommendations, getCurrentUserId } from "../services/api";

// HOC
import DefaultlayoutHoc from "../layout/Default.layout";

// Components
import EntertainmentCardSlider from "../components/Entertainment/EntertainmentCard.Component";
import HeroCarousel from "../components/HeroCarousel/HeroCarousel.Component";
import PosterSlider from "../components/PosterSlider/PosterSlider.Component";

const LANGUAGE_TABS = [
  { code: "te|hi|ta|kn|ml", label: "All Indian Cinema" },
  { code: "te", label: "Telugu (తెలుగు)" },
  { code: "hi", label: "Hindi (हिन्दी)" },
  { code: "ta", label: "Tamil (தமிழ்)" },
  { code: "kn", label: "Kannada (ಕನ್ನಡ)" },
  { code: "ml", label: "Malayalam (മലയാളം)" },
  { code: "en", label: "English" },
];

const FALLBACK_CATALOG = [
  { id: 533535, title: "Deadpool & Wolverine", original_title: "Deadpool & Wolverine", poster_path: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg", backdrop_path: "/yDHYTfA3R0jFYba16jBB1jv822.jpg", vote_average: 7.8 },
  { id: 693134, title: "Dune: Part Two", original_title: "Dune: Part Two", poster_path: "/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg", backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5200bm.jpg", vote_average: 8.3 },
  { id: 1022789, title: "Inside Out 2", original_title: "Inside Out 2", poster_path: "/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg", backdrop_path: "/stKGOmPAgR6t99xchv7j907vVog.jpg", vote_average: 7.7 },
  { id: 823464, title: "Godzilla x Kong: The New Empire", original_title: "Godzilla x Kong: The New Empire", poster_path: "/bQ2ywAy0z7ZLW9fdCOVh0gGIXbf.jpg", backdrop_path: "/qrGtVFxaD8c7et0j3sjYneodmvi.jpg", vote_average: 7.2 },
  { id: 573435, title: "Bad Boys: Ride or Die", original_title: "Bad Boys: Ride or Die", poster_path: "/nP6RliHjxsz4irTKsxe8FRhKZYl.jpg", backdrop_path: "/gKkl37BQuKTanygYQG1pyYgLVgf.jpg", vote_average: 7.6 },
  { id: 519182, title: "Despicable Me 4", original_title: "Despicable Me 4", poster_path: "/wWba3TaojhK7NdycRhoQpsG0FaH.jpg", backdrop_path: "/lgkGlzcQ90VPyH2q97nf4nZc24q.jpg", vote_average: 7.3 },
  { id: 872585, title: "Oppenheimer", original_title: "Oppenheimer", poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg", backdrop_path: "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg", vote_average: 8.1 },
  { id: 762441, title: "A Quiet Place: Day One", original_title: "A Quiet Place: Day One", poster_path: "/yrpPYK2HgVuCVFlKiANvxne3Dq.jpg", backdrop_path: "/2RVcJbWFmICRDsHgRI8Fvh69RsG.jpg", vote_average: 6.9 },
];

const FALLBACK_REGIONAL_MOVIES = {
  te: [
    { id: 579974, title: "RRR", original_title: "RRR", poster_path: "/u0XUBNQjrO62yY3n5p0v53s8y3L.jpg", backdrop_path: "/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg", original_language: "te", vote_average: 7.8 },
    { id: 801688, title: "Kalki 2898 AD", original_title: "Kalki 2898 AD", poster_path: "/rstcAnbeh4KS6W6c0s6h9G59i3k.jpg", backdrop_path: "/b3JtLWrdi33N5G9w0T8v8M98S6o.jpg", original_language: "te", vote_average: 7.5 },
    { id: 845781, title: "Salaar: Part 1 – Ceasefire", original_title: "Salaar: Part 1 – Ceasefire", poster_path: "/n3fJ2oY6W5o2p8N9z1V4q8q7x2E.jpg", backdrop_path: "/p1o2y3W4z5V6q7x8E9n3fJ2oY6W.jpg", original_language: "te", vote_average: 7.2 },
    { id: 690957, title: "Pushpa: The Rise", original_title: "Pushpa: The Rise", poster_path: "/r1x8P6v7h9c4J2m5n8q0p3w6x9y.jpg", backdrop_path: "/r1x8P6v7h9c4J2m5n8q0p3w6x9y.jpg", original_language: "te", vote_average: 7.4 },
    { id: 350312, title: "Baahubali 2: The Conclusion", original_title: "Baahubali 2: The Conclusion", poster_path: "/21sC2assImQIYCEDA84Qh9d1RsK.jpg", backdrop_path: "/21sC2assImQIYCEDA84Qh9d1RsK.jpg", original_language: "te", vote_average: 8.1 },
    { id: 1034541, title: "Devara: Part 1", original_title: "Devara: Part 1", poster_path: "/l7w2o3W4z5V6q7x8E9n3fJ2oY6W.jpg", backdrop_path: "/l7w2o3W4z5V6q7x8E9n3fJ2oY6W.jpg", original_language: "te", vote_average: 7.0 },
  ],
  hi: [
    { id: 872906, title: "Jawan", original_title: "Jawan", poster_path: "/jFt1gS4BGHlK8xt76Y81Alp4dbt.jpg", backdrop_path: "/ctMserH8g2SeOAnCw5gFjdQF8mo.jpg", original_language: "hi", vote_average: 7.3 },
    { id: 864692, title: "Pathaan", original_title: "Pathaan", poster_path: "/arf00BkwvXo0CFKbaD9OpqdE4Nu.jpg", backdrop_path: "/xDMIl84Qo5Tsu62c9DGWhmPI67A.jpg", original_language: "hi", vote_average: 6.8 },
    { id: 781732, title: "Animal", original_title: "Animal", poster_path: "/hr9rjR3J0xBBKmlJ4n3gHId9ccx.jpg", backdrop_path: "/hr9rjR3J0xBBKmlJ4n3gHId9ccx.jpg", original_language: "hi", vote_average: 7.1 },
    { id: 1143019, title: "12th Fail", original_title: "12th Fail", poster_path: "/eebUPRI4Z5e1Z7Hev4JZtrcWEpo.jpg", backdrop_path: "/eebUPRI4Z5e1Z7Hev4JZtrcWEpo.jpg", original_language: "hi", vote_average: 8.6 },
    { id: 1155059, title: "Stree 2", original_title: "Stree 2", poster_path: "/nf5A3R4h5g6h7j8k9l0m1n2o3p4.jpg", backdrop_path: "/nf5A3R4h5g6h7j8k9l0m1n2o3p4.jpg", original_language: "hi", vote_average: 7.4 },
    { id: 20453, title: "3 Idiots", original_title: "3 Idiots", poster_path: "/66A9MqXOyVFCssoloscw79z8Tew.jpg", backdrop_path: "/66A9MqXOyVFCssoloscw79z8Tew.jpg", original_language: "hi", vote_average: 8.0 },
  ],
  ta: [
    { id: 949229, title: "Leo", original_title: "Leo", poster_path: "/pD6sL4vntUJS013s8v2e5t6y7u8.jpg", backdrop_path: "/pD6sL4vntUJS013s8v2e5t6y7u8.jpg", original_language: "ta", vote_average: 7.4 },
    { id: 718930, title: "Vikram", original_title: "Vikram", poster_path: "/774yy1WYwB4Q5r6t7y8u9i0o1p2.jpg", backdrop_path: "/774yy1WYwB4Q5r6t7y8u9i0o1p2.jpg", original_language: "ta", vote_average: 7.9 },
    { id: 945961, title: "Jailer", original_title: "Jailer", poster_path: "/pTmMxAH1Y6v2e5t6y7u8i9o0p1q.jpg", backdrop_path: "/pTmMxAH1Y6v2e5t6y7u8i9o0p1q.jpg", original_language: "ta", vote_average: 7.3 },
    { id: 733022, title: "Ponniyin Selvan: Part I", original_title: "Ponniyin Selvan: Part I", poster_path: "/z2w3e4r5t6y7u8i9o0p1a2s3d4f.jpg", backdrop_path: "/z2w3e4r5t6y7u8i9o0p1a2s3d4f.jpg", original_language: "ta", vote_average: 7.5 },
  ],
  kn: [
    { id: 587412, title: "K.G.F: Chapter 2", original_title: "K.G.F: Chapter 2", poster_path: "/khNVyg28a1d3r4t5y6u7i8o9p0q.jpg", backdrop_path: "/khNVyg28a1d3r4t5y6u7i8o9p0q.jpg", original_language: "kn", vote_average: 7.7 },
    { id: 980026, title: "Kantara", original_title: "Kantara", poster_path: "/j1k2l3m4n5o6p7q8r9s0t1u2v3w.jpg", backdrop_path: "/j1k2l3m4n5o6p7q8r9s0t1u2v3w.jpg", original_language: "kn", vote_average: 8.1 },
    { id: 783461, title: "777 Charlie", original_title: "777 Charlie", poster_path: "/a1b2c3d4e5f6g7h8i9j0k1l2m3n.jpg", backdrop_path: "/a1b2c3d4e5f6g7h8i9j0k1l2m3n.jpg", original_language: "kn", vote_average: 8.3 },
  ],
  ml: [
    { id: 1172844, title: "Manjummel Boys", original_title: "Manjummel Boys", poster_path: "/m1n2o3p4q5r6s7t8u9v0w1x2y3z.jpg", backdrop_path: "/m1n2o3p4q5r6s7t8u9v0w1x2y3z.jpg", original_language: "ml", vote_average: 8.2 },
    { id: 1193637, title: "Aavesham", original_title: "Aavesham", poster_path: "/b1c2d3e4f5g6h7i8j9k0l1m2n3o.jpg", backdrop_path: "/b1c2d3e4f5g6h7i8j9k0l1m2n3o.jpg", original_language: "ml", vote_average: 8.0 },
    { id: 1219498, title: "Premalu", original_title: "Premalu", poster_path: "/c1d2e3f4g5h6i7j8k9l0m1n2o3p.jpg", backdrop_path: "/c1d2e3f4g5h6i7j8k9l0m1n2o3p.jpg", original_language: "ml", vote_average: 7.9 },
  ],
  en: FALLBACK_CATALOG,
};

const getFallbackByLanguage = (langCode) => {
  if (langCode === "te|hi|ta|kn|ml") {
    return [
      ...FALLBACK_REGIONAL_MOVIES.te.slice(0, 2),
      ...FALLBACK_REGIONAL_MOVIES.hi.slice(0, 2),
      ...FALLBACK_REGIONAL_MOVIES.ta.slice(0, 2),
      ...FALLBACK_REGIONAL_MOVIES.kn.slice(0, 1),
      ...FALLBACK_REGIONAL_MOVIES.ml.slice(0, 1),
    ];
  }
  return FALLBACK_REGIONAL_MOVIES[langCode] || FALLBACK_CATALOG;
};

const HomePage = () => {
  const [recommendedMovies, setrecommendedMovies] = useState(FALLBACK_CATALOG);
  const [premierMovies, setpremierMovies] = useState([...FALLBACK_CATALOG].reverse());
  const [onlineStreamEvents, setonlineStreamEvents] = useState(FALLBACK_CATALOG);
  const [teluguMovies, setTeluguMovies] = useState(FALLBACK_REGIONAL_MOVIES.te);
  const [hindiMovies, setHindiMovies] = useState(FALLBACK_REGIONAL_MOVIES.hi);
  const [languageMovies, setLanguageMovies] = useState(getFallbackByLanguage("te|hi|ta|kn|ml"));
  const [selectedLanguage, setSelectedLanguage] = useState("te|hi|ta|kn|ml");

  // AI-Powered Recommendation States
  const [aiRecommendations, setAiRecommendations] = useState([]);
  const [recommendationType, setRecommendationType] = useState("trending");
  const [userTopGenres, setUserTopGenres] = useState([]);
  const [isUserLoggedIn, setIsUserLoggedIn] = useState(false);

  useEffect(() => {
    const fetchAIRecommendations = async () => {
      try {
        const storedUser = localStorage.getItem("user");
        const user = storedUser ? JSON.parse(storedUser) : null;
        const loggedIn = !!user;
        setIsUserLoggedIn(loggedIn);

        const userId = getCurrentUserId();
        const result = await getRecommendations(userId);

        if (result && result.movies && result.movies.length > 0) {
          setAiRecommendations(result.movies);
          setRecommendationType(
            result.type || (result.isColdStart ? "trending" : "recommended")
          );
          if (result.userTopGenres) {
            setUserTopGenres(result.userTopGenres);
          }
        }
      } catch (err) {
        console.error("Failed to load AI recommendations:", err);
      }
    };

    fetchAIRecommendations();

    // Auto re-fetch whenever a new booking is confirmed or when user returns to tab
    window.addEventListener("bmsBookingCreated", fetchAIRecommendations);
    window.addEventListener("focus", fetchAIRecommendations);

    return () => {
      window.removeEventListener("bmsBookingCreated", fetchAIRecommendations);
      window.removeEventListener("focus", fetchAIRecommendations);
    };
  }, []);

  useEffect(() => {
    const requestTopRatedMovies = async () => {
      try {
        const getTopRatedMovies = await axios.get("/movie/top_rated");
        setrecommendedMovies(getTopRatedMovies.data.results || FALLBACK_CATALOG);
      } catch (err) {
        console.warn("Top rated movies fetch warning, using fallback:", err.message);
        setrecommendedMovies(FALLBACK_CATALOG);
      }
    };
    requestTopRatedMovies();
  }, []);

  useEffect(() => {
    const requestPopularMovies = async () => {
      try {
        const getPopularMovies = await axios.get("/movie/popular");
        setpremierMovies(getPopularMovies.data.results || FALLBACK_CATALOG);
      } catch (err) {
        console.warn("Popular movies fetch warning, using fallback:", err.message);
        setpremierMovies([...FALLBACK_CATALOG].reverse());
      }
    };
    requestPopularMovies();
  }, []);

  useEffect(() => {
    const requestUpcomingMovies = async () => {
      try {
        const getUpcomingMovies = await axios.get("/movie/upcoming");
        setonlineStreamEvents(getUpcomingMovies.data.results || FALLBACK_CATALOG);
      } catch (err) {
        console.warn("Upcoming movies fetch warning, using fallback:", err.message);
        setonlineStreamEvents(FALLBACK_CATALOG);
      }
    };
    requestUpcomingMovies();
  }, []);

  useEffect(() => {
    const fetchRegionalMovies = async () => {
      try {
        const [teluguRes, hindiRes] = await Promise.all([
          axios.get("/discover/movie", {
            params: {
              with_original_language: "te",
              sort_by: "popularity.desc",
              "vote_count.gte": 5,
              page: 1,
            },
          }),
          axios.get("/discover/movie", {
            params: {
              with_original_language: "hi",
              sort_by: "popularity.desc",
              "vote_count.gte": 10,
              page: 1,
            },
          }),
        ]);
        const teResults = teluguRes.data?.results || [];
        const hiResults = hindiRes.data?.results || [];
        if (teResults.length > 0) setTeluguMovies(teResults);
        if (hiResults.length > 0) setHindiMovies(hiResults);
      } catch (err) {
        console.warn("Regional movie fetch warning, using fallback:", err.message);
        setTeluguMovies(FALLBACK_REGIONAL_MOVIES.te);
        setHindiMovies(FALLBACK_REGIONAL_MOVIES.hi);
      }
    };
    fetchRegionalMovies();
  }, []);

  useEffect(() => {
    const fetchByLanguage = async () => {
      try {
        const res = await axios.get("/discover/movie", {
          params: {
            with_original_language: selectedLanguage,
            sort_by: "popularity.desc",
            "vote_count.gte": 5,
            page: 1,
          },
        });
        const results = res.data?.results || [];
        setLanguageMovies(
          results.length > 0 ? results : getFallbackByLanguage(selectedLanguage)
        );
      } catch (err) {
        console.warn("Language filter fetch warning, using fallback:", err.message);
        setLanguageMovies(getFallbackByLanguage(selectedLanguage));
      }
    };
    fetchByLanguage();
  }, [selectedLanguage]);

  return (
    <>
      <HeroCarousel />

      {/* AI-Powered Recommendations Section */}
      {aiRecommendations.length > 0 && (
        <div className="container mx-auto px-4 md:px-12 my-8">
          <div className="flex items-center gap-2 mb-1 sm:ml-3">
            <span className="bg-red-600 text-white text-xs font-bold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
              {recommendationType === "recommended" ? "AI Recommended" : "Trending"}
            </span>
          </div>
          <PosterSlider
            title={
              recommendationType === "recommended"
                ? "Recommended For You"
                : "Trending Movies"
            }
            subtitle={
              recommendationType === "recommended"
                ? `Dynamic AI recommendations based on your latest bookings${
                    userTopGenres.length > 0
                      ? ` (${userTopGenres.join(", ")})`
                      : ""
                  }`
                : isUserLoggedIn
                ? "Trending right now — Book tickets to get personalized AI recommendations"
                : "Trending right now — Sign in with Google to get personalized AI recommendations"
            }
            posters={aiRecommendations}
            isDark={false}
          />
        </div>
      )}

      <div className="container mx-auto px-4 md:px-12 my-8">
        <h1 className="text-2xl font-bold text-gray-800 sm:ml-3 my-3">
          The Best of Entertainment
        </h1>
        <EntertainmentCardSlider />
      </div>


      <div className="container mx-auto px-4 md:px-12 my-8">
        <PosterSlider
          title="Top Rated Movies"
          subtitle="Critically acclaimed movies & all-time fan favorites"
          posters={recommendedMovies}
          isDark={false}
        />
      </div>

      {/* Telugu Blockbusters */}
      {teluguMovies.length > 0 && (
        <div className="container mx-auto px-4 md:px-12 my-8">
          <PosterSlider
            title="Telugu Blockbusters"
            subtitle="Popular Telugu cinema & Tollywood hits"
            posters={teluguMovies}
            isDark={false}
          />
        </div>
      )}

      {/* Hindi & Bollywood Hits */}
      {hindiMovies.length > 0 && (
        <div className="container mx-auto px-4 md:px-12 my-8">
          <PosterSlider
            title="Hindi & Bollywood Hits"
            subtitle="Trending Hindi movies & Bollywood favorites"
            posters={hindiMovies}
            isDark={false}
          />
        </div>
      )}

      {/* Interactive Language Filter Section */}
      {languageMovies.length > 0 && (
        <div className="container mx-auto px-4 md:px-12 my-8">
          <div className="flex flex-wrap items-center gap-2 mb-3 sm:ml-3">
            {LANGUAGE_TABS.map((tab) => (
              <button
                key={tab.code}
                type="button"
                onClick={() => setSelectedLanguage(tab.code)}
                className={`px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-colors ${
                  selectedLanguage === tab.code
                    ? "bg-red-600 text-white border-red-600 shadow-xs"
                    : "bg-white text-gray-700 border-gray-300 hover:border-red-400 hover:text-red-600"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
          <PosterSlider
            title={`Explore ${
              LANGUAGE_TABS.find((t) => t.code === selectedLanguage)?.label ||
              "Movies"
            }`}
            subtitle="Switch languages above to discover Telugu, Hindi, Tamil, Kannada, Malayalam & English movies"
            posters={languageMovies}
            isDark={false}
          />
        </div>
      )}
      <div className="bg-premier-800 py-12">
        <div className="container mx-auto px-4 md:px-12 my-8 flex flex-col gap-3">
          <div className="hidden md:flex">
            <img
              src="https://in.bmscdn.com/discovery-catalog/collections/tr:w-1440,h-120/premiere-rupay-banner-web-collection-202104230555.png"
              alt="Rupay"
              className="w-full h-full"
            />
          </div>
          <PosterSlider
            title="Premiers"
            subtitle="Brand new release every Friday"
            posters={premierMovies}
            isDark={true}
          />
        </div>
      </div>

      <div className="container mx-auto px-4 md:px-12 my-8 flex flex-col gap-3">
        <PosterSlider
          title="Online Streaming Events"
          subtitle="Online Streaming Events"
          posters={onlineStreamEvents}
          isDark={false}
        />
      </div>
    </>
  );
};

export default DefaultlayoutHoc(HomePage);
