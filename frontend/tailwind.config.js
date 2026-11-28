/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        ink:     'rgb(var(--ink) / <alpha-value>)',
        canvas:  'rgb(var(--canvas) / <alpha-value>)',
        surface: 'rgb(var(--surface) / <alpha-value>)',
        saffron: {
          100: '#fef7e0',
          400: '#fbbc04',
          500: '#f9ab00',
        },
        brand: {
          50:  '#e8f0fe',
          100: '#d2e3fc',
          200: '#aecbfa',
          400: '#669df6',
          500: '#4285f4',
          600: '#1a73e8',
          700: '#1967d2',
          900: '#174ea6',
        },
      },
      fontFamily: {
        sans:    ['Roboto', 'system-ui', 'sans-serif'],
        display: ['Outfit', 'Roboto', 'system-ui', 'sans-serif'],
      },
      boxShadow: {
        card: '0 1px 2px rgba(14,31,38,.05)',
        lift: '0 18px 40px -18px rgba(14,31,38,.35)',
      },
      keyframes: {
        pop: {
          '0%':   { opacity: 0, transform: 'translateY(10px) scale(.98)' },
          '100%': { opacity: 1, transform: 'none' },
        },
        checkPop: {
          '0%':   { opacity: 0, transform: 'scale(.3) rotate(-20deg)' },
          '60%':  { opacity: 1, transform: 'scale(1.25) rotate(4deg)' },
          '100%': { opacity: 1, transform: 'scale(1) rotate(0)' },
        },
        ringPulse: {
          '0%':   { boxShadow: '0 0 0 0 rgba(52,168,83,.45)' },
          '100%': { boxShadow: '0 0 0 18px rgba(52,168,83,0)' },
        },
        fade: {
          '0%':   { opacity: 0 },
          '100%': { opacity: 1 },
        },
      },
      animation: {
        pop:  'pop .22s ease-out both',
        fade: 'fade .2s ease-out both',
        check: 'checkPop .55s ease-out both',
        ring:  'ringPulse 1s ease-out 1',
      },
    },
  },
  plugins: [],
};
