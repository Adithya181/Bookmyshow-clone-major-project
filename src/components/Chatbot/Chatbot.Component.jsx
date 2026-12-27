import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  FaRobot,
  FaPaperPlane,
  FaStar,
  FaTicketAlt,
  FaTrashAlt,
  FaMagic,
  FaChevronDown,
} from "react-icons/fa";
import { sendChatMessage, getChatbotSuggestions, getCurrentUserId } from "../../services/api";

const INITIAL_MESSAGE = {
  id: "welcome-1",
  sender: "bot",
  text: "Hello! 👋 I'm **CineBot**, your BookMyShow AI concierge.\n\nI can recommend top-rated movies based on your mood, help you pick seats and showtimes across theatres, or suggest the perfect snacks. What are you in the mood to watch today?",
  recommendedMovies: [
    {
      id: 533535,
      title: "Deadpool & Wolverine",
      poster_path: "/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg",
      vote_average: 7.8,
      genres: ["Action", "Comedy", "Sci-Fi"],
      overview: "Wade Wilson teams up with a reluctant Wolverine to save his homeworld.",
    },
    {
      id: 693134,
      title: "Dune: Part Two",
      poster_path: "/8b8R8l88Qje9dn9OE8PY05Nxl1X.jpg",
      vote_average: 8.3,
      genres: ["Sci-Fi", "Adventure"],
      overview: "Paul Atreides unites with Chani and the Fremen on a mythic path of revenge.",
    },
    {
      id: 1022789,
      title: "Inside Out 2",
      poster_path: "/vpnVM9B6NMmQpWeZvzLvDESb2QY.jpg",
      vote_average: 7.7,
      genres: ["Animation", "Family", "Comedy"],
      overview: "New emotions take over teenager Riley's mind headquarters.",
    },
  ],
  suggestedPrompts: [
    "🔥 What's trending right now?",
    "😂 Best comedy movies to laugh",
    "⚡ High-octane action thrillers",
    "🍿 What snacks should I order?",
  ],
  timestamp: new Date(),
};

const Chatbot = () => {
  const navigate = useNavigate();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([INITIAL_MESSAGE]);
  const [inputText, setInputText] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [hasUnread, setHasUnread] = useState(true);
  const [starterChips, setStarterChips] = useState([]);

  const messagesEndRef = useRef(null);
  const inputRef = useRef(null);

  // Auto-scroll to bottom of chat
  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
      setHasUnread(false);
      // Focus input field when opened
      setTimeout(() => inputRef.current?.focus(), 200);
    }
  }, [isOpen, messages]);

  // Load starter prompt suggestions
  useEffect(() => {
    getChatbotSuggestions()
      .then((res) => {
        if (res && res.suggestions) {
          setStarterChips(res.suggestions);
        }
      })
      .catch((err) => console.warn("Chatbot suggestions notice:", err));
  }, []);

  // Format message text with bold tags and bullet points
  const renderFormattedText = (text) => {
    if (!text) return null;
    const lines = text.split("\n");
    return lines.map((line, idx) => {
      // Bold text formatting **text**
      const parts = line.split(/(\*\*.*?\*\*)/g);
      return (
        <span key={idx} className="block leading-relaxed">
          {parts.map((part, pIdx) => {
            if (part.startsWith("**") && part.endsWith("**")) {
              return (
                <strong key={pIdx} className="font-semibold text-gray-900">
                  {part.slice(2, -2)}
                </strong>
              );
            }
            return part;
          })}
        </span>
      );
    });
  };

  // Handle sending a message
  const handleSendMessage = async (textToSend = null) => {
    const message = (textToSend || inputText).trim();
    if (!message || isLoading) return;

    const userMsg = {
      id: `user-${Date.now()}`,
      sender: "user",
      text: message,
      timestamp: new Date(),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputText("");
    setIsLoading(true);

    try {
      const history = messages.slice(-6).map((m) => ({
        role: m.sender === "user" ? "user" : "assistant",
        content: m.text,
      }));

      const userId = getCurrentUserId();
      const res = await sendChatMessage(message, history, userId);

      const botMsg = {
        id: `bot-${Date.now()}`,
        sender: "bot",
        text:
          res?.reply ||
          "I found some great movie choices matching your request! Check them out below.",
        recommendedMovies: res?.recommendedMovies || [],
        suggestedPrompts: res?.suggestedPrompts || [],
        bookingIntent: res?.bookingIntent || null,
        engine: res?.engine || "rule-based",
        timestamp: new Date(),
      };

      setMessages((prev) => [...prev, botMsg]);
    } catch (err) {
      console.error("Chat message error:", err);
      setMessages((prev) => [
        ...prev,
        {
          id: `bot-err-${Date.now()}`,
          sender: "bot",
          text:
            "Sorry, I had a momentary hiccup. Here are some top trending movies currently in theatres!",
          recommendedMovies: INITIAL_MESSAGE.recommendedMovies,
          suggestedPrompts: INITIAL_MESSAGE.suggestedPrompts,
          timestamp: new Date(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSendMessage();
    }
  };

  const handleMovieClick = (movieId) => {
    setIsOpen(false);
    navigate(`/movie/${movieId}`);
  };

  const handleClearChat = () => {
    setMessages([INITIAL_MESSAGE]);
  };

  return (
    <>
      {/* Floating Action Button (FAB) in Bottom-Right */}
      <div className="fixed bottom-6 right-6 z-50 flex flex-col items-end">
        {!isOpen && (
          <button
            type="button"
            onClick={() => setIsOpen(true)}
            className="group relative flex items-center gap-2.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white font-bold py-3.5 px-5 rounded-full shadow-2xl transition-all duration-300 transform hover:scale-105 active:scale-95 cursor-pointer ring-4 ring-red-100"
            title="Open CineBot Movie AI"
          >
            <div className="relative">
              <FaRobot className="text-xl animate-pulse" />
              <FaMagic className="absolute -top-1.5 -right-2 text-[10px] text-yellow-300" />
            </div>
            <span className="text-sm font-semibold tracking-wide hidden sm:inline">
              Ask CineBot AI
            </span>

            {/* Unread Ping Badge */}
            {hasUnread && (
              <span className="absolute -top-1 -right-1 flex h-3.5 w-3.5">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-yellow-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-3.5 w-3.5 bg-yellow-500 border-2 border-white"></span>
              </span>
            )}
          </button>
        )}

        {/* Chat Window Container */}
        {isOpen && (
          <div className="w-[92vw] sm:w-[410px] h-[580px] max-h-[85vh] bg-white rounded-2xl shadow-2xl border border-gray-200 flex flex-col overflow-hidden animate-in fade-in slide-in-from-bottom-5 duration-300">
            {/* Header */}
            <div className="bg-gradient-to-r from-gray-900 via-gray-800 to-red-950 text-white px-4 py-3.5 flex items-center justify-between border-b border-gray-800">
              <div className="flex items-center gap-3">
                <div className="relative w-9 h-9 rounded-full bg-gradient-to-br from-red-500 to-rose-600 flex items-center justify-center text-white shadow-md">
                  <FaRobot className="text-lg" />
                  <span className="absolute bottom-0 right-0 w-2.5 h-2.5 rounded-full bg-green-500 border-2 border-gray-900"></span>
                </div>
                <div>
                  <div className="flex items-center gap-1.5">
                    <h3 className="font-bold text-sm tracking-wide">CineBot AI</h3>
                    <span className="bg-red-500 text-[10px] font-extrabold px-1.5 py-0.2 rounded uppercase tracking-wider">
                      BMS
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-300 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-green-400"></span>
                    Online • Movie Concierge
                  </p>
                </div>
              </div>

              {/* Header Action Buttons */}
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleClearChat}
                  title="Clear conversation"
                  className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors cursor-pointer text-xs"
                >
                  <FaTrashAlt />
                </button>
                <button
                  type="button"
                  onClick={() => setIsOpen(false)}
                  title="Minimize"
                  className="p-1.5 text-gray-400 hover:text-white rounded-lg hover:bg-gray-800 transition-colors cursor-pointer"
                >
                  <FaChevronDown />
                </button>
              </div>
            </div>

            {/* Quick Starter Chips Bar (Top) */}
            <div className="bg-gray-50 border-b border-gray-200 px-3 py-2 overflow-x-auto no-scrollbar flex items-center gap-1.5 text-xs">
              <span className="text-[10px] font-bold text-gray-400 uppercase tracking-wider shrink-0">
                Topics:
              </span>
              {starterChips.slice(0, 4).map((chip, i) => (
                <button
                  key={i}
                  type="button"
                  onClick={() => handleSendMessage(chip.prompt)}
                  className="shrink-0 bg-white hover:bg-red-50 text-gray-700 hover:text-red-600 border border-gray-300 hover:border-red-300 px-2.5 py-1 rounded-full text-[11px] font-medium transition-colors shadow-2xs cursor-pointer"
                >
                  {chip.label}
                </button>
              ))}
            </div>

            {/* Message History Area */}
            <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-gradient-to-b from-gray-50/50 to-white">
              {messages.map((msg) => (
                <div
                  key={msg.id}
                  className={`flex flex-col ${
                    msg.sender === "user" ? "items-end" : "items-start"
                  }`}
                >
                  {/* Avatar + Name indicator for bot */}
                  {msg.sender === "bot" && (
                    <div className="flex items-center gap-1.5 mb-1 text-[11px] text-gray-500 font-semibold">
                      <FaRobot className="text-red-600 text-xs" /> CineBot
                      {msg.engine && msg.engine !== "rule-based" && (
                        <span className="text-[9px] font-bold uppercase px-1.5 py-0.2 rounded bg-purple-100 text-purple-700">
                          {msg.engine}
                        </span>
                      )}
                    </div>
                  )}

                  {/* Bubble */}
                  <div
                    className={`max-w-[88%] text-xs rounded-2xl p-3 shadow-xs ${
                      msg.sender === "user"
                        ? "bg-red-600 text-white rounded-tr-xs"
                        : "bg-white text-gray-800 border border-gray-200 rounded-tl-xs"
                    }`}
                  >
                    <div className="space-y-1">{renderFormattedText(msg.text)}</div>

                    {/* Quick Booking Intent CTA */}
                    {msg.bookingIntent && msg.bookingIntent.movieId && (
                      <button
                        type="button"
                        onClick={() => handleMovieClick(msg.bookingIntent.movieId)}
                        className="mt-2.5 w-full flex items-center justify-center gap-1.5 bg-gradient-to-r from-red-600 to-rose-600 hover:from-red-700 hover:to-rose-700 text-white text-[11px] font-bold py-2 px-3 rounded-xl transition-all cursor-pointer shadow-xs"
                      >
                        <FaTicketAlt className="text-[10px]" />
                        Book {msg.bookingIntent.seatCount || 2}
                        {msg.bookingIntent.format ? ` ${msg.bookingIntent.format}` : ""} Ticket
                        {(msg.bookingIntent.seatCount || 2) > 1 ? "s" : ""} for{" "}
                        {msg.bookingIntent.movieTitle || "Movie"} →
                      </button>
                    )}

                    {/* Interactive Recommended Movie Cards */}
                    {msg.recommendedMovies && msg.recommendedMovies.length > 0 && (
                      <div className="mt-3 pt-2.5 border-t border-gray-100 space-y-2">
                        <div className="text-[11px] font-bold text-gray-500 uppercase tracking-wider">
                          🎬 Recommended Movies:
                        </div>
                        <div className="grid grid-cols-1 gap-2">
                          {msg.recommendedMovies.map((movie) => {
                            const posterUrl = movie.poster_path
                              ? `https://image.tmdb.org/t/p/w200${movie.poster_path}`
                              : "https://via.placeholder.com/200x300?text=Movie";

                            return (
                              <div
                                key={movie.id}
                                className="flex gap-2.5 p-2 bg-gray-50 hover:bg-gray-100 rounded-xl border border-gray-200 transition-all shadow-2xs group"
                              >
                                <img
                                  src={posterUrl}
                                  alt={movie.title}
                                  className="w-12 h-16 object-cover rounded-lg shrink-0 shadow-xs"
                                  onError={(e) => {
                                    e.target.src =
                                      "https://images.unsplash.com/photo-1489599849927-2ee91cede3ba?w=200";
                                  }}
                                />
                                <div className="flex-1 min-w-0 flex flex-col justify-between">
                                  <div>
                                    <div className="flex items-center justify-between gap-1">
                                      <h4 className="font-bold text-gray-900 text-xs truncate">
                                        {movie.title}
                                      </h4>
                                      <span className="flex items-center gap-0.5 text-[10px] font-bold text-amber-600 shrink-0">
                                        <FaStar className="text-amber-500 text-[9px]" />
                                        {movie.vote_average ? Number(movie.vote_average).toFixed(1) : "7.5"}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-gray-500 truncate mt-0.5">
                                      {(movie.genres || []).slice(0, 2).join(" • ") || "Cinema"}
                                    </p>
                                  </div>

                                  <button
                                    type="button"
                                    onClick={() => handleMovieClick(movie.id)}
                                    className="mt-1.5 w-full flex items-center justify-center gap-1 bg-red-600 hover:bg-red-700 text-white text-[10px] font-bold py-1 px-2 rounded-lg transition-colors cursor-pointer shadow-2xs"
                                  >
                                    <FaTicketAlt className="text-[9px]" /> Book Tickets
                                  </button>
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {/* Suggested follow-up prompt chips */}
                    {msg.suggestedPrompts && msg.suggestedPrompts.length > 0 && (
                      <div className="mt-2.5 pt-2 border-t border-gray-100 flex flex-wrap gap-1.5">
                        {msg.suggestedPrompts.map((prompt, pIdx) => (
                          <button
                            key={pIdx}
                            type="button"
                            onClick={() => handleSendMessage(prompt)}
                            className="bg-gray-100 hover:bg-red-50 text-gray-700 hover:text-red-600 border border-gray-200 text-[10px] font-medium px-2 py-0.5 rounded-full transition-colors cursor-pointer text-left"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>

                  <span className="text-[9px] text-gray-400 mt-1 px-1">
                    {new Date(msg.timestamp).toLocaleTimeString([], {
                      hour: "2-digit",
                      minute: "2-digit",
                    })}
                  </span>
                </div>
              ))}

              {/* Thinking / Typing indicator */}
              {isLoading && (
                <div className="flex items-start gap-2">
                  <div className="w-6 h-6 rounded-full bg-red-100 text-red-600 flex items-center justify-center text-xs shrink-0 mt-0.5">
                    <FaRobot />
                  </div>
                  <div className="bg-white border border-gray-200 rounded-2xl rounded-tl-xs p-3 shadow-xs">
                    <div className="flex items-center gap-1.5 text-xs text-gray-500">
                      <span className="w-1.5 h-1.5 bg-red-600 rounded-full animate-bounce [animation-delay:-0.3s]"></span>
                      <span className="w-1.5 h-1.5 bg-red-600 rounded-full animate-bounce [animation-delay:-0.15s]"></span>
                      <span className="w-1.5 h-1.5 bg-red-600 rounded-full animate-bounce"></span>
                      <span className="text-[11px] font-medium text-gray-400 ml-1">
                        Finding movie recommendations...
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>

            {/* Input Bar */}
            <div className="p-3 bg-white border-t border-gray-200">
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  handleSendMessage();
                }}
                className="flex items-center gap-2"
              >
                <input
                  ref={inputRef}
                  type="text"
                  value={inputText}
                  onChange={(e) => setInputText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Ask for comedy, action, snacks, IMAX..."
                  disabled={isLoading}
                  className="flex-1 bg-gray-50 border border-gray-300 focus:border-red-500 focus:bg-white text-gray-900 rounded-full px-4 py-2 text-xs outline-none transition-colors"
                />

                <button
                  type="submit"
                  disabled={!inputText.trim() || isLoading}
                  className={`p-2.5 rounded-full text-white transition-all shadow-xs cursor-pointer ${
                    inputText.trim() && !isLoading
                      ? "bg-red-600 hover:bg-red-700 scale-105"
                      : "bg-gray-300 cursor-not-allowed"
                  }`}
                  title="Send query"
                >
                  <FaPaperPlane className="text-xs" />
                </button>
              </form>
              <p className="text-[10px] text-gray-400 text-center mt-1.5">
                CineBot AI • Real-time movie recommendations &amp; booking concierge
              </p>
            </div>
          </div>
        )}
      </div>
    </>
  );
};

export default Chatbot;
