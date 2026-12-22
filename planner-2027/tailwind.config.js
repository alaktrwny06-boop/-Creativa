/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        // BAD' | بدء visual identity
        brand: { DEFAULT: '#8942FE', deep: '#7330E6', soft: '#D4CDFF', tint: '#F1EDFF' },
        sun: { DEFAULT: '#FED728', soft: '#FFEBA2', tint: '#FFF7D9', ink: '#8A6D00' },
        cream: '#F7F7FA',
        sand: { DEFAULT: '#E6E8EC', soft: '#F1F2F5', deep: '#D3D6DD' },
        cocoa: { DEFAULT: '#212529', soft: '#343A40' },
        mocha: { DEFAULT: '#A57CFF', soft: '#D4CDFF', ink: '#6A2BDB' },
        ink: { DEFAULT: '#212529', muted: '#5A606B', faint: '#8D929C' },
      },
      fontFamily: {
        sans: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
        display: ['"IBM Plex Sans Arabic"', 'system-ui', 'sans-serif'],
      },
      borderRadius: {
        panel: '32px',
        card: '24px',
        field: '14px',
      },
      boxShadow: {
        lift: '0 1px 0 rgba(33,37,41,0.04), 0 12px 32px -12px rgba(33,37,41,0.16)',
        sheet: '0 -8px 40px -12px rgba(41,39,36,0.25)',
      },
      maxWidth: { prose: '38rem' },
    },
  },
  plugins: [],
};
