// Central API base URL. Set REACT_APP_API_URL at build time (see .env.production)
// to point the frontend at the deployed backend; falls back to local dev.
export const API_BASE = process.env.REACT_APP_API_URL || "http://localhost:3001";
