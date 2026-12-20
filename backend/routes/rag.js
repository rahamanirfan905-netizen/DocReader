const express = require("express");
const FormData = require("form-data");
const mongoose = require("mongoose");

const authMiddleware = require("../middleware/auth");
const pdfUpload = require("../middleware/upload");
const Document = require("../models/Document");
const Message = require("../models/Message");
const User = require("../models/User");
const { ragClient, toRagError } = require("../utils/rag-client");
const { isObjectId, cleanText } = require("../utils/validate");

const router = express.Router();
const MAX_QUESTION_LENGTH = 1000;

// Every route below needs a logged-in user
router.use(authMiddleware);

// Health check of the Python service
router.get("/test-rag", async (req, res) => {
    try {
        const { data } = await ragClient.get("/health");
        res.json({ message: "Express connected to FastAPI successfully!", ragService: data });
    } catch (error) {
        res.status(502).json({ message: "Could not connect to RAG service", error: error.message });
    }
});

// UPLOAD A PDF
router.post("/upload", pdfUpload, async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: "Please upload a PDF file" });
    }

    let ragDocId = null;
    try {
        const form = new FormData();
        form.append("file", req.file.buffer, { filename: req.file.originalname, contentType: "application/pdf" });

        const { data } = await ragClient.post("/ingest", form, { headers: form.getHeaders() });
        ragDocId = data.doc_id;

        const document = await Document.create({
            userId: req.user.id,
            fileName: req.file.originalname,
            ragDocId,
            fileSize: req.file.size,
            pages: data.pages,
            chunks: data.chunks
        });

        res.status(201).json({ message: "PDF uploaded and processed successfully!", document });
    } catch (error) {
        // If the database save failed after ingestion, remove the orphaned chunks
        if (ragDocId) {
            await ragClient.delete(`/document/${ragDocId}`).catch(() => {});
        }
        const { status, message } = toRagError(error, "PDF upload failed.");
        console.error("Upload error:", error.message);
        res.status(status).json({ message });
    }
});

// LIST MY DOCUMENTS
router.get("/documents", async (req, res) => {
    const documents = await Document.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json({ documents });
});

// DELETE ONE OF MY DOCUMENTS (chunks, saved chats and the record itself)
router.delete("/documents/:id", async (req, res) => {
    if (!isObjectId(req.params.id)) {
        return res.status(400).json({ message: "Invalid document id" });
    }

    const document = await Document.findOne({ _id: req.params.id, userId: req.user.id });
    if (!document) return res.status(404).json({ message: "Document not found" });

    try {
        await ragClient.delete(`/document/${document.ragDocId}`);
    } catch (error) {
        const { status, message } = toRagError(error, "Could not delete the document.");
        return res.status(status).json({ message });
    }

    await Message.deleteMany({ documentId: document._id, userId: req.user.id });
    await document.deleteOne();
    res.json({ message: "Document deleted" });
});

// ASK A QUESTION ABOUT ONE DOCUMENT
router.post("/ask", async (req, res) => {
    const { documentId } = req.body;
    const question = cleanText(req.body.question, MAX_QUESTION_LENGTH);
    const conversationId = cleanText(req.body.conversationId, 100);

    if (!isObjectId(documentId)) return res.status(400).json({ message: "Please select a document." });
    if (!question) return res.status(400).json({ message: "Please enter a question." });
    if (!conversationId) return res.status(400).json({ message: "Missing conversation id." });

    const document = await Document.findOne({ _id: documentId, userId: req.user.id });
    if (!document) return res.status(404).json({ message: "Document not found" });

    try {
        const { data } = await ragClient.post("/ask", { question, doc_id: document.ragDocId });
        const pages = [...new Set((data.sources || []).map((s) => s.page))].sort((a, b) => a - b);

        const message = await Message.create({
            userId: req.user.id,
            documentId: document._id,
            conversationId,
            question,
            answer: data.answer,
            pages
        });

        res.json({
            messageId: message._id,
            conversationId,
            answer: message.answer,
            sources: pages.map((page) => ({ page })),
            createdAt: message.createdAt
        });
    } catch (error) {
        const { status, message } = toRagError(error, "Could not get an answer.");
        res.status(status).json({ message });
    }
});

// STATS FOR THE DASHBOARD
router.get("/stats", async (req, res) => {
    const userId = req.user.id;
    const [totalDocuments, totalQuestions, conversationIds, user] = await Promise.all([
        Document.countDocuments({ userId }),
        Message.countDocuments({ userId }),
        Message.distinct("conversationId", { userId }),
        User.findById(userId).select("name email")
    ]);

    res.json({
        totalDocuments,
        totalQuestions,
        totalConversations: conversationIds.length,
        user: user ? { name: user.name, email: user.email } : null
    });
});

// LIST MY CONVERSATIONS (newest first)
router.get("/conversations", async (req, res) => {
    const conversations = await Message.aggregate([
        { $match: { userId: new mongoose.Types.ObjectId(req.user.id) } },
        { $sort: { createdAt: 1 } },
        {
            $group: {
                _id: "$conversationId",
                firstQuestion: { $first: "$question" },
                lastActivity: { $last: "$createdAt" },
                messageCount: { $sum: 1 },
                documentId: { $last: "$documentId" }
            }
        },
        { $sort: { lastActivity: -1 } },
        { $limit: 100 },
        {
            $lookup: {
                from: Document.collection.name,
                localField: "documentId",
                foreignField: "_id",
                as: "document"
            }
        },
        {
            $project: {
                _id: 0,
                conversationId: "$_id",
                firstQuestion: 1,
                lastActivity: 1,
                messageCount: 1,
                documentId: 1,
                fileName: { $arrayElemAt: ["$document.fileName", 0] }
            }
        }
    ]);

    res.json({ conversations });
});

// MESSAGES IN ONE CONVERSATION
router.get("/conversations/:conversationId", async (req, res) => {
    const messages = await Message.find({
        userId: req.user.id,
        conversationId: req.params.conversationId
    }).sort({ createdAt: 1 });

    if (!messages.length) return res.status(404).json({ message: "Conversation not found" });

    res.json({
        conversationId: req.params.conversationId,
        documentId: messages[messages.length - 1].documentId,
        messages: messages.map((m) => ({
            _id: m._id,
            question: m.question,
            answer: m.answer,
            sources: m.pages.map((page) => ({ page })),
            createdAt: m.createdAt
        }))
    });
});

// DELETE A CONVERSATION
router.delete("/conversations/:conversationId", async (req, res) => {
    const result = await Message.deleteMany({
        userId: req.user.id,
        conversationId: req.params.conversationId
    });
    if (!result.deletedCount) return res.status(404).json({ message: "Conversation not found" });
    res.json({ message: "Conversation deleted" });
});

module.exports = router;
