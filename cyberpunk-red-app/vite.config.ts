import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// base: "./" makes the build portable (GitHub Pages subpath, Netlify, file://-ish hosts).
export default defineConfig({
  base: "./",
  plugins: [react()],
});
