const mongoose = require("mongoose");

const messageSchema = new mongoose.Schema({
    userId: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    documentId: { type: mongoose.Schema.Types.ObjectId, ref: "Document", required: true },
    conversationId: { type: String, required: true, index: true },
    question: { type: String, required: true },
    answer: { type: String, required: true },
    // Page numbers the answer was based on (empty if the answer was "not found")
    pages: { type: [Number], default: [] }
}, { timestamps: true });

messageSchema.index({ userId: 1, conversationId: 1, createdAt: 1 });

module.exports = mongoose.model("Message", messageSchema);
