import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

// base: './' — build natijasini istalgan papkadan (yoki hostingdan) ochish uchun nisbiy yoʻllar
export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss()],
});
