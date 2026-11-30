// Builds the TSX frontend in client/ into dist/, which server.js serves.
// During development (npm run dev), the page runs on :5173 and talks to the game server on :3000.
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  root: "client",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true },
  server: {
    proxy: {
      "/ws": { target: "ws://localhost:3000", ws: true },
      "/api": "http://localhost:3000",
      "/Cards": "http://localhost:3000",
    },
  },
});
