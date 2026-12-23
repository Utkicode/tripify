/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: [
    './index.html',
    './src/**/*.{js,ts,jsx,tsx}',
  ],
  theme: {
    extend: {
      fontFamily: {
        sans: ['"Plus Jakarta Sans"', 'Inter', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        body: ['Inter', '"Plus Jakarta Sans"', 'ui-sans-serif', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
      colors: {
        app: 'rgb(var(--rgb-bg) / <alpha-value>)',
        surface: {
          DEFAULT: 'rgb(var(--rgb-surface) / <alpha-value>)',
          soft: 'rgb(var(--rgb-surface-soft) / <alpha-value>)',
          muted: 'rgb(var(--rgb-surface-muted) / <alpha-value>)',
          high: 'rgb(var(--rgb-surface-high) / <alpha-value>)',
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
          soft: 'rgb(var(--rgb-primary-soft) / <alpha-value>)',
        },
        secondary: {
          DEFAULT: 'rgb(var(--rgb-secondary) / <alpha-value>)',
          soft: 'rgb(var(--rgb-secondary-soft) / <alpha-value>)',
          ink: 'rgb(var(--rgb-secondary-ink) / <alpha-value>)',
        },
        accent: {
          DEFAULT: 'rgb(var(--rgb-accent) / <alpha-value>)',
          hover: '#0F766E',
          pressed: '#115E59',
          gold: '#D97706',
          goldBright: '#F59E0B',
        },
        gold: {
          DEFAULT: 'rgb(var(--rgb-gold) / <alpha-value>)',
          bright: 'rgb(var(--rgb-gold-bright) / <alpha-value>)',
          ink: 'rgb(var(--rgb-gold-ink) / <alpha-value>)',
          soft: 'rgb(var(--rgb-gold-soft) / <alpha-value>)',
        },
        danger: {
          DEFAULT: 'rgb(var(--rgb-danger) / <alpha-value>)',
          hover: 'rgb(var(--rgb-danger-hover) / <alpha-value>)',
          ink: 'rgb(var(--rgb-danger-ink) / <alpha-value>)',
          soft: 'rgb(var(--rgb-danger-soft) / <alpha-value>)',
        },
        success: {
          DEFAULT: 'rgb(var(--rgb-success) / <alpha-value>)',
        },
        cat: {
          transport: '#2563EB',
          stay: '#7C3AED',
          food: '#D97706',
          activity: '#059669',
          misc: '#475569',
          settlement: '#0D9488',
        },
        ink: {
          DEFAULT: 'rgb(var(--rgb-ink) / <alpha-value>)',
          strong: 'rgb(var(--rgb-ink) / <alpha-value>)',
          muted: 'rgb(var(--rgb-ink-muted) / <alpha-value>)',
          faint: 'rgb(var(--rgb-ink-muted) / <alpha-value>)',
        },
        border: {
          DEFAULT: 'rgb(var(--rgb-border) / <alpha-value>)',
        },
        money: {
          green: 'rgb(var(--rgb-secondary) / <alpha-value>)',
          amber: 'rgb(var(--rgb-gold) / <alpha-value>)',
          red: 'rgb(var(--rgb-danger) / <alpha-value>)',
        },
        trust: {
          navy: '#00355F',
          slate: '#191C1F',
        },
      },
      borderRadius: {
        sm: '0.5rem',
        DEFAULT: '0.75rem',
        md: '1rem',
        lg: '1.25rem',
        xl: '1.5rem',
        full: '9999px',
      },
      boxShadow: {
        xs: '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        card: '0 1px 2px 0 rgba(0, 0, 0, 0.04)',
        'card-hover': '0 2px 6px 0 rgba(0, 53, 95, 0.06)',
        wallet: 'none',
      },
    },
  },
  plugins: [],
};
