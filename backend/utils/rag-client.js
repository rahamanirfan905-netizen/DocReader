const axios = require("axios");

// Base URL of the Python RAG service (FastAPI).
// 127.0.0.1 is used instead of "localhost" because on macOS "localhost" can resolve to IPv6 (::1),
// which uvicorn does not listen on by default.
const RAG_URL = process.env.RAG_SERVICE_URL || "http://127.0.0.1:8000";

const ragClient = axios.create({
    baseURL: RAG_URL,
    timeout: 120000,
    maxBodyLength: Infinity,
    maxContentLength: Infinity
});

// Turn an axios error from the RAG service into a { status, message } pair
const toRagError = (error, fallback) => {
    const status = error.response?.status;
    const detail = error.response?.data?.detail;
    const message = typeof detail === "string" ? detail : fallback;

    // Log the real cause (e.g. ECONNREFUSED = RAG service not running) so it shows in the backend terminal
    console.error(`RAG service call to ${RAG_URL} failed:`, status ? `HTTP ${status}` : (error.code || error.message));

    // Keep 4xx from the RAG service (bad input); everything else is a gateway problem
    if (status && status >= 400 && status < 500) {
        return { status, message };
    }
    return { status: 502, message: "The document service is unavailable right now." };
};

module.exports = { ragClient, toRagError };
