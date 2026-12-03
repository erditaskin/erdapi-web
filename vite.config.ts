import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
import { adminGateway } from "./server/admin";

export default defineConfig({
  preview: { allowedHosts: ["evopanel.erdapi.com"] },
  plugins: [react(), tailwindcss(), adminGateway()],
});
