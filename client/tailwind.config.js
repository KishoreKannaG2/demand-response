/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          900: '#0b1329',
          800: '#0f172a',
          700: '#1e293b',
          600: '#334155',
        },
        ivory: '#f8fafc',
        tealAccent: '#06b6d4',
        emeraldAccent: '#10b981',
        amberAccent: '#f59e0b',
        roseAccent: '#ef4444',
      }
    },
  },
  plugins: [],
}
