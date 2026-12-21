import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  // Older installations used a VITE_ prefix for the TMDB token.
  envPrefix: [],
  plugins: [react(), tailwindcss()],
})
