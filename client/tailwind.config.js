/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        navy: {
          950: '#071124',
          900: '#0B1A36',
          800: '#10264C',
          700: '#183668',
          600: '#214887',
        },
        brand: {
          50: '#EFF6FF',
          100: '#DBEAFE',
          200: '#BFDBFE',
          400: '#60A5FA',
          500: '#2563EB',
          600: '#1D4ED8',
          700: '#1E40AF',
        },
        skyaccent: {
          400: '#38BDF8',
          500: '#0EA5E9',
        },
      },
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', '-apple-system', 'sans-serif'],
        display: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      boxShadow: {
        card: '0 1px 3px rgba(11, 26, 54, 0.06), 0 8px 24px -4px rgba(11, 26, 54, 0.06)',
        elevated: '0 12px 36px -8px rgba(11, 26, 54, 0.14)',
        glass: '0 20px 50px -12px rgba(7, 17, 36, 0.35)',
      },
    },
  },
  plugins: [],
};
