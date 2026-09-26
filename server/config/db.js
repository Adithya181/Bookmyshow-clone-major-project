const mongoose = require("mongoose");

const connectDB = async () => {
  const uri = process.env.MONGO_URI || "mongodb://127.0.0.1:27017/bookmyshow";
  try {
    const conn = await mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
    });
    console.log(`[MongoDB] Connected successfully to host: ${conn.connection.host}`);
    return conn;
  } catch (error) {
    console.warn(`[MongoDB Warning] Could not connect to MongoDB Atlas (${error.message}).`);
    console.warn(`[MongoDB Notice] The backend will operate with an in-memory fallback store so your demo/testing continues working without interruption.`);
    console.warn(`[MongoDB Tip] To connect to real MongoDB Atlas, set MONGO_URI in server/.env with your Atlas connection string.`);
    return null;
  }
};

module.exports = connectDB;
