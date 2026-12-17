/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        void: '#030504',
        obsidian: '#080C0A',
        doom: {
          300: '#86EFAC',
          400: '#4ADE80',
          500: '#22C55E',
          600: '#10B981',
          700: '#059669',
          900: '#064E3B',
          950: '#022C22',
        },
        crimson: {
          500: '#EF4444',
          600: '#DC143C',
          700: '#B91C1C',
          900: '#450A0A',
        },
        gold: {
          300: '#FDE047',
          400: '#F59E0B',
          500: '#D4AF37',
          600: '#B45309',
        },
      },
      fontFamily: {
        display: ['Orbitron', 'sans-serif'],
        cinematic: ['Cinzel', 'serif'],
        sans: ['Inter', 'sans-serif'],
      },
      boxShadow: {
        'doom-glow': '0 0 36px rgba(34, 197, 94, 0.28)',
        'crimson-glow': '0 0 30px rgba(220, 20, 60, 0.3)',
        'gold-glow': '0 0 28px rgba(212, 175, 55, 0.26)',
      },
    },
  },
  plugins: [],
};
