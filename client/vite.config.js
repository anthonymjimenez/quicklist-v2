import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  server: {
    port: 3000,
    // In production the client and API share one address, so paths stay relative.
    proxy: { "/api": "http://localhost:7000" },
  },
});
