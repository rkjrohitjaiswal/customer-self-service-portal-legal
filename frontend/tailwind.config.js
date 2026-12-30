/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#091326',
          900: '#0F1E36',
          800: '#172A4A',
          700: '#213B66',
          600: '#2D4F85',
          50: '#F2F5FA'
        },
        gold: {
          600: '#A6833C',
          500: '#C5A059',
          400: '#D4B67A',
          100: '#FBF6EC',
          50: '#FDFBF7'
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        serif: ['Cormorant Garamond', 'Georgia', 'serif']
      },
      boxShadow: {
        card: '0 1px 3px rgba(15, 30, 54, 0.06), 0 4px 16px rgba(15, 30, 54, 0.04)',
        elevated: '0 8px 30px rgba(15, 30, 54, 0.08)'
      }
    }
  },
  plugins: []
};
