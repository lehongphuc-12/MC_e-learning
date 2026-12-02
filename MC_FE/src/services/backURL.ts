import { API_BASE_URL } from "./api";

// Derive the backend root from the same URL used by REST API.
// /api in production becomes an empty prefix (same origin).
export const BACKEND_URL = API_BASE_URL
  .replace(/\/+$/, "")
  .replace(/\/api$/, "");
