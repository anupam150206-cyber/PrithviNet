// frontend-react/tailwind.config.ts
import type { Config } from 'tailwindcss';

export default {
  content: ['./index.html', './src/**/*.{ts,tsx,js,jsx}'],
  theme: {
    extend: {
      colors: {
        gov: {
          navy: 'var(--gov-navy)',
          saffron: 'var(--gov-saffron)',
          green: 'var(--gov-green)',
          danger: 'var(--gov-danger)',
          warning: 'var(--gov-warning)',
          light: 'var(--gov-light)',
          border: 'var(--gov-border)',
          muted: 'var(--gov-muted)',
        },
      },
      fontFamily: {
        sans: ['Noto Sans', 'sans-serif'],
        serif: ['Noto Serif', 'serif'],
        devanagari: ['Noto Sans Devanagari', 'sans-serif'],
      },
      borderRadius: {
        gov: '2px',
      },
      boxShadow: {
        gov: '0 1px 3px rgba(0, 33, 71, 0.14)',
      },
    },
  },
  plugins: [],
} satisfies Config;
