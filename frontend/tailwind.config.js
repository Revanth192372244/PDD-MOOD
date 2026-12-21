/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx,ts,tsx}'],
  theme: {
    extend: {
      colors: {
        wellness: {
          primary: '#8B7CF6',
          primaryDark: '#7262E8',
          primarySoft: '#F1EEFE',
          secondary: '#83BDF2',
          secondarySoft: '#EDF6FE',
          accent: '#8ED6B5',
          accentDark: '#52B387',
          accentSoft: '#ECFAF3',
          bg: '#F8F8FC',
          surface: '#FFFFFF',
          text: '#292A3A',
          muted: '#666982',
          border: '#E7E6F2',
          coral: '#F08C8C',
          amber: '#F3BA78',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
      },
      boxShadow: {
        card: '0 4px 24px -6px rgba(41, 42, 58, 0.06), 0 1px 3px rgba(41, 42, 58, 0.03)',
        soft: '0 10px 30px -10px rgba(139, 124, 246, 0.25)',
      },
      borderRadius: {
        '2xl': '1rem',
        '3xl': '1.5rem',
      },
    },
  },
  plugins: [],
};
