import { defineConfig } from 'vite';
export default defineConfig({
  base: './',
  build: { target: 'es2022', assetsInlineLimit: 0, chunkSizeWarningLimit: 5000, rollupOptions: { output: { manualChunks: (id: string) => id.includes('rapier') ? 'physics' : id.includes('node_modules') && /three|postprocessing|n8ao/.test(id) ? 'engine' : undefined } } },
});
