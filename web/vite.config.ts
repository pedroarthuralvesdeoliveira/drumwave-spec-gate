import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  build: {
    outDir: 'dist',
    // As três evidências entram no bundle: o painel abre sem nenhuma carga de rede.
    chunkSizeWarningLimit: 1200,
  },
  resolve: {
    extensions: ['.ts', '.tsx', '.js'],
  },
});
