import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      "/api": "http://localhost:5001",
      "/uploads": "http://localhost:5001",
      // NAS/Docker deployment: use the backend port configured in .env instead.
      // "/api": "http://localhost:5002",
      // "/uploads": "http://localhost:5002",
    },
  },
});
