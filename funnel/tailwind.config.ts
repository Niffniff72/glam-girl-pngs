import type { Config } from 'tailwindcss';

export default {
  content: ['./app/**/*.{ts,tsx}', './components/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#FFF6EC',
        blush: '#FFD9E6',
        glam: { DEFAULT: '#FF3E9A', dark: '#D61F78' },
        tangerine: '#FF8A3D',
        mustard: '#F7C548',
        teal: '#2BB3A3',
        plum: '#3A1A3D',
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
      },
      boxShadow: { retro: '6px 6px 0 0 #3A1A3D' },
    },
  },
  plugins: [],
} satisfies Config;
