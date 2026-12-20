import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    port: 5173,
    // The API runs under wrangler dev on 8787. Same-origin /api calls in dev and prod.
    proxy: { "/api": "http://localhost:8787" },
  },
});
