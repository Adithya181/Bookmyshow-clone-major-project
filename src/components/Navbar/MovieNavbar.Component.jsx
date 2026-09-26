import React from "react";
import { BiChevronDown, BiMenu, BiSearch } from "react-icons/bi";
import { Link } from "react-router-dom";

function NavSm() {
  return (
    <>
      <div className="text-white flex items-center justify-between">
        <div>
          <h3 className="text-xl font-bold">It All Starts Here!</h3>
          <span className="text-gray-400 text-xs flex items-center cursor-pointer hover:text-white">
            Hampi <BiChevronDown />
          </span>
        </div>
        <div className="flex items-center gap-3">
          <Link
            to="/my-bookings"
            className="text-white text-xs font-semibold px-2 py-1 rounded bg-white/10 hover:bg-white/20 flex items-center gap-1 transition-colors"
          >
            <span>🎟️</span> Bookings
          </Link>
          <div className="w-8 h-8">
            <BiSearch className="w-full h-full" />
          </div>
        </div>
      </div>
    </>
  );
}

function NavMd() {
  return (
    <>
      <div className="w-full flex items-center gap-3 bg-white px-3 py-1 rounded-md">
        <BiSearch />
        <input
          type="search"
          className="w-full bg-transparent border-none focus:outline-none"
        />
      </div>
    </>
  );
}

function NavLg() {
  return (
    <>
      <div className="container flex mx-auto px-4 items-center justify-between">
        <div className="flex items-center w-1/2 gap-3">
          <Link to="/" className="w-10 h-10 block cursor-pointer">
            <img
              src="https://i.ibb.co/zPBYW3H/imgbin-bookmyshow-office-android-ticket-png.png"
              alt="logo"
              className="w-full h-full"
            />
          </Link>
          <div className="w-full flex items-center gap-3 bg-white px-3 py-1 rounded-md">

            <BiSearch />
            <input
              type="search"
              className="w-full bg-transparent border-none focus:outline-none"
              placeholder="Search for movies, events, plays, sports and activities"
            />
          </div>
        </div>
        <div className="flex items-center gap-3">
          <span className="text-gray-200 text-base flex items-center cursor-pointer hover:text-white ">
            Hampi <BiChevronDown />
          </span>
          <Link
            to="/my-bookings"
            className="text-gray-200 hover:text-white text-xs font-semibold px-2.5 py-1.5 rounded-md hover:bg-white/10 flex items-center gap-1.5 transition-colors whitespace-nowrap"
          >
            <span>🎟️</span> My Bookings
          </Link>
          <button className="bg-red-600 text-white px-2 py-1 text-sm rounded">
            {localStorage.getItem("user")
              ? `Hi, ${JSON.parse(localStorage.getItem("user")).given_name}`
              : "Sign In"}
          </button>
          <div className="w-8 h-8 text-white">
            <BiMenu className="w-full h-full" />
          </div>
        </div>
      </div>
    </>
  );
}

const MovieNavbar = () => {
  return (
    <nav className="bg-darkBackground-700 px-4 py-3">
      {/* Mobile Screen Navbar */}
      <div className="md:hidden">
        <NavSm />
      </div>
      {/* Medium Screen Size */}
      <div className="hidden md:flex lg:hidden">
        <NavMd />
      </div>
      {/* Large Screen Size */}
      <div className="hidden md:hidden lg:flex">
        <NavLg />
      </div>
    </nav>
  );
};

export default MovieNavbar;
