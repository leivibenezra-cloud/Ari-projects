import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { viteSingleFile } from 'vite-plugin-singlefile'

// `vite build --mode preview` makes one self-contained HTML file with invented sample history,
// for showing the app in a browser (an iPhone can't install the APK).
export default defineConfig(({ mode }) => ({
  plugins: mode === 'preview' ? [react(), viteSingleFile()] : [react()],
  base: './',
  define: mode === 'preview' ? { 'import.meta.env.VITE_DEMO': '"1"' } : {},
  build: mode === 'preview' ? { outDir: 'dist-preview', assetsInlineLimit: 100_000_000 } : {},
}))
