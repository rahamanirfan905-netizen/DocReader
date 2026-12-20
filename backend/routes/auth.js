const jwt = require("jsonwebtoken");
const express = require("express");
const bcrypt = require("bcryptjs");
const User = require("../models/User");
const authMiddleware = require("../middleware/auth");
const { cleanText } = require("../utils/validate");

const router = express.Router();

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

// REGISTER
router.post("/register", async (req, res) => {
    try {
        const name = cleanText(req.body.name, 80);
        const email = cleanText(req.body.email, 254)?.toLowerCase();
        const password = typeof req.body.password === "string" ? req.body.password : "";

        if (!name || !email || !EMAIL_PATTERN.test(email)) {
            return res.status(400).json({ message: "Please enter a name and a valid email." });
        }
        if (password.length < 6) {
            return res.status(400).json({ message: "Password must be at least 6 characters." });
        }

        if (await User.exists({ email })) {
            return res.status(400).json({ message: "An account with this email already exists." });
        }

        const user = await User.create({
            name,
            email,
            password: await bcrypt.hash(password, 10)
        });

        res.status(201).json({ message: "User registered successfully", userId: user._id });
    } catch (error) {
        console.error("Register error:", error.message);
        res.status(500).json({ message: "Registration failed. Please try again." });
    }
});

// LOGIN
router.post("/login", async (req, res) => {
    try {
        const email = cleanText(req.body.email, 254)?.toLowerCase();
        const password = typeof req.body.password === "string" ? req.body.password : "";

        const user = email ? await User.findOne({ email }) : null;
        const isMatch = user ? await bcrypt.compare(password, user.password) : false;

        // Same message for both cases so emails can't be probed
        if (!isMatch) {
            return res.status(400).json({ message: "Invalid email or password" });
        }

        const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: "7d" });

        res.status(200).json({
            message: "Login successful",
            token,
            user: { id: user._id, name: user.name, email: user.email }
        });
    } catch (error) {
        console.error("Login error:", error.message);
        res.status(500).json({ message: "Login failed. Please try again." });
    }
});

// CURRENT USER
router.get("/me", authMiddleware, async (req, res) => {
    const user = await User.findById(req.user.id).select("name email createdAt");
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json({ user });
});

module.exports = router;
