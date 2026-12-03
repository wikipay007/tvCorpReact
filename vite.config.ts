import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base './' permite hospedar em qualquer pasta do servidor da empresa.
export default defineConfig({
  base: './',
  plugins: [react()],
  build: { target: 'es2018', chunkSizeWarningLimit: 900 },
});
