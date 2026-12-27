import { Routes, Route } from "react-router-dom";
import axios from "axios";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import HomePage from "./pages/Home.Page";
import MoviePage from "./pages/Movie.Page";
import PlayPage from "./pages/Play.Page";
import MyBookingsPage from "./pages/MyBookings.Page";
import ErrorPage from "./pages/404";
import Chatbot from "./components/Chatbot/Chatbot.Component";

axios.defaults.baseURL = "https://api.themoviedb.org/3";
axios.defaults.timeout = 4000;
axios.defaults.params = {};
axios.defaults.params["api_key"] = process.env.REACT_APP_API_KEY;

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/movie/:id" element={<MoviePage />} />
        <Route path="/plays" element={<PlayPage />} />
        <Route path="/my-bookings" element={<MyBookingsPage />} />
        <Route path="*" element={<ErrorPage />} />
      </Routes>
      <Chatbot />
    </>
  );
}

export default App;
