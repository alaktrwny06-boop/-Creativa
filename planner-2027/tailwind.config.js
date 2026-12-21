/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        cream: '#F8F6F1',
        sand: { DEFAULT: '#EAE3D8', soft: '#F2EDE5', deep: '#DCD2C3' },
        cocoa: { DEFAULT: '#4B3B32', soft: '#5E4C41' },
        mocha: { DEFAULT: '#A58A72', soft: '#C2AD99', ink: '#8A6F58' },
        ink: { DEFAULT: '#292724', muted: '#6B645C', faint: '#9A9289' },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        display: ['Alexandria', '"IBM Plex Sans Arabic"', 'sans-serif'],
      },
      borderRadius: {
        panel: '28px',
        card: '20px',
        field: '14px',
      },
      boxShadow: {
        lift: '0 1px 0 rgba(75,59,50,0.04), 0 12px 32px -12px rgba(75,59,50,0.18)',
        sheet: '0 -8px 40px -12px rgba(41,39,36,0.25)',
      },
      maxWidth: { prose: '38rem' },
    },
  },
  plugins: [],
};
