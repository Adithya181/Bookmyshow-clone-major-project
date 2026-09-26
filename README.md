# BookMyShow Clone

![](demo.gif)

Welcome to the BookMyShow Clone project! This React-based application aims to replicate the user interface and functionality of the popular ticket booking platform, BookMyShow. Whether you're a developer looking to explore React or someone interested in creating a custom ticket booking app, this project provides a comprehensive foundation.

## Description

BookMyShow is a popular platform that allows users to browse and book tickets for movies, events, and various entertainment shows. This clone project recreates the key features of the BookMyShow platform, providing a seamless and interactive user experience.

## Key Features

### Home Page

- Dynamic landing page showcasing upcoming movies, events, and trending shows.
- Featured banners highlighting special promotions and offers.

### Movie Page

- Detailed information about a selected movie, including showtimes, cast, and reviews.
- Option to select seats and book tickets for a specific show.

### Event Page

- Information about upcoming events, concerts, and performances.
- Easy booking process for tickets to events.

### Order Page

- Seamless order process, allowing users to add tickets to their cart and complete the booking.

## Get the App

Download the BookMyShow Clone app now and enjoy a seamless ticket booking experience! 🎫🍿

## Libraries Used:

| Library Name       | Description                              |
| ------------------ | ---------------------------------------- |
| React Js           | Frontend Framework                       |
| React Router       | Routing library                          |
| React Slick        | For carousel implementation              |
| slick-carousel     | Carousel library (used with React Slick) |
| Axios              | HTTP client for making API requests      |
| headlessui/react   | Accessible React components              |
| react-oauth/google | Google OAuth library for authentication  |
| React Icons        | Icon library for React                   |
| React Helmet       | Manage document head for SEO             |
| Tailwind CSS       | Utility-first CSS framework              |

## Tools Used:

| Tool Name | Description          |
| --------- | -------------------- |
| npm       | Package Manager tool |

## Installation and Usage Guide

### Fork the Repository

Click the "Fork" button at the top right corner of the page. This will create a copy of the repository under your GitHub account.

### Installation

To run the Project locally, follow these steps:

1. Clone the Repository

   ```bash
   git clone https://github.com/your-username/BookMyShow-clone.git
   ```

2. Navigate to the project directory

   ```bash
   cd BookMyShow-clone
   ```

3. Install the dependencies using npm

   ```bash
   npm install
   ```

### Configuration

1. **Frontend Configuration**:
   Create or edit `.env` in the root directory:
   ```env
   REACT_APP_API_KEY = '3e0fc37a44e1901689f3c715146fea83'
   REACT_APP_GOOGLE_CLIENT_ID = 'YOUR_GOOGLE_CLIENT_ID'
   REACT_APP_RAZORPAY_KEY = 'YOUR_RAZORPAY_API_KEY'
   REACT_APP_OPENCAGE_API_KEY = 'YOUR_OPENCAGE_API_KEY'
   REACT_APP_BACKEND_URL = 'http://localhost:5001'
   ```

2. **Backend Configuration**:
   Create `server/.env` (see `server/.env.example`):
   ```env
   PORT=5001
   MONGO_URI=mongodb+srv://<username>:<password>@cluster0.mongodb.net/bookmyshow?retryWrites=true&w=majority
   TMDB_API_KEY=3e0fc37a44e1901689f3c715146fea83
   ```
   *(Note: The server includes an automatic in-memory fallback store if MongoDB Atlas is not yet configured, allowing instant offline/local demos).*

## How to Run Locally (Two Terminals)

### Terminal 1: Backend Server (Node.js + Express + MongoDB)
```bash
cd server
npm install
npm start
```
The backend server will run on `http://localhost:5001`.

### Terminal 2: Frontend Client (React)
```bash
# In project root
npm start
```
The React development server will start on `http://localhost:3000`.

---

## Backend Architecture & AI Recommendation Algorithm

### Architecture
- **MERN Stack**: MongoDB (Atlas), Express.js, React.js, Node.js.
- **Data Models**:
  - `User`: `googleId`, `name`, `email`, `preferredGenres`.
  - `Booking`: `userId`, `movieId`, `movieTitle`, `genres`, `theatre`, `showtime`, `seats`, `bookedAt`.

### REST API Endpoints
- `POST /api/users/sync` — Create or update user profile after Google sign-in.
- `POST /api/bookings` — Record completed ticket booking after payment.
- `GET /api/bookings/:userId` — Retrieve past bookings for a user.
- `GET /api/recommendations/:userId` — Return AI genre-matched movie recommendations.

### AI Recommendation Algorithm (Content-Based Filtering)
1. **User Genre Profile**: Aggregates the user's booking history and counts the frequency of each genre booked: $W(g) = \text{count}(g \in \text{past bookings})$.
2. **Candidate Retrieval**: Fetches currently showing movies from TMDB (`/movie/now_playing`).
3. **Weighted Scoring**: Scores each candidate movie $m$ by summing the user's historical frequency for its genres:
   $$\text{Score}(m) = \sum_{g \in \text{genres}(m)} W(g)$$
   *(with TMDB vote average as a tie-breaker).*
4. **Ranking & Filtering**: Filters out movies the user has already booked, sorts candidates by score descending, and returns the top 5-6 movies.
5. **Cold-Start Handling**: If the user has no booking history (or is a guest), trending movies are returned and marked as "Trending" rather than "Recommended for you".

---

## End-to-End Demo Steps for Review
1. Start both servers (Backend on `localhost:5001`, Frontend on `localhost:3000`).
2. Open `http://localhost:3000` in your browser. Initially, you will see the **Trending Movies** row on the Home page (Cold-Start fallback).
3. Click **Sign In** in the top navigation bar:
   - Use Google Sign-in, or click **Continue with Email (Quick Demo)** for instant testing.
   - The user record is synced to MongoDB (`POST /api/users/sync`).
4. Click on any movie card (e.g. an Action/Sci-Fi film like *Deadpool & Wolverine* or *Dune*).
5. Click **Rent** or **Buy** and complete the payment in the dialog.
   - The booking and genres are persisted to the backend (`POST /api/bookings`).
6. Navigate back to the **Home Page**.
   - Notice the new section changes to **Recommended For You** with subtitle showing your favorite genres, displaying movies matching your tastes!


## ScreenShots

# Home Page:

![App Screenshot](/src/Screenshots/Home.png)

# Movie Page:

![App Screenshot](/src/Screenshots/Movie.png)

# Sign In Page:

![App Screenshot](/src/Screenshots/SignIn.png)

# Payment Page

![App Screenshot](/src/Screenshots/Payment.png)
