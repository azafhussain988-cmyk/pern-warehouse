import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// Dev proxy: the React app calls /api/... and Vite forwards it to Express,
// so no CORS problems and no hardcoded backend URL in the code.
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
  preview: {
    port: 5173,
    proxy: {
      '/api': 'http://localhost:5000',
    },
  },
});
