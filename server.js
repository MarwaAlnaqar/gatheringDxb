const express = require("express");
const cors = require("cors");
const dotenv = require("dotenv");
const mongoose = require("mongoose");

dotenv.config();

const app = express();

// ---------- Middleware ----------
app.use(cors());
app.use(express.json());

// ⚠️ Better to move this to .env:
// MONGODB_URI=mongodb+srv://USER:PASS@dxbgathering.jp2gqas.mongodb.net/raffle
const MONGODB_URI ="mongodb+srv://marwaalnaqar_db_user:8I6EqMcBZFqHy0Lb@dxbgathering.jp2gqas.mongodb.net/";
//   "mongodb+srv://marwaalnaqar_db_user:marwaalnaqar_db_user@dxbgathering.jp2gqas.mongodb.net/";
  console.log("✅ MongoDB connected:", MONGODB_URI);
// ---------- MongoDB connection (NO top-level await in CommonJS) ----------
(async () => {
  try {
    mongoose.set("strictQuery", true);
    await mongoose.connect(MONGODB_URI, {
      autoIndex: true,
      serverSelectionTimeoutMS: 30000,
    });
    console.log("✅ MongoDB connected:", mongoose.connection.name);
  } catch (err) {
    console.error("❌ Mongo connect failed", err);
  }
})();

// ---------- Schemas & Models ----------

// Participant: id, name, email
const participantSchema = new mongoose.Schema(
  {
    participantId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    }, // your "id"
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
  },
  { timestamps: true }
);

const Participant = mongoose.model("Participant", participantSchema);

// Winner: store winner info
const winnerSchema = new mongoose.Schema(
  {
    participantId: {
      type: String,
      required: true,
      trim: true,
    },
    name: {
      type: String,
      required: true,
      trim: true,
    },
    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },
    wonAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: true }
);

const Winner = mongoose.model("Winner", winnerSchema);

// ---------- Routes ----------

// Test route
app.get("/", (req, res) => {
  res.json({ message: "Raffle API is running ✅" });
});

/**
 * Check if ID exists
 * GET /api/participants/check/:id
 * Returns: { exists: true/false }
 */

app.get("/api/participants/check/:email", async (req, res) => {
  try {
    const { email } = req.params;

    // ✅ validation
    if (!email) {
      return res.status(400).json({
        success: false,
        message: "Email is required",
      });
    }

    // ✅ normalize email
    const normalizedEmail = email.toLowerCase();

    // ✅ check existence
    const existing = await Participant.findOne({ email: normalizedEmail });
console.log("Existing normalizedEmail:", normalizedEmail);
console.log("Existing participant:", !!existing);
console.log("Existing participant:", existing);

    return res.json({
      success: true,
      exists: !!existing,
      participant: existing || null,
    });
  } catch (err) {
    console.error("Error checking participant by email:", err);
    return res.status(500).json({
      success: false,
      message: "Server error",
    });
  }
});


/**
 * Create participant
 * POST /api/participants
 * Body: { id, name, email }
 */
app.post("/api/participants", async (req, res) => {
  try {
    const { id, name, email } = req.body;

    if (!id || !name || !email) {
      return res
        .status(400)
        .json({ error: "id, name, and email are required" });
    }

    // Check if email already exists
    const existing = await Participant.findOne({ email: email.toLowerCase() });
    if (existing) {
      return res.status(409).json({ error: "This ID already exists" });
    }

    const participant = await Participant.create({
      participantId: id.toLowerCase(),
      name,
      email,
    });

    res.status(201).json(participant);
  } catch (err) {
    console.error("Error creating participant:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * Get all participants
 * GET /api/participants
 */
app.get("/api/participants", async (req, res) => {
  try {
    const participants = await Participant.find().sort({ createdAt: -1 });
    res.json(participants);
  } catch (err) {
    console.error("Error getting participants:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * Save winner
 * POST /api/winners
 * Body: { id, name, email }
 */
app.post("/api/winners", async (req, res) => {
  try {
    const { id, name, email, rankLabel } = req.body;
console.log("Received winner data:", { id, name, email });
    if ( !name || !email ) {
      return res
        .status(400)
        .json({ error: "id, name, email are required" });
    }

    const winner = await Winner.create({
      participantId: id,
      name,
      email,
    });

    res.status(201).json(winner);
  } catch (err) {
    console.error("Error saving winner:", err);
    res.status(500).json({ error: "Server error" });
  }
});

/**
 * Get all winners
 * GET /api/winners
 */
app.get("/api/winners", async (req, res) => {
  try {
    const winners = await Winner.find().sort({ createdAt: -1 });
    res.json(winners);
  } catch (err) {
    console.error("Error getting winners:", err);
    res.status(500).json({ error: "Server error" });
  }
});

// ---------- Start server ----------
const PORT = process.env.PORT || 4000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
