import { defineConfig } from 'tsup'

export default defineConfig({
  entry: {
    index: 'src/lib/index.ts',
    react: 'src/react/index.ts',
    vue: 'src/vue/index.ts',
  },
  format: ['esm', 'cjs'],
  dts: true,
  sourcemap: true,
  clean: true,
  target: 'es2022',
  platform: 'browser',
  external: ['react', 'react-dom', 'vue', 'three'],
  banner: {
    js: '"use client";',
  },
})
