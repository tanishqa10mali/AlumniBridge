import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  // host: true lets a phone on the same Wi-Fi open the dev site (http://<laptop-ip>:5173)
  server: {
    host: true,
    port: 5173,
  },
})
