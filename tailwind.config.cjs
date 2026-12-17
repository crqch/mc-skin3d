/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ['./index.html', './src/site/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        canvas: '#08090c',
        panel: '#0f1015',
        raised: '#15161d',
        hairline: '#252733',
        bone: '#f2efe8',
        mist: '#a3a1b0',
        faint: '#8a8898',
      },
      fontFamily: {
        display: [
          '"Bricolage Grotesque"',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
        sans: [
          '"Schibsted Grotesk"',
          'ui-sans-serif',
          'system-ui',
          'sans-serif',
        ],
        mono: [
          '"JetBrains Mono"',
          'ui-monospace',
          'SFMono-Regular',
          'Menlo',
          'monospace',
        ],
      },
    },
  },
  plugins: [],
}
