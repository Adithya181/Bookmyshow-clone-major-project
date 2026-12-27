import React, { useEffect, useState, useContext } from "react";
import MovieLayoutHoc from "../layout/Movie.layout";
import { useParams, useNavigate } from "react-router-dom";
import axios from "axios";
import { MovieContext } from "../context/Movie.context";
import Slider from "react-slick";
import { FaCcVisa, FaCcApplePay } from "react-icons/fa";
import PosterSlider from "../components/PosterSlider/PosterSlider.Component";
import MovieHero from "../components/MovieHero/MovieHero.Component";
import Cast from "../components/Cast/Cast.Component";
import Showtimes from "../components/Showtimes/Showtimes.Component";
import MovieReviews from "../components/Reviews/MovieReviews.Component";
import Loader from "../components/Loader/Loader";
import Footer from "../components/Footer/Footer.Component";

const FALLBACK_CATALOG = [
  {
    id: 533535,
    title: "Deadpool & Wolverine",
    original_title: "Deadpool & Wolverine",
    poster_path: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
    backdrop_path: "/yDHYTfA3R0jFYba16jBB1jv822.jpg",
    original_language: "en",
    runtime: 128,
    vote_average: 7.8,
    genres: [{ id: 28, name: "Action" }, { id: 35, name: "Comedy" }, { id: 878, name: "Science Fiction" }],
    overview: "A listless Wade Wilson toils away in civilian life until his homeworld faces an existential threat, forcing him to team up with a reluctant Wolverine.",
  },
  {
    id: 693134,
    title: "Dune: Part Two",
    original_title: "Dune: Part Two",
    poster_path: "/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg",
    backdrop_path: "/xOMo8BRK7PfcJv9JCnx7s5200bm.jpg",
    original_language: "en",
    runtime: 166,
    vote_average: 8.3,
    genres: [{ id: 878, name: "Science Fiction" }, { id: 12, name: "Adventure" }],
    overview: "Follow the mythic journey of Paul Atreides as he unites with Chani and the Fremen while on a path of revenge against the conspirators who destroyed his family.",
  },
  {
    id: 1022789,
    title: "Inside Out 2",
    original_title: "Inside Out 2",
    poster_path: "/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
    backdrop_path: "/stKGOmPAgR6t99xchv7j907vVog.jpg",
    original_language: "en",
    runtime: 96,
    vote_average: 7.7,
    genres: [{ id: 16, name: "Animation" }, { id: 10751, name: "Family" }, { id: 35, name: "Comedy" }],
    overview: "Teenager Riley's mind headquarters undergoes a sudden demolition to make room for unexpected new Emotions: Anxiety, Envy, Ennui, and Embarrassment.",
  },
  {
    id: 823464,
    title: "Godzilla x Kong: The New Empire",
    original_title: "Godzilla x Kong: The New Empire",
    poster_path: "/bQ2ywAy0z7ZLW9fdCOVh0gGIXbf.jpg",
    backdrop_path: "/qrGtVFxaD8c7et0j3sjYneodmvi.jpg",
    original_language: "en",
    runtime: 115,
    vote_average: 7.2,
    genres: [{ id: 28, name: "Action" }, { id: 878, name: "Science Fiction" }],
    overview: "Godzilla and Kong reunite against a colossal undiscovered threat hidden within our world.",
  },
  {
    id: 573435,
    title: "Bad Boys: Ride or Die",
    original_title: "Bad Boys: Ride or Die",
    poster_path: "/nP6RliHjxsz4irTKsxe8FRhKZYl.jpg",
    backdrop_path: "/gKkl37BQuKTanygYQG1pyYgLVgf.jpg",
    original_language: "en",
    runtime: 115,
    vote_average: 7.6,
    genres: [{ id: 28, name: "Action" }, { id: 35, name: "Comedy" }, { id: 80, name: "Crime" }],
    overview: "Miami's favorite Bad Boys are back on the run when Captain Howard is framed.",
  },
  {
    id: 519182,
    title: "Despicable Me 4",
    original_title: "Despicable Me 4",
    poster_path: "/wWba3TaojhK7NdycRhoQpsG0FaH.jpg",
    backdrop_path: "/lgkGlzcQ90VPyH2q97nf4nZc24q.jpg",
    original_language: "en",
    runtime: 94,
    vote_average: 7.3,
    genres: [{ id: 16, name: "Animation" }, { id: 10751, name: "Family" }, { id: 35, name: "Comedy" }],
    overview: "Gru and Lucy welcome Gru Jr. while a new nemesis forces the family to go on the run.",
  },
  {
    id: 872585,
    title: "Oppenheimer",
    original_title: "Oppenheimer",
    poster_path: "/8Gxv8gSFCU0XGDykEGv7zR1n2ua.jpg",
    backdrop_path: "/fm6KqXpk3M2HVveHwCrBSSBaO0V.jpg",
    original_language: "en",
    runtime: 180,
    vote_average: 8.1,
    genres: [{ id: 18, name: "Drama" }, { id: 36, name: "History" }],
    overview: "The story of J. Robert Oppenheimer's role in the development of the atomic bomb during World War II.",
  },
  {
    id: 762441,
    title: "A Quiet Place: Day One",
    original_title: "A Quiet Place: Day One",
    poster_path: "/yrpPYK2HgVuCVFlKiANvxne3Dq.jpg",
    backdrop_path: "/2RVcJbWFmICRDsHgRI8Fvh69RsG.jpg",
    original_language: "en",
    runtime: 99,
    vote_average: 6.9,
    genres: [{ id: 27, name: "Horror" }, { id: 878, name: "Science Fiction" }, { id: 53, name: "Thriller" }],
    overview: "Experience the day the world went quiet in New York City.",
  },
  { id: 579974, title: "RRR", original_title: "RRR", poster_path: "/u0XUBNQjrO62yY3n5p0v53s8y3L.jpg", backdrop_path: "/7RyHsO4yDXtBv1zUU3mTpHeQ0d5.jpg", original_language: "te", runtime: 187, vote_average: 7.8, genres: [{ id: 28, name: "Action" }, { id: 18, name: "Drama" }], overview: "A fearless revolutionary and an officer in the British force forge an unforgettable bond." },
  { id: 801688, title: "Kalki 2898 AD", original_title: "Kalki 2898 AD", poster_path: "/rstcAnbeh4KS6W6c0s6h9G59i3k.jpg", backdrop_path: "/b3JtLWrdi33N5G9w0T8v8M98S6o.jpg", original_language: "te", runtime: 181, vote_average: 7.5, genres: [{ id: 878, name: "Science Fiction" }, { id: 28, name: "Action" }], overview: "A modern-day avatar of Vishnu descends to Earth to protect the world from evil forces." },
  { id: 845781, title: "Salaar: Part 1 – Ceasefire", original_title: "Salaar: Part 1 – Ceasefire", poster_path: "/n3fJ2oY6W5o2p8N9z1V4q8q7x2E.jpg", backdrop_path: "/p1o2y3W4z5V6q7x8E9n3fJ2oY6W.jpg", original_language: "te", runtime: 175, vote_average: 7.2, genres: [{ id: 28, name: "Action" }, { id: 53, name: "Thriller" }], overview: "A gang leader makes a promise to a dying friend by taking on other criminal gangs." },
  { id: 690957, title: "Pushpa: The Rise", original_title: "Pushpa: The Rise", poster_path: "/r1x8P6v7h9c4J2m5n8q0p3w6x9y.jpg", backdrop_path: "/r1x8P6v7h9c4J2m5n8q0p3w6x9y.jpg", original_language: "te", runtime: 179, vote_average: 7.4, genres: [{ id: 28, name: "Action" }, { id: 80, name: "Crime" }], overview: "Violence erupts between red sandalwood smugglers and the police." },
  { id: 350312, title: "Baahubali 2: The Conclusion", original_title: "Baahubali 2: The Conclusion", poster_path: "/21sC2assImQIYCEDA84Qh9d1RsK.jpg", backdrop_path: "/21sC2assImQIYCEDA84Qh9d1RsK.jpg", original_language: "te", runtime: 167, vote_average: 8.1, genres: [{ id: 28, name: "Action" }, { id: 12, name: "Adventure" }], overview: "Shiva learns about his royal heritage and sets out to avenge his father." },
  { id: 1034541, title: "Devara: Part 1", original_title: "Devara: Part 1", poster_path: "/l7w2o3W4z5V6q7x8E9n3fJ2oY6W.jpg", backdrop_path: "/l7w2o3W4z5V6q7x8E9n3fJ2oY6W.jpg", original_language: "te", runtime: 176, vote_average: 7.0, genres: [{ id: 28, name: "Action" }, { id: 18, name: "Drama" }], overview: "An epic action drama set against coastal lands." },
  { id: 872906, title: "Jawan", original_title: "Jawan", poster_path: "/jFt1gS4BGHlK8xt76Y81Alp4dbt.jpg", backdrop_path: "/ctMserH8g2SeOAnCw5gFjdQF8mo.jpg", original_language: "hi", runtime: 169, vote_average: 7.3, genres: [{ id: 28, name: "Action" }, { id: 53, name: "Thriller" }], overview: "A man is driven by a personal vendetta to rectify wrongs in society." },
  { id: 864692, title: "Pathaan", original_title: "Pathaan", poster_path: "/arf00BkwvXo0CFKbaD9OpqdE4Nu.jpg", backdrop_path: "/xDMIl84Qo5Tsu62c9DGWhmPI67A.jpg", original_language: "hi", runtime: 146, vote_average: 6.8, genres: [{ id: 28, name: "Action" }, { id: 12, name: "Adventure" }], overview: "An Indian spy takes on the leader of a group of mercenaries." },
  { id: 781732, title: "Animal", original_title: "Animal", poster_path: "/hr9rjR3J0xBBKmlJ4n3gHId9ccx.jpg", backdrop_path: "/hr9rjR3J0xBBKmlJ4n3gHId9ccx.jpg", original_language: "hi", runtime: 201, vote_average: 7.1, genres: [{ id: 28, name: "Action" }, { id: 80, name: "Crime" }], overview: "A son undergoes a remarkable transformation as the bond with his father fractures." },
  { id: 1143019, title: "12th Fail", original_title: "12th Fail", poster_path: "/eebUPRI4Z5e1Z7Hev4JZtrcWEpo.jpg", backdrop_path: "/eebUPRI4Z5e1Z7Hev4JZtrcWEpo.jpg", original_language: "hi", runtime: 147, vote_average: 8.6, genres: [{ id: 18, name: "Drama" }], overview: "Based on the true story of IPS officer Manoj Kumar Sharma." },
  { id: 1155059, title: "Stree 2", original_title: "Stree 2", poster_path: "/nf5A3R4h5g6h7j8k9l0m1n2o3p4.jpg", backdrop_path: "/nf5A3R4h5g6h7j8k9l0m1n2o3p4.jpg", original_language: "hi", runtime: 147, vote_average: 7.4, genres: [{ id: 27, name: "Horror" }, { id: 35, name: "Comedy" }], overview: "The town of Chanderi is haunted again by a terrifying headless entity." },
  { id: 20453, title: "3 Idiots", original_title: "3 Idiots", poster_path: "/66A9MqXOyVFCssoloscw79z8Tew.jpg", backdrop_path: "/66A9MqXOyVFCssoloscw79z8Tew.jpg", original_language: "hi", runtime: 170, vote_average: 8.0, genres: [{ id: 35, name: "Comedy" }, { id: 18, name: "Drama" }], overview: "Two friends embark on a quest for a lost buddy from engineering college." },
  { id: 949229, title: "Leo", original_title: "Leo", poster_path: "/pD6sL4vntUJS013s8v2e5t6y7u8.jpg", backdrop_path: "/pD6sL4vntUJS013s8v2e5t6y7u8.jpg", original_language: "ta", runtime: 164, vote_average: 7.4, genres: [{ id: 28, name: "Action" }, { id: 53, name: "Thriller" }], overview: "A mild-mannered cafe owner's past catches up with him." },
  { id: 718930, title: "Vikram", original_title: "Vikram", poster_path: "/774yy1WYwB4Q5r6t7y8u9i0o1p2.jpg", backdrop_path: "/774yy1WYwB4Q5r6t7y8u9i0o1p2.jpg", original_language: "ta", runtime: 175, vote_average: 7.9, genres: [{ id: 28, name: "Action" }, { id: 80, name: "Crime" }], overview: "A special investigator uncovers a masked vigilante group and drug syndicate." },
  { id: 945961, title: "Jailer", original_title: "Jailer", poster_path: "/pTmMxAH1Y6v2e5t6y7u8i9o0p1q.jpg", backdrop_path: "/pTmMxAH1Y6v2e5t6y7u8i9o0p1q.jpg", original_language: "ta", runtime: 168, vote_average: 7.3, genres: [{ id: 28, name: "Action" }, { id: 35, name: "Comedy" }], overview: "A retired jailer goes on a manhunt to find his son's killers." },
  { id: 733022, title: "Ponniyin Selvan: Part I", original_title: "Ponniyin Selvan: Part I", poster_path: "/z2w3e4r5t6y7u8i9o0p1a2s3d4f.jpg", backdrop_path: "/z2w3e4r5t6y7u8i9o0p1a2s3d4f.jpg", original_language: "ta", runtime: 167, vote_average: 7.5, genres: [{ id: 28, name: "Action" }, { id: 36, name: "History" }], overview: "Vandiyathevan sets out across Chola land to deliver a message from the Crown Prince." },
  { id: 587412, title: "K.G.F: Chapter 2", original_title: "K.G.F: Chapter 2", poster_path: "/khNVyg28a1d3r4t5y6u7i8o9p0q.jpg", backdrop_path: "/khNVyg28a1d3r4t5y6u7i8o9p0q.jpg", original_language: "kn", runtime: 168, vote_average: 7.7, genres: [{ id: 28, name: "Action" }, { id: 18, name: "Drama" }], overview: "Rocky's name strikes fear in the blood-soaked Kolar Gold Fields." },
  { id: 980026, title: "Kantara", original_title: "Kantara", poster_path: "/j1k2l3m4n5o6p7q8r9s0t1u2v3w.jpg", backdrop_path: "/j1k2l3m4n5o6p7q8r9s0t1u2v3w.jpg", original_language: "kn", runtime: 148, vote_average: 8.1, genres: [{ id: 28, name: "Action" }, { id: 53, name: "Thriller" }], overview: "A clash between villagers and forest officials awakens ancient folklore." },
  { id: 783461, title: "777 Charlie", original_title: "777 Charlie", poster_path: "/a1b2c3d4e5f6g7h8i9j0k1l2m3n.jpg", backdrop_path: "/a1b2c3d4e5f6g7h8i9j0k1l2m3n.jpg", original_language: "kn", runtime: 164, vote_average: 8.3, genres: [{ id: 12, name: "Adventure" }, { id: 18, name: "Drama" }], overview: "A lonely man's life transforms when a playful Labrador enters his world." },
  { id: 1172844, title: "Manjummel Boys", original_title: "Manjummel Boys", poster_path: "/m1n2o3p4q5r6s7t8u9v0w1x2y3z.jpg", backdrop_path: "/m1n2o3p4q5r6s7t8u9v0w1x2y3z.jpg", original_language: "ml", runtime: 135, vote_average: 8.2, genres: [{ id: 12, name: "Adventure" }, { id: 53, name: "Thriller" }], overview: "A group of friends band together to rescue one of their own from the Guna Caves." },
  { id: 1193637, title: "Aavesham", original_title: "Aavesham", poster_path: "/b1c2d3e4f5g6h7i8j9k0l1m2n3o.jpg", backdrop_path: "/b1c2d3e4f5g6h7i8j9k0l1m2n3o.jpg", original_language: "ml", runtime: 158, vote_average: 8.0, genres: [{ id: 28, name: "Action" }, { id: 35, name: "Comedy" }], overview: "Three college students befriend an eccentric local gangster." },
  { id: 1219498, title: "Premalu", original_title: "Premalu", poster_path: "/c1d2e3f4g5h6i7j8k9l0m1n2o3p.jpg", backdrop_path: "/c1d2e3f4g5h6i7j8k9l0m1n2o3p.jpg", original_language: "ml", runtime: 156, vote_average: 7.9, genres: [{ id: 10749, name: "Romance" }, { id: 35, name: "Comedy" }], overview: "Sachin finds unexpected romance while pursuing GATE coaching in Hyderabad." },
];

const MoviePage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const { movie, setMovie } = useContext(MovieContext);

  const [cast, setCast] = useState([]);
  const [similarMovies, setSimilarMovies] = useState([]);
  const [recommendedMovies, setRecommendedMovies] = useState([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        setIsLoading(true);

        const [
          castResponse,
          similarResponse,
          recommendedResponse,
          movieResponse,
        ] = await Promise.all([
          axios.get(`/movie/${id}/credits`),
          axios.get(`/movie/${id}/similar`),
          axios.get(`/movie/${id}/recommendations`),
          axios.get(`/movie/${id}`),
        ]);

        setCast(castResponse.data.cast);
        setSimilarMovies(similarResponse.data.results);
        setRecommendedMovies(recommendedResponse.data.results);
        setMovie(movieResponse.data);

        // Simulate a minimum loading duration of 2 seconds
        setTimeout(() => {
          setIsLoading(false);
        }, 100);
      } catch (error) {
        console.warn("TMDB unavailable, loading fallback movie details:", error.message);
        const fallbackMovie =
          FALLBACK_CATALOG.find((m) => String(m.id) === String(id)) || {
            id: Number(id) || 533535,
            title: "Featured Cinema Release",
            original_title: "Featured Cinema Release",
            poster_path: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
            backdrop_path: "/yDHYTfA3R0jFYba16jBB1jv822.jpg",
            original_language: "en",
            runtime: 135,
            vote_average: 7.8,
            genres: [{ id: 28, name: "Action" }, { id: 18, name: "Drama" }],
            overview: "Book seats and pre-order snacks across top multiplexes.",
          };
        setMovie(fallbackMovie);
        setCast([]);
        setSimilarMovies(FALLBACK_CATALOG.filter((m) => String(m.id) !== String(id)));
        setRecommendedMovies(FALLBACK_CATALOG);
        setIsLoading(false);
      }
    };

    setTimeout(() => {
      if (window.location.hash === "#reviews") {
        document.getElementById("reviews")?.scrollIntoView({ behavior: "smooth" });
      } else {
        window.scrollTo(0, 0);
      }
    }, 300);

    fetchData();
  }, [id, setMovie]);

  useEffect(() => {
    setIsLoading(true);
  }, [id]);

  const handleMovieClick = () => {
    navigate(`/movie/${id}`);
  };

  const settingsCast = {
    arrows: true,
    slidesToShow: 4,
    infinite: true,
    dots: false,
    // speed: 500,
    slidesToScroll: 1,

    autoplay: true,
    speed: 2000,
    autoplaySpeed: 2000,
    cssEase: "linear",
    responsive: [
      {
        breakpoint: 1024,
        settings: {
          slidesToShow: 3,
          slidesToScroll: 3,
          infinite: true,
          dots: false,
        },
      },
      {
        breakpoint: 600,
        settings: {
          slidesToShow: 2,
          slidesToScroll: 2,
          initialSlide: 2,
        },
      },
      {
        breakpoint: 480,
        settings: {
          slidesToShow: 1,
          slidesToScroll: 1,
        },
      },
    ],
  };

  const settings = {
    arrows: true,
    slidesToShow: 3,
    infinite: true,
    dots: true,
    // speed: 500,
    slidesToScroll: 1,

    autoplay: true,
    speed: 2000,
    autoplaySpeed: 2000,
    cssEase: "linear",
    responsive: [
      {
        breakpoint: 1024,
        settings: {
          slidesToShow: 3,
          slidesToScroll: 3,
          infinite: true,
          dots: true,
        },
      },
      {
        breakpoint: 600,
        settings: {
          slidesToShow: 2,
          slidesToScroll: 2,
          initialSlide: 2,
        },
      },
      {
        breakpoint: 480,
        settings: {
          slidesToShow: 1,
          slidesToScroll: 1,
        },
      },
    ],
  };

  return (
    <>
      {isLoading ? (
        <Loader />
      ) : (
        <>
          <MovieHero />
          <div className="my-8 container px-4 lg:ml-20 lg:w-2/1">
            <Showtimes movieId={id} movieTitle={movie.original_title || movie.title} />

            <div className="flex flex-col items-start gap-3">
              <h1 className="text-gray-800 font-bold text-2xl">
                About the movie
              </h1>
              <p>{movie.overview}</p>
            </div>

            <div className="my-8">
              <hr />
            </div>

            <div className="my-8">
              <h2 className="text-gray-800 font-bold text-2xl mb-3">
                Applicable Offers
              </h2>
              <div className="flex flex-col gap-3 lg:flex-row">
                <div className="flex items-start gap-2 bg-yellow-100 p-3 border-yellow-400 border-dashed border-2 rounded-md">
                  <div className="w-8 h-8">
                    <FaCcVisa className="w-full h-full" />
                  </div>
                  <div className="flex flex-col items-start">
                    <h3 className="text-gray-700 text-xl font-bold">
                      Visa Stream Offer
                    </h3>
                    <p className="text-gray-600">
                      Get 50% off up to INR 150 on all RuPay card* on BookMyShow
                      Stream.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-2 bg-yellow-100 p-3 border-yellow-400 border-dashed border-2 rounded-md">
                  <div className="w-8 h-8">
                    <FaCcApplePay className="w-full h-full" />
                  </div>
                  <div className="flex flex-col items-start">
                    <h3 className="text-gray-700 text-xl font-bold">
                      Film Pass
                    </h3>
                    <p className="text-gray-600">
                      Get 50% off up to INR 150 on all RuPay card* on BookMyShow
                      Stream.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="my-8">
              <hr />
            </div>

            {/* Cast & Crew */}
            <div className="my-8">
              <h2 className="text-gray-800 font-bold text-2xl mb-4">
                Cast and Crew
              </h2>
              <Slider {...settingsCast}>
                {cast.map((castData) => (
                  <Cast
                    key={castData.id}
                    image={castData.profile_path}
                    castName={castData.original_name}
                    role={castData.character}
                  />
                ))}
              </Slider>
            </div>

            <div className="my-8">
              <hr />
            </div>

            {/* Verified Audience Reviews & Ratings */}
            <MovieReviews
              movieId={id}
              movieTitle={movie.original_title || movie.title}
            />

            <div className="my-8">
              <hr />
            </div>

            <div className="my-8">
              <PosterSlider
                config={settings}
                title="Recommended Movies"
                posters={recommendedMovies}
                isDark={false}
                onMovieClick={handleMovieClick}
              />
            </div>

            <div className="my-8">
              <hr />
            </div>

            {/* Movies */}
            <div className="my-8">
              <PosterSlider
                config={settings}
                title="BMS XCLUSICE"
                posters={similarMovies}
                isDark={false}
                onMovieClick={handleMovieClick}
              />
            </div>

            <div className="my-8">
              <hr />
            </div>
          </div>
          <Footer />
        </>
      )}
    </>
  );
};

export default MovieLayoutHoc(MoviePage);
