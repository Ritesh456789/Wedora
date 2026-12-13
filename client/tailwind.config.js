/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ivory: '#FAF7F2',
        champagne: '#F3EDE4',
        gold: {
          DEFAULT: '#B89155',
          dark: '#9C7740',
          light: '#D8BFA1',
        },
        blush: {
          DEFAULT: '#F4E4E6',
          soft: '#FAF0F1',
        },
        burgundy: {
          DEFAULT: '#6E2535',
          dark: '#541B28',
        },
        charcoal: '#292522',
        muted: '#77716A',
        surface: '#FFFFFF',
        border: '#EAE2D8',
      },
      fontFamily: {
        serif: ['"Playfair Display"', 'Georgia', 'serif'],
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        soft: '0 4px 24px -4px rgba(41, 37, 34, 0.06)',
        card: '0 10px 30px -8px rgba(41, 37, 34, 0.08)',
      },
      borderRadius: {
        xl: '0.875rem',
        '2xl': '1.25rem',
      },
    },
  },
  plugins: [],
};
