/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
        serif: ['Playfair Display', 'Georgia', 'serif'],
      },
      colors: {
        cream: {
          50: '#FFFDF9',
          100: '#FAF6EE',
          200: '#F3EBD9',
          300: '#E6D9BE',
          400: '#D4C29A',
        },
        gold: {
          50: '#FCF8EB',
          100: '#F7ECCB',
          200: '#EED693',
          300: '#E2BC58',
          400: '#D4A432',
          500: '#B8860B',
          600: '#9A6F07',
          700: '#7C5806',
        },
        espresso: {
          950: '#17120E',
          900: '#231B14',
          800: '#362A1F',
          700: '#4F3F31',
          600: '#6B5B4B',
          500: '#8A7968',
        },
      },
    },
  },
  plugins: [],
};
