/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        health: {
          50: '#f0f4ff',
          100: '#e1e8ff',
          200: '#c2d2ff',
          300: '#94b0ff',
          400: '#5c84ff',
          500: '#3357ff',
          600: '#1b32f5',
          700: '#1422c1',
          800: '#161e9b',
          900: '#19207b',
          950: '#0b0a1a', // Custom startup-quality slate-space dark color
        },
        deepviolet: {
          50: '#faf7ff',
          100: '#f4eeff',
          200: '#eadaff',
          300: '#d5bbff',
          400: '#b88dff',
          500: '#9a5cff',
          600: '#833bee',
          700: '#6e27d3',
          800: '#5c1fad',
          950: '#07050f', // Core dark background
        }
      },
      fontFamily: {
        sans: ['Outfit', 'Inter', 'sans-serif'],
      },
      animation: {
        'pulse-slow': 'pulse 4s cubic-bezier(0.4, 0, 0.6, 1) infinite',
        'float': 'float 6s ease-in-out infinite',
        'breath': 'breath 8s ease-in-out infinite',
        'fade-in': 'fadeIn 0.5s ease-out forwards',
        'slide-up': 'slideUp 0.6s cubic-bezier(0.16, 1, 0.3, 1) forwards',
      },
      keyframes: {
        float: {
          '0%, 100%': { transform: 'translateY(0px)' },
          '50%': { transform: 'translateY(-10px)' },
        },
        breath: {
          '0%, 100%': { transform: 'scale(1)', opacity: '0.85' },
          '40%': { transform: 'scale(1.15)', opacity: '1', filter: 'drop-shadow(0 0 25px rgba(139, 92, 246, 0.6))' },
          '60%': { transform: 'scale(1.15)', opacity: '1', filter: 'drop-shadow(0 0 25px rgba(139, 92, 246, 0.6))' },
          '100%': { transform: 'scale(1)', opacity: '0.85' },
        },
        fadeIn: {
          '0%': { opacity: '0' },
          '100%': { opacity: '1' },
        },
        slideUp: {
          '0%': { transform: 'translateY(20px)', opacity: '0' },
          '100%': { transform: 'translateY(0)', opacity: '1' },
        }
      },
      backdropBlur: {
        xs: '2px',
      }
    },
  },
  plugins: [],
}
