/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      fontFamily: {
        sans: ['Inter', 'system-ui', '-apple-system', 'Segoe UI', 'Roboto', 'sans-serif'],
      },
      colors: {
        ink: { DEFAULT: '#1a1d23', 2: '#4a505c', 3: '#6b7280' },
        line: '#e4e6ea',
        page: '#f5f6f8',
        s1: '#2a78d6',
        s2: '#eb6834',
        s3: '#1baf7a',
        bad: '#d03b3b',
        warn: '#fab219',
        good: '#0ca30c',
      },
      borderRadius: { card: '12px' },
    },
  },
  plugins: [],
};
