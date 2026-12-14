import React, { useState, useEffect, useMemo } from "react";
import { Dialog, Transition } from "@headlessui/react";
import { Fragment } from "react";
import { useNavigate } from "react-router-dom";
import {
  createBooking,
  createFoodOrder,
  getFoodItems,
  getCurrentUserId,
  getShowDetails,
  bookShowSeats,
  checkActiveBooking,
  getSeatRecommendations,
  getPromoCodes,
  validatePromoCode,
  formatLocalDate,
  isShowInFuture,
} from "../../services/api";

// Fallback initial food items for instant rendering
const DEFAULT_FOOD_ITEMS = [
  {
    _id: "food_1",
    name: "Classic Salted Popcorn (Small)",
    category: "Popcorn",
    price: 160,
    imageUrl:
      "https://images.unsplash.com/photo-1578849278619-e73505e9610f?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_2",
    name: "Golden Cheese Popcorn (Medium)",
    category: "Popcorn",
    price: 220,
    imageUrl:
      "https://images.unsplash.com/photo-1585647347384-2593bc35786b?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_3",
    name: "Caramel & Cheese Crunch Tub (Large)",
    category: "Popcorn",
    price: 290,
    imageUrl:
      "https://images.unsplash.com/photo-1505686994434-e3cc5abf1330?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_4",
    name: "Butter Blast Popcorn (Jumbo)",
    category: "Popcorn",
    price: 330,
    imageUrl:
      "https://images.unsplash.com/photo-1572177191856-3cde618dee1f?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_5",
    name: "Crispy Nachos with Warm Cheese Dip",
    category: "Snacks",
    price: 190,
    imageUrl:
      "https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_6",
    name: "Loaded Mexican Salsa Nachos",
    category: "Snacks",
    price: 220,
    imageUrl:
      "https://images.unsplash.com/photo-1582169296194-e4d644c48063?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_7",
    name: "Peri Peri Crinkle Fries",
    category: "Snacks",
    price: 180,
    imageUrl:
      "https://images.unsplash.com/photo-1573080496219-bb080dd4f877?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_8",
    name: "Classic Chicken / Veg Hot Dog",
    category: "Snacks",
    price: 200,
    imageUrl:
      "https://images.unsplash.com/photo-1619740455993-9e612b1af08a?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_9",
    name: "Choco Lava Molten Cake",
    category: "Snacks",
    price: 140,
    imageUrl:
      "https://images.unsplash.com/photo-1606313564200-e75d5e30476c?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_10",
    name: "Coca Cola Fountain Drink (500ml)",
    category: "Beverages",
    price: 110,
    imageUrl:
      "https://images.unsplash.com/photo-1622483767028-3f66f32aef97?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_11",
    name: "Sprite Chill Drink (500ml)",
    category: "Beverages",
    price: 110,
    imageUrl:
      "https://images.unsplash.com/photo-1625772299848-391b6a87d7b3?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_12",
    name: "Iced Hazelnut Cold Coffee",
    category: "Beverages",
    price: 150,
    imageUrl:
      "https://images.unsplash.com/photo-1517701550927-30cf4ba1dba5?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_13",
    name: "Movie Buff Combo (Large Popcorn + 2 Cokes)",
    category: "Combos",
    price: 430,
    imageUrl:
      "https://images.unsplash.com/photo-1585647347483-22b66260dfff?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
  {
    _id: "food_14",
    name: "Nachos & Soda Duo (Cheese Nachos + Coke)",
    category: "Combos",
    price: 280,
    imageUrl:
      "https://images.unsplash.com/photo-1513456852971-30c0b8199d4d?w=400&auto=format&fit=crop&q=60",
    available: true,
  },
];

const CATEGORIES = ["All", "Combos", "Popcorn", "Snacks", "Beverages"];
const SEAT_ROWS = ["A", "B", "C", "D", "E", "F"];
const SEAT_COLS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const COMPANION_OPTIONS = [
  { id: "solo", label: "Solo", emoji: "👤", defaultSize: 1, desc: "Center sweet-spot seat" },
  { id: "couple", label: "Couple", emoji: "💑", defaultSize: 2, desc: "Cozy 2-seat prime pair" },
  { id: "family", label: "Family", emoji: "👨‍👩‍👧‍👦", defaultSize: 4, desc: "Easy aisle rows (B–D)" },
  { id: "friends", label: "Friends", emoji: "🎉", defaultSize: 4, desc: "Top-center group row" },
];

const PaymentModel = ({ setIsOpen, isOpen, price, movie, selectedShow: propShow }) => {
  const navigate = useNavigate();

  // Steps: "checkout" | "confirmation"
  const [step, setStep] = useState("checkout");

  // Show & Seat Selection State
  const [currentShow, setCurrentShow] = useState(propShow || null);
  const [selectedSeats, setSelectedSeats] = useState([]);

  // Food Items State
  const [foodItems, setFoodItems] = useState(DEFAULT_FOOD_ITEMS);
  const [foodQuantities, setFoodQuantities] = useState({});
  const [activeCategory, setActiveCategory] = useState("All");

  // Confirmed Order State for Combined Receipt
  const [receiptData, setReceiptData] = useState(null);

  // Promo Code / Offers State
  const [availablePromos, setAvailablePromos] = useState([]);
  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState(null);
  const [promoFeedback, setPromoFeedback] = useState(null);
  const [isApplyingPromo, setIsApplyingPromo] = useState(false);

  // Ticket delivery email state
  const [recipientEmail, setRecipientEmail] = useState("");

  // Existing active booking disclaimer state
  const [existingBooking, setExistingBooking] = useState(null);

  // Seat booking mode: "ai" (AI Recommended) | "manual" (Manual Selection)
  const [bookingMode, setBookingMode] = useState("ai");

  // AI Seat Recommendation state
  const [companionType, setCompanionType] = useState("couple");
  const [groupSize, setGroupSize] = useState(2);
  const [seatRec, setSeatRec] = useState(null);
  const [isLoadingSeatRec, setIsLoadingSeatRec] = useState(false);
  const [recOptionIndex, setRecOptionIndex] = useState(0);

  const fetchSeatRecommendation = async (
    targetSize = groupSize,
    autoApply = false,
    showData = currentShow,
    targetCompanion = companionType
  ) => {
    setIsLoadingSeatRec(true);
    try {
      const res = await getSeatRecommendations({
        userId: getCurrentUserId(),
        showId: showData?._id || "",
        groupSize: targetSize,
        companionType: targetCompanion,
        bookedSeats: showData?.bookedSeats || [],
      });
      if (res && res.success) {
        setSeatRec(res);
        setRecOptionIndex(0);
        if (autoApply && Array.isArray(res.recommendedSeats) && res.recommendedSeats.length > 0) {
          setSelectedSeats(res.recommendedSeats);
        }
      }
    } catch (err) {
      console.warn("AI seat recommendation warning:", err);
    } finally {
      setIsLoadingSeatRec(false);
    }
  };

  useEffect(() => {
    if (isOpen && movie?.id) {
      const userId = getCurrentUserId();
      checkActiveBooking(userId, movie.id)
        .then((res) => {
          if (res && res.hasActiveBooking && res.booking) {
            setExistingBooking(res.booking);
          } else {
            setExistingBooking(null);
          }
        })
        .catch((err) => console.warn("Check active booking notice in modal:", err));
    }
  }, [isOpen, movie?.id]);

  // Sync propShow and fetch freshest bookedSeats + AI seat recommendations
  useEffect(() => {
    if (!isOpen) return;

    if (propShow) {
      setCurrentShow(propShow);
      if (propShow._id) {
        getShowDetails(propShow._id)
          .then((res) => {
            const latestShow = res && res.show ? res.show : propShow;
            setCurrentShow(latestShow);
            fetchSeatRecommendation(groupSize, false, latestShow, companionType);
          })
          .catch((err) => {
            console.warn("Show details fetch warning:", err);
            fetchSeatRecommendation(groupSize, false, propShow, companionType);
          });
      } else {
        fetchSeatRecommendation(groupSize, false, propShow, companionType);
      }
    } else {
      fetchSeatRecommendation(groupSize, false, null, companionType);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [propShow, isOpen]);

  // Active AI-suggested option (primary + alternates)
  const activeSuggestedOption = useMemo(() => {
    if (!seatRec) return null;
    if (recOptionIndex === 0) {
      return {
        seats: seatRec.recommendedSeats || [],
        zone: seatRec.zone,
        reason: seatRec.reason,
      };
    }
    const alt = seatRec.alternateOptions?.[recOptionIndex - 1];
    if (!alt) {
      return {
        seats: seatRec.recommendedSeats || [],
        zone: seatRec.zone,
        reason: seatRec.reason,
      };
    }
    return {
      seats: alt.seats || [],
      zone: alt.zone,
      reason: `Alternative ${alt.zone} pick (Row ${alt.primaryRow}) with contiguous seating.`,
    };
  }, [seatRec, recOptionIndex]);

  const aiSuggestedSet = useMemo(() => {
    return new Set(activeSuggestedOption?.seats || []);
  }, [activeSuggestedOption]);

  const handleApplyAiSeats = () => {
    if (activeSuggestedOption?.seats?.length > 0) {
      setSelectedSeats(
        activeSuggestedOption.seats.filter((s) => !bookedSet.has(s))
      );
    } else {
      fetchSeatRecommendation(groupSize, true, currentShow, companionType);
    }
  };

  const handleSelectCompanion = (option) => {
    setCompanionType(option.id);
    setGroupSize(option.defaultSize);
    fetchSeatRecommendation(option.defaultSize, true, currentShow, option.id);
  };

  const handleCycleAiOption = () => {
    const totalOptions = 1 + (seatRec?.alternateOptions?.length || 0);
    if (totalOptions <= 1) return;
    const nextIdx = (recOptionIndex + 1) % totalOptions;
    setRecOptionIndex(nextIdx);
    const nextSeats =
      nextIdx === 0
        ? seatRec.recommendedSeats
        : seatRec.alternateOptions?.[nextIdx - 1]?.seats;
    if (Array.isArray(nextSeats) && nextSeats.length > 0) {
      setSelectedSeats(nextSeats.filter((s) => !bookedSet.has(s)));
    }
  };

  // Set of booked seats for active show
  const bookedSet = useMemo(() => {
    return new Set(currentShow?.bookedSeats || []);
  }, [currentShow?.bookedSeats]);

  // Keep selected seats valid against real-time booked seats
  useEffect(() => {
    if (isOpen) {
      setSelectedSeats((prev) => prev.filter((s) => !bookedSet.has(s)));
    }
  }, [isOpen, bookedSet]);

  const toggleSeat = (seatId) => {
    if (bookedSet.has(seatId)) return;
    setSelectedSeats((prev) => {
      if (prev.includes(seatId)) {
        return prev.filter((s) => s !== seatId);
      } else {
        return [...prev, seatId];
      }
    });
  };

  // Fetch food items from backend when modal opens
  useEffect(() => {
    if (isOpen) {
      setStep("checkout");
      getFoodItems()
        .then((res) => {
          if (res && res.items && res.items.length > 0) {
            setFoodItems(res.items);
          }
        })
        .catch((err) => console.warn("Could not fetch remote food items:", err));
    }
  }, [isOpen]);

  const closeModal = () => {
    setIsOpen(false);
    setStep("checkout");
  };

  // Quantity helpers
  const handleIncrease = (id) => {
    setFoodQuantities((prev) => ({
      ...prev,
      [id]: (prev[id] || 0) + 1,
    }));
  };

  const handleDecrease = (id) => {
    setFoodQuantities((prev) => {
      const current = prev[id] || 0;
      if (current <= 1) {
        const copy = { ...prev };
        delete copy[id];
        return copy;
      }
      return { ...prev, [id]: current - 1 };
    });
  };

  // Filtered food items by category
  const filteredFoodItems = useMemo(() => {
    if (activeCategory === "All") return foodItems;
    return foodItems.filter((it) => it.category === activeCategory);
  }, [foodItems, activeCategory]);

  // Selected food items array
  const selectedFoodList = useMemo(() => {
    return Object.entries(foodQuantities)
      .map(([id, qty]) => {
        const item = foodItems.find((it) => it._id === id || it.id === id);
        if (!item || qty <= 0) return null;
        return {
          foodItemId: item._id || item.id,
          name: item.name,
          quantity: qty,
          price: item.price,
          subtotal: item.price * qty,
        };
      })
      .filter(Boolean);
  }, [foodQuantities, foodItems]);

  // Running Food Subtotal
  const foodSubtotal = useMemo(() => {
    return selectedFoodList.reduce((sum, it) => sum + it.subtotal, 0);
  }, [selectedFoodList]);

  // Dynamic Ticket Price calculation based on seat count
  const seatUnitPrice = currentShow?.price || 250;
  const effectiveTicketPrice = currentShow
    ? selectedSeats.length * seatUnitPrice
    : (price || 250);

  // Grand Total: Ticket Price + Food Subtotal
  const grandTotal = effectiveTicketPrice + foodSubtotal;
  const discountAmount = appliedPromo?.discountAmount || 0;
  const finalGrandTotal = Math.max(0, grandTotal - discountAmount);

  // Load available promo offers & default email when modal opens
  useEffect(() => {
    if (!isOpen) return;
    try {
      const storedUser = JSON.parse(localStorage.getItem("user") || "null");
      setRecipientEmail(storedUser?.email || "");
    } catch (e) {
      setRecipientEmail("");
    }
    getPromoCodes()
      .then((res) => {
        if (res && Array.isArray(res.promos)) {
          setAvailablePromos(res.promos);
        }
      })
      .catch(() => {});
  }, [isOpen]);

  // Re-validate applied promo whenever ticket/food totals change
  useEffect(() => {
    if (!appliedPromo?.code) return;
    validatePromoCode({
      code: appliedPromo.code,
      ticketAmount: effectiveTicketPrice,
      foodAmount: foodSubtotal,
    }).then((res) => {
      if (res && res.valid) {
        setAppliedPromo({
          code: res.promo.code,
          title: res.promo.title,
          discountAmount: res.discountAmount,
        });
      } else {
        setAppliedPromo(null);
        setPromoFeedback({
          type: "error",
          message: res?.message || "Promo removed as order no longer meets criteria.",
        });
      }
    });
  }, [effectiveTicketPrice, foodSubtotal, appliedPromo?.code]);

  const handleApplyPromo = async (codeOverride = null) => {
    const codeToTry = (codeOverride ?? promoInput).trim().toUpperCase();
    if (!codeToTry) {
      setPromoFeedback({ type: "error", message: "Enter a promo code first." });
      return;
    }
    setIsApplyingPromo(true);
    setPromoFeedback(null);
    const res = await validatePromoCode({
      code: codeToTry,
      ticketAmount: effectiveTicketPrice,
      foodAmount: foodSubtotal,
    });
    setIsApplyingPromo(false);

    if (res && res.valid) {
      setPromoInput(res.promo.code);
      setAppliedPromo({
        code: res.promo.code,
        title: res.promo.title,
        discountAmount: res.discountAmount,
      });
      setPromoFeedback({ type: "success", message: res.message });
    } else {
      setAppliedPromo(null);
      setPromoFeedback({
        type: "error",
        message: res?.message || "Invalid promo code.",
      });
    }
  };

  const handleRemovePromo = () => {
    setAppliedPromo(null);
    setPromoInput("");
    setPromoFeedback(null);
  };

  // Process Completed Booking & Food Order
  const processBookingAndFoodOrder = async () => {
    if (selectedSeats.length === 0) {
      alert("Please select at least 1 seat to continue.");
      return;
    }

    try {
      const userId = getCurrentUserId();

      // Resolve genre names
      let genres = [];
      if (Array.isArray(movie?.genres)) {
        genres = movie.genres
          .map((g) => (typeof g === "string" ? g : g.name))
          .filter(Boolean);
      } else if (Array.isArray(movie?.genre_ids)) {
        const TMDB_MAP = {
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
        genres = movie.genre_ids.map((id) => TMDB_MAP[id]).filter(Boolean);
      }

      // 1. Reserve seats on the Show in backend (blocking double-booking across all accounts)
      if (currentShow?._id && selectedSeats.length > 0) {
        try {
          await bookShowSeats(currentShow._id, selectedSeats);
        } catch (seatErr) {
          console.error("Seat booking error:", seatErr);
          alert(
            `Booking Failed: Seat(s) ${selectedSeats.join(
              ", "
            )} are already booked by another user for this showtime. Please select different seats.`
          );
          // Refresh show details so booked seats show as disabled immediately
          if (currentShow._id) {
            getShowDetails(currentShow._id)
              .then((res) => {
                if (res && res.show) {
                  setCurrentShow(res.show);
                }
              })
              .catch(() => {});
          }
          setSelectedSeats([]);
          return; // ABORT BOOKING FLOW!
        }
      }

      // 2. Save Movie Booking
      const bookingPayload = {
        userId: userId,
        movieId: String(movie?.id || "unknown"),
        movieTitle: movie?.original_title || movie?.title || "Movie Booking",
        genres: genres,
        posterPath: movie?.poster_path || "",
        showId: currentShow?._id ? String(currentShow._id) : "",
        theatre: currentShow?.theatre || "PVR Cinemas: Forum Mall",
        date: currentShow?.date || formatLocalDate(new Date()),
        time: currentShow?.time || "11:59 PM",
        showtime: currentShow?.time || "11:59 PM",
        seats: selectedSeats,
        originalAmount: grandTotal,
        promoCode: appliedPromo?.code || "",
        discountAmount: discountAmount,
        totalAmount: finalGrandTotal,
        userEmail: recipientEmail.trim(),
        foodOrder:
          selectedFoodList.length > 0
            ? {
                items: selectedFoodList.map((it) => ({
                  name: it.name,
                  quantity: it.quantity,
                  price: it.price,
                })),
                totalAmount: foodSubtotal,
              }
            : null,
      };

      const bookingRes = await createBooking(bookingPayload);
      const savedBooking = bookingRes?.booking || {
        _id: `b_${Date.now()}`,
        ...bookingPayload,
        bookedAt: new Date(),
      };

      // 3. If food items were selected, link & save Food Order
      let savedFoodOrder = null;
      if (selectedFoodList.length > 0) {
        const foodOrderPayload = {
          userId: userId,
          bookingId: String(savedBooking._id),
          items: selectedFoodList.map((it) => ({
            foodItemId: it.foodItemId,
            name: it.name,
            quantity: it.quantity,
            price: it.price,
          })),
          totalAmount: foodSubtotal,
        };

        try {
          const foodRes = await createFoodOrder(foodOrderPayload);
          savedFoodOrder = foodRes?.foodOrder || foodOrderPayload;
        } catch (foodErr) {
          console.warn("Food order creation warning:", foodErr);
          savedFoodOrder = foodOrderPayload;
        }
      }

      // 4. Set Receipt Data and Transition to Confirmation Screen
      setReceiptData({
        booking: savedBooking,
        foodOrder: savedFoodOrder,
        foodItems: selectedFoodList,
        ticketPrice: effectiveTicketPrice,
        foodSubtotal: foodSubtotal,
        originalTotal: grandTotal,
        promoCode: appliedPromo?.code || "",
        discountAmount: discountAmount,
        grandTotal: finalGrandTotal,
        emailStatus: bookingRes?.emailStatus || null,
      });

      setStep("confirmation");
    } catch (err) {
      console.error("Booking and payment processing error:", err);
      alert("Payment Successful! Booking has been recorded.");
      closeModal();
    }
  };

  // Launch Razorpay with combined total (Ticket + Food)
  const launchRazorPay = async () => {
    if (currentShow?.date && !isShowInFuture(currentShow.date, currentShow.time)) {
      alert(
        "Booking Closed: This showtime has already started or passed. Please select a future date & upcoming showtime."
      );
      closeModal();
      return;
    }

    if (selectedSeats.length === 0) {
      alert("Please select at least 1 seat to continue.");
      return;
    }

    // Pre-validate seats with backend to verify no other account has booked them
    if (currentShow?._id) {
      try {
        const fresh = await getShowDetails(currentShow._id);
        if (fresh && fresh.show) {
          setCurrentShow(fresh.show);
          const alreadyTaken = selectedSeats.filter((s) =>
            (fresh.show.bookedSeats || []).includes(s)
          );
          if (alreadyTaken.length > 0) {
            alert(
              `Seat(s) ${alreadyTaken.join(
                ", "
              )} have just been booked by another user. Please select other available seats.`
            );
            setSelectedSeats((prev) =>
              prev.filter((s) => !alreadyTaken.includes(s))
            );
            return;
          }
        }
      } catch (err) {
        console.warn("Pre-payment seat validation notice:", err);
      }
    }

    const options = {
      key: process.env.REACT_APP_RAZORPAY_KEY,
      amount: finalGrandTotal * 100, // Amount in paise
      currency: "INR",
      name: "Book My Show Clone",
      description: `Tickets (${selectedSeats.length} seats: ₹${effectiveTicketPrice}) + Snacks (₹${foodSubtotal})`,
      image:
        "https://i.ibb.co/zPBYW3H/imgbin-bookmyshow-office-android-ticket-png.png",
      handler: async () => {
        await processBookingAndFoodOrder();
      },
      theme: { color: "#c4242d" },
    };

    if (typeof window.Razorpay === "function") {
      try {
        const razorPay = new window.Razorpay(options);
        razorPay.open();
      } catch (e) {
        console.warn("Razorpay launch error, completing booking directly:", e);
        processBookingAndFoodOrder();
      }
    } else {
      console.warn("Razorpay script not loaded, completing demo booking directly");
      processBookingAndFoodOrder();
    }
  };

  const handleFinishAndGoHome = () => {
    closeModal();
    navigate("/");
    window.location.reload();
  };

  return (
    <>
      <Transition appear show={isOpen} as={Fragment}>
        <Dialog as="div" className="relative z-50" onClose={closeModal}>
          <Transition.Child
            as={Fragment}
            enter="ease-out duration-300"
            enterFrom="opacity-0"
            enterTo="opacity-100"
            leave="ease-in duration-200"
            leaveFrom="opacity-100"
            leaveTo="opacity-0"
          >
            <div className="fixed inset-0 bg-black/60 backdrop-blur-sm" />
          </Transition.Child>

          <div className="fixed inset-0 overflow-y-auto">
            <div className="flex min-h-full items-center justify-center p-3 md:p-6 text-center">
              <Transition.Child
                as={Fragment}
                enter="ease-out duration-300"
                enterFrom="opacity-0 scale-95"
                enterTo="opacity-100 scale-100"
                leave="ease-in duration-200"
                leaveFrom="opacity-100 scale-100"
                leaveTo="opacity-0 scale-95"
              >
                <Dialog.Panel className="w-full max-w-3xl transform overflow-hidden rounded-2xl bg-white p-4 md:p-6 text-left align-middle shadow-2xl transition-all">
                  {step === "checkout" ? (
                    /* ========================================================= */
                    /* STEP 1: FOOD PRE-BOOKING & CHECKOUT STEP                  */
                    /* ========================================================= */
                    <div>
                      {/* Modal Header */}
                      <div className="flex items-start justify-between border-b pb-3 mb-4">
                        <div>
                          <Dialog.Title
                            as="h3"
                            className="text-xl font-bold text-gray-900"
                          >
                            Select Seats &amp; Checkout
                          </Dialog.Title>
                          <p className="text-xs text-gray-500 mt-0.5">
                            {movie?.original_title || movie?.title} • {currentShow?.theatre || "PVR Cinemas"} • {currentShow?.date || "Today"} {currentShow?.time || "07:30 PM"} ({currentShow?.screen || "Audi 1"})
                          </p>
                        </div>
                        <button
                          onClick={closeModal}
                          className="text-gray-400 hover:text-gray-600 p-1"
                        >
                          <svg
                            className="w-5 h-5"
                            fill="none"
                            stroke="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              strokeWidth="2"
                              d="M6 18L18 6M6 6l12 12"
                            />
                          </svg>
                        </button>
                      </div>

                      {/* Disclaimer banner if user already booked this movie */}
                      {existingBooking && (
                        <div className="bg-amber-50 border-l-4 border-amber-500 rounded-r-xl p-3 mb-4 flex items-start gap-2.5 shadow-xs">
                          <span className="text-lg">⚠️</span>
                          <div className="text-xs text-amber-950 leading-relaxed">
                            <span className="font-bold block">
                              Disclaimer: You already have a confirmed booking for this movie!
                            </span>
                            <p className="text-amber-800 mt-0.5">
                              Booking <b>#BMS-{(existingBooking._id || "").slice(-8).toUpperCase()}</b> for{" "}
                              <b>{existingBooking.date}</b> ({existingBooking.time || existingBooking.showtime}) at{" "}
                              <b>{existingBooking.theatre}</b> (Seats: {(existingBooking.seats || []).join(", ")}).
                            </p>
                            <p className="text-[11px] text-amber-700 font-medium mt-1">
                              Continuing will book additional seats for this movie showtime.
                            </p>
                          </div>
                        </div>
                      )}

                      {/* Interactive Seat Selection Section */}
                      <div className="bg-gray-50 border border-gray-200 rounded-xl p-3 md:p-4 mb-4">
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 pb-2 border-b border-gray-200">
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-bold uppercase tracking-wider text-gray-700 bg-white border border-gray-300 px-2 py-0.5 rounded shadow-2xs">
                              {currentShow?.screen || "Audi 1"}
                            </span>
                            <span className="text-xs text-gray-500">
                              ₹{seatUnitPrice}/seat • {60 - bookedSet.size} seats available
                            </span>
                          </div>

                          {/* Selected Seats Chips */}
                          <div className="flex items-center gap-1.5 flex-wrap">
                            <span className="text-xs font-semibold text-gray-600">Selected:</span>
                            {selectedSeats.length > 0 ? (
                              selectedSeats.map((seat) => (
                                <button
                                  key={seat}
                                  type="button"
                                  onClick={() => toggleSeat(seat)}
                                  className="cursor-pointer bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold px-2 py-0.5 rounded flex items-center gap-1 transition-colors shadow-2xs"
                                  title="Click to remove"
                                >
                                  {seat} <span className="text-[9px]">×</span>
                                </button>
                              ))
                            ) : (
                              <span className="text-xs text-red-500 font-semibold italic">
                                None selected (click seats below)
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Booking Mode Toggle: AI Recommended vs Manual Seat Picker */}
                        <div className="grid grid-cols-2 gap-2 mb-3">
                          <button
                            type="button"
                            onClick={() => {
                              setBookingMode("ai");
                              fetchSeatRecommendation(groupSize, true, currentShow, companionType);
                            }}
                            className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              bookingMode === "ai"
                                ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                                : "bg-white text-gray-700 border-gray-200 hover:border-indigo-300 hover:bg-indigo-50/40"
                            }`}
                          >
                            <span className="text-base">🤖</span>
                            <div>
                              <div className="text-xs font-bold leading-tight">
                                AI Seat Recommendation
                              </div>
                              <div
                                className={`text-[10px] ${
                                  bookingMode === "ai" ? "text-indigo-100" : "text-gray-500"
                                }`}
                              >
                                Smart pick for Family, Friends &amp; Group Size
                              </div>
                            </div>
                          </button>

                          <button
                            type="button"
                            onClick={() => setBookingMode("manual")}
                            className={`flex items-center justify-center gap-2 p-2.5 rounded-xl border text-left transition-all cursor-pointer ${
                              bookingMode === "manual"
                                ? "bg-gray-900 text-white border-gray-900 shadow-sm"
                                : "bg-white text-gray-700 border-gray-200 hover:border-gray-400 hover:bg-gray-100/60"
                            }`}
                          >
                            <span className="text-base">🖐️</span>
                            <div>
                              <div className="text-xs font-bold leading-tight">
                                Manual Seat Selection
                              </div>
                              <div
                                className={`text-[10px] ${
                                  bookingMode === "manual" ? "text-gray-300" : "text-gray-500"
                                }`}
                              >
                                Choose your own seats directly on map
                              </div>
                            </div>
                          </button>
                        </div>

                        {bookingMode === "ai" ? (
                          /* AI SEAT ASSISTANT PANEL */
                          <div className="bg-gradient-to-br from-indigo-50 via-purple-50 to-white border border-indigo-200 rounded-xl p-3.5 mb-3 shadow-2xs">
                            {/* Step 1: Companion Type (Solo / Couple / Family / Friends) */}
                            <div className="mb-3">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900 block mb-1.5">
                                1. Who are you booking for?
                              </span>
                              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                                {COMPANION_OPTIONS.map((opt) => {
                                  const isActive = companionType === opt.id;
                                  return (
                                    <button
                                      key={opt.id}
                                      type="button"
                                      onClick={() => handleSelectCompanion(opt)}
                                      className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                                        isActive
                                          ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                                          : "bg-white text-gray-800 border-indigo-200 hover:border-indigo-400"
                                      }`}
                                    >
                                      <div className="flex items-center gap-1.5 text-xs font-bold">
                                        <span>{opt.emoji}</span>
                                        <span>{opt.label}</span>
                                      </div>
                                      <div
                                        className={`text-[10px] mt-0.5 truncate ${
                                          isActive ? "text-indigo-100" : "text-gray-500"
                                        }`}
                                      >
                                        {opt.desc}
                                      </div>
                                    </button>
                                  );
                                })}
                              </div>
                            </div>

                            {/* Step 2: Group Size & Action Buttons */}
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-indigo-200/70">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-indigo-900">
                                  2. Group Size:
                                </span>
                                <div className="flex items-center gap-1">
                                  {[1, 2, 3, 4, 5, 6, 7, 8].map((num) => (
                                    <button
                                      key={num}
                                      type="button"
                                      onClick={() => {
                                        setGroupSize(num);
                                        fetchSeatRecommendation(
                                          num,
                                          true,
                                          currentShow,
                                          companionType
                                        );
                                      }}
                                      className={`w-6 h-6 rounded-md text-[11px] font-bold transition-all cursor-pointer ${
                                        groupSize === num
                                          ? "bg-indigo-600 text-white shadow-xs"
                                          : "bg-white text-gray-700 border border-indigo-200 hover:border-indigo-400"
                                      }`}
                                      title={`Recommend ${num} seat(s)`}
                                    >
                                      {num}
                                    </button>
                                  ))}
                                </div>
                              </div>

                              <div className="flex items-center gap-1.5">
                                {seatRec?.alternateOptions?.length > 0 && (
                                  <button
                                    type="button"
                                    onClick={handleCycleAiOption}
                                    className="text-[11px] font-semibold text-indigo-700 bg-white border border-indigo-200 hover:bg-indigo-100 px-2.5 py-1 rounded-lg transition-colors cursor-pointer"
                                  >
                                    Next Option ({recOptionIndex + 1}/
                                    {1 + seatRec.alternateOptions.length})
                                  </button>
                                )}
                                <button
                                  type="button"
                                  disabled={isLoadingSeatRec || 60 - bookedSet.size === 0}
                                  onClick={handleApplyAiSeats}
                                  className="text-[11px] font-bold text-white bg-indigo-600 hover:bg-indigo-700 disabled:bg-gray-300 px-3 py-1 rounded-lg shadow-2xs transition-colors cursor-pointer"
                                >
                                  {isLoadingSeatRec
                                    ? "Finding..."
                                    : activeSuggestedOption?.seats?.length > 0
                                    ? `Select ${activeSuggestedOption.seats.join(", ")}`
                                    : "Pick Best Seats"}
                                </button>
                              </div>
                            </div>

                            {/* AI Reasoning Output */}
                            {activeSuggestedOption && (
                              <div className="mt-2.5 pt-2 border-t border-indigo-200/70 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                                <span className="text-indigo-950 font-medium">
                                  <span className="font-bold text-indigo-700">
                                    ✨ {activeSuggestedOption.zone}:
                                  </span>{" "}
                                  {activeSuggestedOption.reason}
                                </span>
                                <div className="flex items-center gap-1.5">
                                  {seatRec?.preferenceSummary?.hasHistory && (
                                    <span className="text-[10px] bg-white/90 text-indigo-700 border border-indigo-200 px-2 py-0.5 rounded-full font-semibold">
                                      Adapted to {seatRec.preferenceSummary.totalHistoricalSeats} past seat(s)
                                    </span>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => setBookingMode("manual")}
                                    className="text-[10px] text-gray-600 hover:text-gray-900 underline font-semibold cursor-pointer"
                                  >
                                    Tweak Manually
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        ) : (
                          /* MANUAL MODE BANNER */
                          <div className="bg-white border border-gray-200 rounded-xl px-3.5 py-2.5 mb-3 flex flex-wrap items-center justify-between gap-2">
                            <div className="text-xs text-gray-700">
                              <span className="font-bold text-gray-900">Manual Seat Mode:</span>{" "}
                              Click any available white seat below to build your custom selection.
                            </div>
                            <div className="flex items-center gap-2">
                              {selectedSeats.length > 0 && (
                                <button
                                  type="button"
                                  onClick={() => setSelectedSeats([])}
                                  className="text-[11px] font-bold text-red-600 hover:text-red-700 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded-lg border border-red-200 transition-colors cursor-pointer"
                                >
                                  Clear ({selectedSeats.length})
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => {
                                  setBookingMode("ai");
                                  fetchSeatRecommendation(
                                    groupSize,
                                    true,
                                    currentShow,
                                    companionType
                                  );
                                }}
                                className="text-[11px] font-bold text-indigo-600 hover:text-indigo-700 underline cursor-pointer"
                              >
                                Try AI Seat Pick instead
                              </button>
                            </div>
                          </div>
                        )}

                        {/* Cinema Screen Indicator */}
                        <div className="w-full flex flex-col items-center mb-3">
                          <div className="w-3/4 h-2 bg-gradient-to-r from-transparent via-red-500 to-transparent rounded-full shadow-sm mb-1 opacity-70"></div>
                          <span className="text-[10px] uppercase tracking-widest text-gray-400 font-bold">
                            All Eyes This Way Please (Screen)
                          </span>
                        </div>

                        {/* Seat Matrix Grid */}
                        <div className="overflow-x-auto pb-2 flex justify-center no-scrollbar">
                          <div className="inline-block min-w-max">
                            {SEAT_ROWS.map((row) => (
                              <div key={row} className="flex items-center gap-1 sm:gap-1.5 mb-1.5 justify-center">
                                <span className="w-4 text-[11px] font-bold text-gray-400 text-center mr-1">
                                  {row}
                                </span>
                                {SEAT_COLS.map((col) => {
                                  const seatId = `${row}${col}`;
                                  const isBooked = bookedSet.has(seatId);
                                  const isSelected = selectedSeats.includes(seatId);
                                  const isAiSuggested =
                                    bookingMode === "ai" && !isBooked && aiSuggestedSet.has(seatId);

                                  return (
                                    <button
                                      key={seatId}
                                      type="button"
                                      disabled={isBooked}
                                      onClick={() => toggleSeat(seatId)}
                                      title={
                                        isBooked
                                          ? `Seat ${seatId} - Already Booked`
                                          : isAiSuggested
                                          ? `Seat ${seatId} - AI Recommended (${activeSuggestedOption?.zone || "Prime"}) - ₹${seatUnitPrice}`
                                          : `Seat ${seatId} - ₹${seatUnitPrice}`
                                      }
                                      className={`w-6 h-6 sm:w-7 sm:h-7 text-[10px] font-bold rounded flex items-center justify-center transition-all ${
                                        isBooked
                                          ? "bg-gray-200 text-gray-400 border border-gray-200 cursor-not-allowed line-through"
                                          : isSelected
                                          ? "bg-red-600 text-white border border-red-600 shadow-xs scale-105"
                                          : isAiSuggested
                                          ? "bg-indigo-50 text-indigo-700 border-2 border-indigo-500 ring-2 ring-indigo-200 hover:bg-indigo-100 cursor-pointer"
                                          : "bg-white text-gray-700 border border-gray-300 hover:border-red-400 hover:text-red-600 hover:bg-red-50 cursor-pointer"
                                      }`}
                                    >
                                      {col}
                                    </button>
                                  );
                                })}
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Legend & Seat Count Summary */}
                        <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-gray-200 text-xs text-gray-600">
                          <div className="flex items-center gap-3 flex-wrap">
                            <div className="flex items-center gap-1">
                              <div className="w-3.5 h-3.5 rounded border border-gray-300 bg-white"></div>
                              <span className="text-[11px]">Available</span>
                            </div>
                            <div className="flex items-center gap-1">
                              <div className="w-3.5 h-3.5 rounded bg-red-600"></div>
                              <span className="text-[11px]">Selected</span>
                            </div>
                            {bookingMode === "ai" && (
                              <div className="flex items-center gap-1">
                                <div className="w-3.5 h-3.5 rounded bg-indigo-50 border-2 border-indigo-500"></div>
                                <span className="text-[11px] font-semibold text-indigo-700">AI Pick</span>
                              </div>
                            )}
                            <div className="flex items-center gap-1">
                              <div className="w-3.5 h-3.5 rounded bg-gray-200 border border-gray-300 text-gray-500 line-through text-[8px] flex items-center justify-center font-bold">
                                X
                              </div>
                              <span className="text-[11px]">Booked</span>
                            </div>
                          </div>

                          <div className="font-semibold text-gray-800">
                            Tickets:{" "}
                            <span className="text-red-600 font-bold">
                              {selectedSeats.length} × ₹{seatUnitPrice} = ₹{effectiveTicketPrice}
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* Food & Beverages Section Header */}
                      <div className="mb-3">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <span className="text-xl">🍿</span>
                            <div>
                              <h4 className="font-bold text-gray-900 text-base">
                                Add Food &amp; Beverages
                              </h4>
                              <p className="text-xs text-gray-500">
                                Pre-book snacks &amp; drinks delivered to your seat
                                (Optional)
                              </p>
                            </div>
                          </div>
                          {selectedFoodList.length > 0 && (
                            <span className="bg-green-100 text-green-700 text-xs font-bold px-2.5 py-1 rounded-full border border-green-200">
                              {selectedFoodList.length} item(s) selected
                            </span>
                          )}
                        </div>

                        {/* Category Filter Pills */}
                        <div className="flex gap-2 overflow-x-auto py-2 mt-2 no-scrollbar">
                          {CATEGORIES.map((cat) => (
                            <button
                              key={cat}
                              onClick={() => setActiveCategory(cat)}
                              className={`px-3 py-1 rounded-full text-xs font-medium whitespace-nowrap transition-colors ${
                                activeCategory === cat
                                  ? "bg-red-600 text-white shadow-sm"
                                  : "bg-gray-100 text-gray-600 hover:bg-gray-200"
                              }`}
                            >
                              {cat}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Food Items Cards Grid */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-72 overflow-y-auto p-1 border rounded-xl bg-gray-50/50">
                        {filteredFoodItems.map((item) => {
                          const itemId = item._id || item.id;
                          const qty = foodQuantities[itemId] || 0;

                          return (
                            <div
                              key={itemId}
                              className="bg-white border rounded-lg p-2.5 flex items-center justify-between gap-3 shadow-xs hover:shadow-md transition-shadow"
                            >
                              <div className="flex items-center gap-3 min-w-0">
                                <img
                                  src={item.imageUrl}
                                  alt={item.name}
                                  className="w-14 h-14 object-cover rounded-md flex-shrink-0 bg-gray-200"
                                />
                                <div className="min-w-0">
                                  <span className="text-[10px] font-semibold text-red-500 uppercase tracking-wider block">
                                    {item.category}
                                  </span>
                                  <h5 className="text-xs font-bold text-gray-800 truncate" title={item.name}>
                                    {item.name}
                                  </h5>
                                  <p className="text-xs font-semibold text-gray-900 mt-0.5">
                                    ₹ {item.price}
                                  </p>
                                </div>
                              </div>

                              {/* Quantity Selector */}
                              <div className="flex-shrink-0">
                                {qty === 0 ? (
                                  <button
                                    type="button"
                                    onClick={() => handleIncrease(itemId)}
                                    className="border border-red-600 text-red-600 hover:bg-red-600 hover:text-white text-xs font-bold px-3 py-1 rounded-md transition-colors"
                                  >
                                    + ADD
                                  </button>
                                ) : (
                                  <div className="flex items-center gap-1.5 bg-red-50 border border-red-200 rounded-md px-1.5 py-0.5">
                                    <button
                                      type="button"
                                      onClick={() => handleDecrease(itemId)}
                                      className="w-5 h-5 rounded flex items-center justify-center text-red-600 hover:bg-red-200 font-bold text-xs"
                                    >
                                      −
                                    </button>
                                    <span className="text-xs font-bold text-gray-800 w-4 text-center">
                                      {qty}
                                    </span>
                                    <button
                                      type="button"
                                      onClick={() => handleIncrease(itemId)}
                                      className="w-5 h-5 rounded flex items-center justify-center text-red-600 hover:bg-red-200 font-bold text-xs"
                                    >
                                      +
                                    </button>
                                  </div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Selected Food Subtotal Breakdown */}
                      {selectedFoodList.length > 0 && (
                        <div className="mt-3 bg-gray-50 border rounded-lg p-2.5 text-xs">
                          <p className="font-semibold text-gray-700 mb-1">
                            Snacks in Cart:
                          </p>
                          <div className="flex flex-wrap gap-2 text-gray-600">
                            {selectedFoodList.map((f, i) => (
                              <span
                                key={i}
                                className="bg-white border px-2 py-0.5 rounded text-[11px]"
                              >
                                {f.name} × {f.quantity} (₹{f.subtotal})
                              </span>
                            ))}
                          </div>
                        </div>
                      )}

                      {/* Email Delivery Input */}
                      <div className="mt-4 bg-blue-50/70 border border-blue-200 rounded-xl p-3">
                        <label className="block text-xs font-bold text-blue-900 mb-1.5">
                          📧 Send Ticket &amp; Receipt to Email
                        </label>
                        <input
                          type="email"
                          value={recipientEmail}
                          onChange={(e) => setRecipientEmail(e.target.value)}
                          placeholder="Enter your email address for ticket confirmation"
                          className="w-full text-xs px-3 py-2 border border-blue-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-blue-400"
                        />
                      </div>

                      {/* Promo Codes & Offers Section */}
                      <div className="mt-4 bg-gradient-to-r from-amber-50 to-orange-50 border border-amber-200 rounded-xl p-3">
                        <div className="flex items-center justify-between gap-2 mb-2">
                          <span className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                            <span>🏷️</span> Apply Promo Code &amp; Offers
                          </span>
                          {appliedPromo && (
                            <span className="text-[11px] font-bold text-green-700 bg-green-100 border border-green-300 px-2 py-0.5 rounded-full">
                              {appliedPromo.code} Applied (-₹{discountAmount})
                            </span>
                          )}
                        </div>

                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={promoInput}
                            onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                            placeholder="Enter code (e.g. BMS50, MOVIE20, SNACK30)"
                            className="flex-1 text-xs px-3 py-2 border border-amber-300 rounded-lg bg-white focus:outline-none focus:ring-2 focus:ring-red-400 uppercase"
                          />
                          {appliedPromo ? (
                            <button
                              type="button"
                              onClick={handleRemovePromo}
                              className="px-3 py-2 text-xs font-bold text-red-600 bg-white border border-red-300 rounded-lg hover:bg-red-50 transition-colors"
                            >
                              Remove
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={() => handleApplyPromo()}
                              disabled={isApplyingPromo}
                              className="px-4 py-2 text-xs font-bold text-white bg-gray-900 hover:bg-black rounded-lg transition-colors disabled:opacity-50"
                            >
                              {isApplyingPromo ? "Checking..." : "Apply"}
                            </button>
                          )}
                        </div>

                        {promoFeedback && (
                          <p
                            className={`mt-1.5 text-[11px] font-medium ${
                              promoFeedback.type === "success"
                                ? "text-green-700"
                                : "text-red-600"
                            }`}
                          >
                            {promoFeedback.message}
                          </p>
                        )}

                        {availablePromos.length > 0 && (
                          <div className="mt-2 flex flex-wrap gap-1.5">
                            {availablePromos.map((p) => (
                              <button
                                key={p.code}
                                type="button"
                                onClick={() => handleApplyPromo(p.code)}
                                title={p.description}
                                className={`text-[10px] font-semibold px-2 py-1 rounded border transition-colors ${
                                  appliedPromo?.code === p.code
                                    ? "bg-green-600 text-white border-green-600"
                                    : "bg-white text-amber-900 border-amber-300 hover:bg-amber-100"
                                }`}
                              >
                                {p.code} • {p.title}
                              </button>
                            ))}
                          </div>
                        )}
                      </div>

                      {/* Sticky Total & Action Buttons Bar */}
                      <div className="mt-4 pt-3 border-t flex flex-wrap items-center justify-between gap-3">
                        <div>
                          <div className="text-xs text-gray-500">
                            <span>Tickets: ₹{effectiveTicketPrice} ({selectedSeats.length} seats)</span>
                            {foodSubtotal > 0 && (
                              <span className="ml-2 font-medium text-red-600">
                                + Food: ₹{foodSubtotal}
                              </span>
                            )}
                            {discountAmount > 0 && (
                              <span className="ml-2 font-semibold text-green-700">
                                - Promo ({appliedPromo?.code}): ₹{discountAmount}
                              </span>
                            )}
                          </div>
                          <div className="text-xl font-bold text-gray-900 flex items-center gap-2">
                            <span>Total: ₹ {finalGrandTotal}</span>
                            {discountAmount > 0 && (
                              <span className="text-xs text-gray-400 line-through font-normal">
                                ₹ {grandTotal}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={closeModal}
                            className="px-3 py-2 text-xs font-semibold text-gray-600 hover:text-gray-800 border rounded-lg hover:bg-gray-100 transition-colors"
                          >
                            Cancel
                          </button>

                          {selectedSeats.length === 0 ? (
                            <button
                              type="button"
                              disabled
                              className="px-5 py-2.5 text-sm font-bold text-gray-400 bg-gray-200 rounded-lg cursor-not-allowed"
                            >
                              Select Seats
                            </button>
                          ) : foodSubtotal > 0 ? (
                            <button
                              type="button"
                              onClick={launchRazorPay}
                              className="px-5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm transition-colors flex items-center gap-1.5"
                            >
                              <span>Pay ₹ {finalGrandTotal}</span>
                              <span className="text-xs opacity-90 font-normal">
                                (with Snacks)
                              </span>
                            </button>
                          ) : (
                            <button
                              type="button"
                              onClick={launchRazorPay}
                              className="px-5 py-2.5 text-sm font-bold text-white bg-red-600 hover:bg-red-700 rounded-lg shadow-sm transition-colors"
                            >
                              Skip Food &amp; Pay ₹ {finalGrandTotal}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ) : (
                    /* ========================================================= */
                    /* STEP 2: COMBINED BOOKING & FOOD CONFIRMATION RECEIPT       */
                    /* ========================================================= */
                    <div className="py-2 text-center">
                      <div className="w-16 h-16 bg-green-100 text-green-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
                        <svg
                          className="w-10 h-10"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth="2.5"
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </div>

                      <h3 className="text-2xl font-bold text-gray-900">
                        Booking Confirmed!
                      </h3>
                      <p className="text-xs text-gray-500 mt-1">
                        Booking ID: #BMS-
                        {(receiptData?.booking?._id || "SUCCESS")
                          .slice(-8)
                          .toUpperCase()}
                      </p>

                      {/* Receipt Card */}
                      <div className="mt-4 border rounded-xl bg-gray-50 p-4 text-left shadow-xs">
                        {/* Movie Details */}
                        <div className="flex items-start justify-between border-b pb-3 mb-3">
                          <div>
                            <h4 className="font-bold text-gray-900 text-base">
                              {receiptData?.booking?.movieTitle}
                            </h4>
                            <p className="text-xs text-gray-500">
                              {receiptData?.booking?.theatre} •{" "}
                              {receiptData?.booking?.showtime}
                            </p>
                            <p className="text-xs font-semibold text-red-600 mt-1">
                              Seats:{" "}
                              {(receiptData?.booking?.seats || []).join(", ")}
                            </p>
                          </div>
                          <div className="text-right">
                            <span className="text-xs text-gray-500">
                              Ticket Amount
                            </span>
                            <p className="font-bold text-gray-900">
                              ₹ {receiptData?.ticketPrice}
                            </p>
                          </div>
                        </div>

                        {/* Food Order Details (if any) */}
                        {receiptData?.foodItems &&
                        receiptData.foodItems.length > 0 ? (
                          <div className="border-b pb-3 mb-3">
                            <div className="flex items-center justify-between mb-2">
                              <h5 className="font-bold text-xs uppercase tracking-wider text-gray-700 flex items-center gap-1.5">
                                <span>🍿</span> Pre-Booked Snacks &amp; Drinks
                              </h5>
                              <span className="text-xs text-green-600 font-bold bg-green-50 border border-green-200 px-2 py-0.5 rounded">
                                Deliver to Seat
                              </span>
                            </div>

                            <div className="space-y-1">
                              {receiptData.foodItems.map((item, idx) => (
                                <div
                                  key={idx}
                                  className="flex items-center justify-between text-xs text-gray-600"
                                >
                                  <span>
                                    {item.name}{" "}
                                    <span className="font-bold text-gray-800">
                                      × {item.quantity}
                                    </span>
                                  </span>
                                  <span className="font-medium">
                                    ₹ {item.subtotal}
                                  </span>
                                </div>
                              ))}
                            </div>

                            <div className="flex justify-between items-center text-xs font-bold text-gray-800 mt-2 pt-1 border-t border-dashed">
                              <span>Food Subtotal</span>
                              <span>₹ {receiptData?.foodSubtotal}</span>
                            </div>
                          </div>
                        ) : (
                          <div className="border-b pb-2 mb-2 text-xs text-gray-400 italic">
                            No food items pre-booked for this show.
                          </div>
                        )}

                        {/* Promo Discount Line (if applied) */}
                        {receiptData?.discountAmount > 0 && (
                          <div className="flex items-center justify-between text-xs font-semibold text-green-700 border-b pb-2 mb-2">
                            <span>Promo Applied ({receiptData.promoCode})</span>
                            <span>- ₹ {receiptData.discountAmount}</span>
                          </div>
                        )}

                        {/* Grand Total */}
                        <div className="flex items-center justify-between pt-1">
                          <span className="font-bold text-gray-900 text-sm">
                            Grand Total Paid
                          </span>
                          <span className="font-bold text-xl text-red-600">
                            ₹ {receiptData?.grandTotal}
                          </span>
                        </div>
                      </div>

                      {/* Email Receipt Status */}
                      {receiptData?.emailStatus?.sent ? (
                        <div className="mt-3 bg-blue-50 border border-blue-200 rounded-lg p-2.5 text-xs text-blue-800 flex flex-wrap items-center justify-center gap-2">
                          <span>📧</span>
                          <span>
                            Confirmation receipt sent to <b>{receiptData.emailStatus.to}</b>
                          </span>
                          {receiptData.emailStatus.previewUrl && (
                            <a
                              href={receiptData.emailStatus.previewUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="underline font-bold text-blue-700 hover:text-blue-900"
                            >
                              View Email Receipt ↗
                            </a>
                          )}
                        </div>
                      ) : receiptData?.emailStatus?.skipped ? (
                        <div className="mt-3 bg-gray-50 border border-gray-200 rounded-lg p-2.5 text-xs text-gray-600">
                          ℹ️ No email address was entered at checkout, so no email receipt was sent.
                        </div>
                      ) : null}

                      {/* AI Recommendations Update Notice */}
                      <div className="mt-3 bg-red-50 border border-red-200 rounded-lg p-2.5 text-xs text-red-800 flex items-center gap-2">
                        <span className="text-base">✨</span>
                        <span>
                          <b>AI Engine Updated:</b> Your movie recommendations
                          have been refreshed based on this booking!
                        </span>
                      </div>

                      {/* Done Buttons */}
                      <div className="mt-4 flex flex-wrap gap-2 justify-center">
                        <button
                          type="button"
                          onClick={() => {
                            closeModal();
                            navigate("/my-bookings");
                          }}
                          className="bg-red-600 hover:bg-red-700 text-white font-bold px-5 py-2.5 rounded-lg text-sm transition-colors shadow-sm"
                        >
                          View My Bookings
                        </button>
                        <button
                          type="button"
                          onClick={handleFinishAndGoHome}
                          className="border border-red-600 text-red-600 hover:bg-red-50 font-bold px-5 py-2.5 rounded-lg text-sm transition-colors"
                        >
                          Home &amp; Recommendations
                        </button>
                        <button
                          type="button"
                          onClick={closeModal}
                          className="border border-gray-300 hover:bg-gray-100 text-gray-700 font-semibold px-4 py-2.5 rounded-lg text-sm transition-colors"
                        >
                          Close Receipt
                        </button>
                      </div>
                    </div>
                  )}
                </Dialog.Panel>
              </Transition.Child>
            </div>
          </div>
        </Dialog>
      </Transition>
    </>
  );
};

export default PaymentModel;
