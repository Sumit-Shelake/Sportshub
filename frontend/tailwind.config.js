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
        dark: {
          950: '#0a0d14',
          900: '#0f141f',
          850: '#151b2a',
          800: '#1c2438',
          700: '#28334e',
        },
        sports: {
          green: '#10b981', // Optimal / Peak zone
          emerald: '#059669',
          amber: '#f59e0b', // Caution zone
          red: '#ef4444',   // Danger / High fatigue spike
          blue: '#3b82f6',  // Baseline / Active state
          purple: '#8b5cf6',// Personal Best (PB)
        }
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'sans-serif'],
      },
    },
  },
  plugins: [],
}