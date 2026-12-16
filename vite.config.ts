import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  optimizeDeps: {
    include: [
      '@polkadot/keyring',
      '@polkadot/util',
      '@polkadot/util-crypto',
      '@polkadot/wasm-crypto',
      '@polkadot/wasm-crypto-wasm',
    ],
  },
  build: {
    outDir: 'dist',
    target: 'esnext'
  }
});
