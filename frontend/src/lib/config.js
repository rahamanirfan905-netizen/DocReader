// Backend base URL. Dev server proxies /api to the local backend (see vite.config.js).
// Set VITE_API_URL to a full URL for production builds.
export const API_URL = import.meta.env.VITE_API_URL || '/api'
