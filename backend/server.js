const express = require("express");
const cors = require("cors");
require("dotenv").config();

const authRoutes = require("./routes/auth");
const ragRoutes = require("./routes/rag");
const connectDB = require("./config/db");

if (!process.env.JWT_SECRET) {
    console.error("Missing JWT_SECRET in .env. Add a long random string and restart.");
    process.exit(1);
}

const app = express();

// Allowed frontend origins: local dev by default, plus CLIENT_URL in production
const allowedOrigins = [
    "http://localhost:5173",
    "http://localhost:4173",
    process.env.CLIENT_URL
].filter(Boolean);

app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: "100kb" }));

app.use("/api/auth", authRoutes);
app.use("/api", ragRoutes);

app.get("/", (req, res) => {
    res.send("DocChatRAG Backend is running!");
});

// Unknown routes
app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});

// Last-resort error handler (keeps stack traces out of responses)
// eslint-disable-next-line no-unused-vars
app.use((error, req, res, next) => {
    console.error("Unhandled error:", error);
    res.status(500).json({ message: "Something went wrong on the server." });
});

const PORT = process.env.PORT || 5001;

connectDB().then(() => {
    app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
});
