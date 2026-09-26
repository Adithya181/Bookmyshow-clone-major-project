import React, { useEffect, useState } from "react";
import axios from "axios";
import { getRecommendations, getCurrentUserId } from "../services/api";

// HOC
import DefaultlayoutHoc from "../layout/Default.layout";

// Components
import EntertainmentCardSlider from "../components/Entertainment/EntertainmentCard.Component";
import HeroCarousel from "../components/HeroCarousel/HeroCarousel.Component";
import PosterSlider from "../components/PosterSlider/PosterSlider.Component";

const HomePage = () => {
  const [recommendedMovies, setrecommendedMovies] = useState([]);
  const [premierMovies, setpremierMovies] = useState([]);
  const [onlineStreamEvents, setonlineStreamEvents] = useState([]);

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
      const getTopRatedMovies = await axios.get("/movie/top_rated");
      setrecommendedMovies(getTopRatedMovies.data.results);
    };
    requestTopRatedMovies();
  }, []);

  useEffect(() => {
    const requestPopularMovies = async () => {
      const getPopularMovies = await axios.get("/movie/popular");
      setpremierMovies(getPopularMovies.data.results);
    };
    requestPopularMovies();
  }, []);

  useEffect(() => {
    const requestUpcomingMovies = async () => {
      const getUpcomingMovies = await axios.get("/movie/upcoming");
      setonlineStreamEvents(getUpcomingMovies.data.results);
    };
    requestUpcomingMovies();
  }, []);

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
