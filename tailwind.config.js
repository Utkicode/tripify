/** @type {import('tailwindcss').Config} */
export default {
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        warm: {
          bg: '#F8F9FA',
          paper: '#F8F9FA',
          sand: '#F1F5F9',
          card: '#FFFFFF',
        },
        ink: {
          DEFAULT: '#0F172A',
          strong: '#0F172A',
          muted: '#475569',
          faint: '#475569',
        },
        accent: {
          DEFAULT: '#0B4F6C',
          hover: '#083D54',
          pressed: '#062E40',
          gold: '#D97706',
          goldBright: '#F59E0B',
        },
        border: {
          DEFAULT: '#E2E8F0',
        },
        money: {
          green: '#0B4F6C',
          amber: '#D97706',
          red: '#DC2626',
        },
        trust: {
          navy: '#0F172A',
          slate: '#1E293B',
        },
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
        card: '0 1px 2px 0 rgba(15, 23, 42, 0.04)',
        'card-hover': '0 1px 2px 0 rgba(15, 23, 42, 0.06)',
        wallet: 'none',
      },
    },
  },
  plugins: [],
};
