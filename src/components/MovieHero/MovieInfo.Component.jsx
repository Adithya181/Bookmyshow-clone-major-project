import React, { useContext } from "react";
import { MovieContext } from "../../context/Movie.context";
import PaymentModel from "../PaymentModel/Payment.Component";

const MovieInfo = () => {
  const { price, setIsOpen, isOpen, rentMoive, buyMoive, movie, selectedShow } =
    useContext(MovieContext);

  const genres = movie.genres?.map(({ name }) => name).join(", ");

  const scrollToShows = () => {
    const el = document.getElementById("showtimes-section");
    if (el) {
      el.scrollIntoView({ behavior: "smooth" });
    }
  };

  return (
    <>
      <PaymentModel
        setIsOpen={setIsOpen}
        isOpen={isOpen}
        price={price}
        movie={movie}
        selectedShow={selectedShow}
      />
      <div className="flex flex-col gap-3 px-4 my-3">
        <h1 className="text-5xl font-bold text-white font-poppins">
          {movie.original_title}
        </h1>
        <div className="text-black flex flex-col gap-2 md:px-4">
          <h4 className="font-semibold text-white font-poppins">4.2k rating</h4>
          <h4 className="font-semibold text-white font-poppins">
            Kannada, English, Hindi, Telegu, Tamil
          </h4>
          <h4 className="font-semibold text-white font-poppins">
            {movie.runtime} min | {genres}
          </h4>
        </div>
        <div className="flex flex-col sm:flex-row items-center gap-3">
          <button
            className="bg-red-600 hover:bg-red-700 w-full py-3 text-white font-bold rounded-lg font-poppins shadow-lg transition-colors cursor-pointer"
            onClick={scrollToShows}
          >
            Book Tickets
          </button>
          <div className="flex w-full gap-2">
            <button
              className="bg-red-500 hover:bg-red-600 w-full py-3 text-white font-semibold rounded-lg px-2 font-poppins text-xs transition-colors"
              onClick={rentMoive}
            >
              Rent ₹ 149
            </button>
            <button
              className="bg-gray-800 hover:bg-gray-900 w-full py-3 text-white font-semibold rounded-lg font-poppins text-xs transition-colors"
              onClick={buyMoive}
            >
              Buy ₹ 599
            </button>
          </div>
        </div>
      </div>
    </>
  );
};

export default MovieInfo;
