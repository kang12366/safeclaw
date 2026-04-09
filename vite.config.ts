import { nodePolyfills } from 'vite-plugin-node-polyfills';
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react(),
    nodePolyfills()
  ],
  clearScreen: false,
  server: {
    host: "localhost",    // 改为 localhost
    port: 1420,
    strictPort: true,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
});