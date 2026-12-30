import { defineConfig } from 'vite';
import { resolve } from 'path';

export default defineConfig({
  server: { host: '0.0.0.0' },
  build: {
    target: 'es2022',
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),
        controller: resolve(__dirname, 'controller/controller.html'),
      },
    },
  },
});
