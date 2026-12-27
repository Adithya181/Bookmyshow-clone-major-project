require("dns").setDefaultResultOrder("ipv4first");
require("dotenv").config();
const express = require("express");
const cors = require("cors");
const connectDB = require("./config/db");
const { warmUpEmailTransporter } = require("./utils/emailService");

// Routes
const userRoutes = require("./routes/user.routes");
const bookingRoutes = require("./routes/booking.routes");
const recommendationRoutes = require("./routes/recommendation.routes");
const foodRoutes = require("./routes/food.routes");
const showRoutes = require("./routes/show.routes");
const chatbotRoutes = require("./routes/chatbot.routes");
const promoRoutes = require("./routes/promo.routes");
const reviewRoutes = require("./routes/review.routes");

const app = express();
const PORT = process.env.PORT || 5000;

// Enable CORS for React dev server
app.use(
  cors({
    origin: [
      "http://localhost:3000",
      "http://127.0.0.1:3000",
      "http://localhost:3001",
      "http://127.0.0.1:3001",
    ],
    credentials: true,
  })
);

// Body Parser Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// API Routes
app.use("/api/users", userRoutes);
app.use("/api/bookings", bookingRoutes);
app.use("/api/recommendations", recommendationRoutes);
app.use("/api/food", foodRoutes);
app.use("/api/shows", showRoutes);
app.use("/api/chatbot", chatbotRoutes);
app.use("/api/promos", promoRoutes);
app.use("/api/reviews", reviewRoutes);



// Health check endpoint
app.get("/api/health", (req, res) => {
  res.json({
    status: "OK",
    service: "BookMyShow Clone Backend API",
    time: new Date().toISOString(),
  });
});

// Root endpoint info
app.get("/", (req, res) => {
  res.send(`
    <html>
      <body style="font-family: Arial, sans-serif; padding: 2rem;">
        <h2>BookMyShow Clone Backend API Running</h2>
        <p>Available endpoints:</p>
        <ul>
          <li><b>POST</b> /api/users/sync - Sync user from Google OAuth</li>
          <li><b>POST</b> /api/bookings - Save new ticket booking</li>
          <li><b>GET</b> /api/bookings/:userId - Retrieve user bookings</li>
          <li><b>GET</b> /api/recommendations/:userId - AI movie recommendations</li>
        </ul>
      </body>
    </html>
  `);
});

// Start Server and Connect Database
const startServer = async (portToTry = PORT) => {
  await connectDB();
  warmUpEmailTransporter();
  const server = app
    .listen(portToTry, () => {
      console.log(
        `[Server] Express backend listening on http://localhost:${portToTry}`
      );
    })
    .on("error", (err) => {
      if (err.code === "EADDRINUSE") {
        console.warn(
          `[Server Warning] Port ${portToTry} is in use (e.g., macOS AirPlay). Trying port ${
            portToTry + 1
          }...`
        );
        startServer(portToTry + 1);
      } else {
        console.error("[Server Error]", err);
      }
    });
};

startServer();

