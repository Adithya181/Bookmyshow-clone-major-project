import React, { useState, createContext } from "react";
export const MovieContext = createContext();

const MovieProvider = ({ children }) => {
  const [movie, setMovie] = useState({
    id: 0,
    original_title: "",
    overview: "",
    backdrop_path: "",
    poster_path: "",
  });
  const [isOpen, setIsOpen] = useState(false);
  const [price, setPrice] = useState(0);
  const [selectedShow, setSelectedShow] = useState(null);

  const rentMoive = () => {
    setSelectedShow(null);
    setIsOpen(true);
    setPrice(149);
  };

  const buyMoive = () => {
    setSelectedShow(null);
    setIsOpen(true);
    setPrice(599);
  };

  const openShowBooking = (show) => {
    setSelectedShow(show);
    setPrice(show?.price || 250);
    setIsOpen(true);
  };

  return (
    <MovieContext.Provider
      value={{
        movie,
        setMovie,
        isOpen,
        price,
        setIsOpen,
        setPrice,
        rentMoive,
        buyMoive,
        selectedShow,
        setSelectedShow,
        openShowBooking,
      }}
    >
      {children}
    </MovieContext.Provider>
  );
};

export default MovieProvider;
