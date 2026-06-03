import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // Toggle HMR dynamically based on environment configuration
      hmr: process.env.DISABLE_HMR !== 'true',
      // Optimize files watching based on server setup
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
