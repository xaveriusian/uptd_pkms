const API_URL = String(import.meta.env.VITE_API_URL || "http://localhost:3000").replace(/\/$/, "");

export function api(path) {
  return `${API_URL}${path.startsWith("/") ? path : `/${path}`}`;
}
