/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        base: '#1a1b20',
        surface: '#23252c',
        surfaceLight: '#2c2f38',
        accent: '#4da3ff',
        accentSoft: '#8bc3ff',
        lime: '#9dff4d',
        warning: '#ffb84d'
      },
      fontFamily: {
        sans: ['\'Plus Jakarta Sans\'', 'sans-serif']
      },
      boxShadow: {
        glow: '0 0 30px rgba(77, 163, 255, 0.2)'
      }
    }
  },
  plugins: []
}
