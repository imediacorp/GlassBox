import { resolve } from 'node:path';
import { defineConfig } from 'vite';

// Multi-page static site: each applet is its own page so it can be linked
// straight from a video description. `base: './'` keeps it GitHub Pages friendly.
export default defineConfig({
  base: './',
  build: {
    rollupOptions: {
      input: {
        main: resolve(import.meta.dirname, 'index.html'),
        clinometer: resolve(import.meta.dirname, 'applets/clinometer/index.html'),
        microscope: resolve(import.meta.dirname, 'applets/microscope/index.html'),
        chalk: resolve(import.meta.dirname, 'applets/chalk/index.html'),
        sun: resolve(import.meta.dirname, 'applets/sun/index.html'),
        characteristic: resolve(import.meta.dirname, 'applets/characteristic/index.html'),
        briggs: resolve(import.meta.dirname, 'applets/briggs/index.html'),
        float: resolve(import.meta.dirname, 'applets/float/index.html'),
      },
    },
  },
});
