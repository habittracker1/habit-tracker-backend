const express = require("express");
const mongoose = require("mongoose");
const dotenv = require("dotenv");
const cors = require("cors");

dotenv.config();
const app = express();
app.use(express.json());
app.use(cors());

const PORT = process.env.PORT || 3000;

mongoose
  .connect(process.env.MONGO_URI, { useNewUrlParser: true, useUnifiedTopology: true })
  .then(() => console.log("✅ MongoDB connected"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

const userSchema = new mongoose.Schema({
  telegramId: String,
  name: String,
  streak: { type: Number, default: 0 },
  lastCheckIn: Date,
});

const User = mongoose.model("User", userSchema);

app.post("/checkin", async (req, res) => {
  const { telegramId, name } = req.body;
  if (!telegramId || !name) return res.status(400).send("Missing data");

  let user = await User.findOne({ telegramId });
  const today = new Date().toDateString();

  if (!user) {
    user = new User({ telegramId, name, streak: 1, lastCheckIn: new Date() });
  } else {
    const lastCheck = new Date(user.lastCheckIn).toDateString();
    if (lastCheck !== today) {
      const yesterday = new Date();
      yesterday.setDate(yesterday.getDate() - 1);
      if (lastCheck === yesterday.toDateString()) {
        user.streak += 1;
      } else {
        user.streak = 1;
      }
      user.lastCheckIn = new Date();
    }
  }

  await user.save();
  res.json({ message: "Check-in successful", streak: user.streak });
});

app.get("/leaderboard", async (req, res) => {
  const topUsers = await User.find().sort({ streak: -1 }).limit(10);
  res.json(topUsers);
});

app.listen(PORT, () => {
  console.log(`✅ Server running on port ${PORT}`);
});
