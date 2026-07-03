import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { resolve } from "node:path";

// Each view is its own HTML entry point so they can be developed side by side.
//   - index.html : dance floor view (vanilla canvas, src/main.ts)
//   - dj.html    : DJ deck view (React, src/main.tsx)
//   - characters.html : character/crowd sprite gallery
export default defineConfig({
  plugins: [react()],
  build: {
    rollupOptions: {
      input: {
        danceFloor: resolve(__dirname, "index.html"),
        djDeck: resolve(__dirname, "dj.html"),
        characters: resolve(__dirname, "characters.html"),
      },
    },
  },
});
