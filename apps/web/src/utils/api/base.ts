export const API_BASE = import.meta.env.SSR ? (process.env.API_URL ?? "http://localhost:8080") : "";
