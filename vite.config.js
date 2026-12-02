import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// The backend only accepts requests from port 5173, so fail instead of
// silently moving to another port.
export default defineConfig({
  plugins: [react()],
  server: { port: 5173, strictPort: true },
})
