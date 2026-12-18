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
        app: 'rgb(var(--rgb-bg) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--rgb-surface) / <alpha-value>)',
          soft: 'rgb(var(--rgb-surface-soft) / <alpha-value>)',
          muted: 'rgb(var(--rgb-surface-muted) / <alpha-value>)',
        },
        line: {
          DEFAULT: 'rgb(var(--rgb-border) / <alpha-value>)',
          strong: 'rgb(var(--rgb-border-strong) / <alpha-value>)',
        },
        primary: {
          DEFAULT: 'rgb(var(--rgb-primary) / <alpha-value>)',
          hover: 'rgb(var(--rgb-primary-hover) / <alpha-value>)',
          pressed: 'rgb(var(--rgb-primary-pressed) / <alpha-value>)',
          ink: 'rgb(var(--rgb-primary-ink) / <alpha-value>)',
        },
        gold: {
          DEFAULT: 'rgb(var(--rgb-gold) / <alpha-value>)',
          bright: 'rgb(var(--rgb-gold-bright) / <alpha-value>)',
          ink: 'rgb(var(--rgb-gold-ink) / <alpha-value>)',
        },
        danger: {
          DEFAULT: 'rgb(var(--rgb-danger) / <alpha-value>)',
          hover: 'rgb(var(--rgb-danger-hover) / <alpha-value>)',
          ink: 'rgb(var(--rgb-danger-ink) / <alpha-value>)',
        },
        warm: {
          bg: '#F8F9FA',
          paper: '#F8F9FA',
          sand: '#F1F5F9',
          card: '#FFFFFF',
        },
        ink: {
          DEFAULT: 'rgb(var(--rgb-ink) / <alpha-value>)',
          strong: '#0F172A',
          muted: 'rgb(var(--rgb-ink-muted) / <alpha-value>)',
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
