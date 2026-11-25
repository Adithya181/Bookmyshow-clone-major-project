const mongoose = require("mongoose");
const User = require("../models/User");
const localStore = require("../data/localStore");

// In-memory fallback cache in case MongoDB is offline during initial demo setup
const inMemoryUsers = localStore.users;

/**
 * POST /api/users/sync
 * Syncs user data from Google OAuth with MongoDB.
 * If user exists by googleId, updates profile; otherwise creates a new User record.
 */
const syncUser = async (req, res) => {
  try {
    const { googleId, name, email, preferredGenres } = req.body;

    if (!googleId || !email) {
      return res.status(400).json({
        success: false,
        message: "googleId and email are required to sync user profile",
      });
    }

    const userName = name || email.split("@")[0];

    // Check if MongoDB is connected
    if (mongoose.connection.readyState === 1) {
      let user = await User.findOne({ googleId });

      if (user) {
        // Update existing user profile
        user.name = userName;
        user.email = email;
        if (Array.isArray(preferredGenres) && preferredGenres.length > 0) {
          user.preferredGenres = Array.from(
            new Set([...user.preferredGenres, ...preferredGenres])
          );
        }
        await user.save();
      } else {
        // Create new user record
        user = await User.create({
          googleId,
          name: userName,
          email,
          preferredGenres: Array.isArray(preferredGenres) ? preferredGenres : [],
        });
      }

      // Also persist to localStore as backup
      localStore.saveUserRecord({
        _id: String(user._id),
        googleId: String(user.googleId),
        name: user.name,
        email: user.email,
        preferredGenres: user.preferredGenres,
      });

      return res.status(200).json({
        success: true,
        message: "User profile synced successfully with MongoDB",
        user,
      });
    } else {
      // In-memory fallback persisted to disk
      let user = localStore.getUserRecord(googleId);
      if (user) {
        user.name = userName;
        user.email = email;
        if (Array.isArray(preferredGenres)) {
          user.preferredGenres = Array.from(
            new Set([...(user.preferredGenres || []), ...preferredGenres])
          );
        }
      } else {
        user = {
          _id: `mem_${googleId}`,
          googleId,
          name: userName,
          email,
          preferredGenres: Array.isArray(preferredGenres) ? preferredGenres : [],
          createdAt: new Date(),
          updatedAt: new Date(),
        };
      }
      localStore.saveUserRecord(user);

      return res.status(200).json({
        success: true,
        message: "User synced (saved to disk)",
        user,
      });
    }
  } catch (error) {
    console.error("Error in syncUser:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error while syncing user",
      error: error.message,
    });
  }
};

/**
 * GET /api/users/:identifier
 * Retrieve user by googleId or MongoDB _id
 */
const getUser = async (req, res) => {
  try {
    const { identifier } = req.params;

    if (mongoose.connection.readyState === 1) {
      const isObjectId = mongoose.isValidObjectId(identifier);
      const user = await User.findOne({
        $or: [
          { googleId: identifier },
          ...(isObjectId ? [{ _id: identifier }] : []),
        ],
      });

      if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
      }
      return res.status(200).json({ success: true, user });
    } else {
      const user = localStore.getUserRecord(identifier);
      if (!user) {
        return res.status(404).json({ success: false, message: "User not found" });
      }
      return res.status(200).json({ success: true, user });
    }
  } catch (error) {
    console.error("Error in getUser:", error);
    return res.status(500).json({ success: false, error: error.message });
  }
};

module.exports = {
  syncUser,
  getUser,
  inMemoryUsers,
};
