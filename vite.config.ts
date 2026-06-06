import { defineConfig } from 'vite';

// Config mínima. Phaser es grande, así que separamos su chunk para builds más limpias.
export default defineConfig({
  server: { port: 5173, open: true },
  build: {
    target: 'es2020',
    rollupOptions: {
      output: {
        manualChunks: { phaser: ['phaser'] }
      }
    }
  }
});
