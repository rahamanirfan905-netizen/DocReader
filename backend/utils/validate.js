const mongoose = require("mongoose");

const isObjectId = (value) => mongoose.Types.ObjectId.isValid(value) && String(new mongoose.Types.ObjectId(value)) === String(value);

// Trims a string and returns it, or null if it is missing/blank/too long
const cleanText = (value, maxLength) => {
    if (typeof value !== "string") return null;
    const trimmed = value.trim();
    if (!trimmed || trimmed.length > maxLength) return null;
    return trimmed;
};

module.exports = { isObjectId, cleanText };
