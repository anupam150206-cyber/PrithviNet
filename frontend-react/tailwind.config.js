/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        primary: '#0B0E14',
        surface: '#161B22',
        accent: '#5865F2',
        success: '#22C55E',
        warning: '#FACC15',
        danger: '#EF4444',
        textPrimary: '#F0F6FC',
        textSecondary: '#8B949E',
        neon: '#5865F2',
        glass: 'rgba(22,27,34,0.78)'
      },
      boxShadow: {
        glass: '0 8px 32px 0 rgba(0,0,0,0.8)',
      },
      backdropBlur: {
        xs: '2px'
      }
    },
  },
  plugins: [],
};
