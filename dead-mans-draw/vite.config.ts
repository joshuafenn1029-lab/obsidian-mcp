import { defineConfig } from 'vite';

// Relative paths only: the finished site must work from any folder of any host (GitHub Pages, an artifact, a subfolder).
export default defineConfig({
  base: './',
  build: { target: ['es2022', 'safari16'], outDir: 'dist', assetsInlineLimit: 0, chunkSizeWarningLimit: 1500, sourcemap: false },
  // Hot reload stays off: several people edit at once, and a page must not reload while it is being photographed.
  server: { host: true, port: 5173, strictPort: false, hmr: false },
  test: { include: ['tests/unit/**/*.test.ts', 'src/**/*.test.ts'], environment: 'node', testTimeout: 20000 },
} as never);
