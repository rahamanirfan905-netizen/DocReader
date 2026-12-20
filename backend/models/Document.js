const mongoose = require("mongoose");

const documentSchema = new mongoose.Schema({
    userId: {
        type: mongoose.Schema.Types.ObjectId,
        ref: "User",
        required: true
    },

    fileName: {
        type: String,
        required: true
    },

    ragDocId: {
        type: String,
        required: true,
        unique: true
    },

    fileSize: {
        type: Number,
        required: true
    },

    pages: {
        type: Number,
        required: true
    },

    chunks: {
        type: Number,
        required: true
    }

}, { timestamps: true });

const Document = mongoose.model("Document", documentSchema);

module.exports = Document;