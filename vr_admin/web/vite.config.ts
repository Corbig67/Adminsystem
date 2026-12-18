import { defineConfig, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'

/** CSS is written in px at 1080p. Every value above 1px becomes calc(var(--u) * n),
 *  so the whole UI scales with the screen height (1px hairlines stay 1px). */
function pxToU(): Plugin {
  return {
    name: 'px-to-u',
    enforce: 'pre',
    transform(code, id) {
      if (!id.endsWith('.css') || id.includes('node_modules')) return null
      return code.replace(/(-?\d*\.?\d+)px\b/g, (m, n) => (Math.abs(parseFloat(n)) <= 1 ? m : `calc(var(--u) * ${n})`))
    },
  }
}

export default defineConfig({
  plugins: [react(), pxToU()],
  base: './',
  build: {
    outDir: '../html',
    emptyOutDir: true,
    cssCodeSplit: false,
    assetsInlineLimit: 0,
    rollupOptions: {
      output: {
        entryFileNames: 'script.js',
        chunkFileNames: 'script-[name].js',
        assetFileNames: (a) => ((a.names?.[0] ?? '').endsWith('.css') ? 'style.css' : 'assets/[name][extname]'),
      },
    },
  },
})
