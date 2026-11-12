// vite.config.js — rien de spécial : on active juste le plugin React (JSX, rechargement à chaud).
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: { port: 5173 },  // le port autorisé par CORS côté API (CLIENT_URL)
});
