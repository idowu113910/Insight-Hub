import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import tailwindcss from "@tailwindcss/vite";

// https://vite.dev/config/
export default defineConfig({
  server: {
    proxy: {
      "/api": {
        target: "https://insighthub-backend-8f6u.onrender.com",
        changeOrigin: true,
      },
    },
  },
  plugins: [react(), tailwindcss()],
});
