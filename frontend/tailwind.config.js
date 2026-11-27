/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,ts,jsx,tsx}'],
  theme: {
    extend: {
      colors: {
        brand: {
          navy: '#022B3A',
          teal: '#1F7A8C',
          sky: '#BFDBF7',
          mist: '#E1E5F2',
          white: '#FFFFFF',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', '"Inter"', 'system-ui', '-apple-system', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px 0 rgba(2, 43, 58, 0.06), 0 1px 2px -1px rgba(2, 43, 58, 0.04)',
        elevated: '0 10px 25px -5px rgba(2, 43, 58, 0.10), 0 8px 10px -6px rgba(2, 43, 58, 0.06)',
      },
    },
  },
  plugins: [],
};
