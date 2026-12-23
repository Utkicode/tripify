import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';

const MODE_STORAGE_KEY = 'travelcfo_theme_mode';
const PRESET_STORAGE_KEY = 'travelcfo_theme_preset';

export const THEME_MODES = [
  { id: 'light', label: 'Light' },
  { id: 'dark', label: 'Dark' },
  { id: 'system', label: 'System' },
];

export const THEME_PRESETS = [
  {
    id: 'maritime',
    name: 'Maritime Ledger',
    description: 'Cobalt & crisp teal precision',
    swatches: {
      light: { bg: '#F9F9FE', primary: '#00355F', accent: '#0D9488' },
      dark: { bg: '#111317', primary: '#A0C9FF', accent: '#2DD4BF' },
    },
  },
];

const ThemeContext = createContext(null);

const getSystemMode = () => {
  if (typeof window === 'undefined' || !window.matchMedia) return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
};

export const ThemeProvider = ({ children }) => {
  const [mode, setModeState] = useState(() => {
    try {
      const saved = localStorage.getItem(MODE_STORAGE_KEY);
      if (saved === 'light' || saved === 'dark' || saved === 'system') return saved;
    } catch {
      // Ignore storage access errors
    }
    return 'light';
  });

  const [preset, setPresetState] = useState(() => {
    try {
      return localStorage.getItem(PRESET_STORAGE_KEY) || 'maritime';
    } catch {
      return 'maritime';
    }
  });

  const [systemMode, setSystemMode] = useState(getSystemMode);

  useEffect(() => {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e) => setSystemMode(e.matches ? 'dark' : 'light');
    if (mq.addEventListener) mq.addEventListener('change', onChange);
    else if (mq.addListener) mq.addListener(onChange);
    return () => {
      if (mq.removeEventListener) mq.removeEventListener('change', onChange);
      else if (mq.removeListener) mq.removeListener(onChange);
    };
  }, []);

  const resolvedMode = mode === 'system' ? systemMode : mode;

  useEffect(() => {
    const root = document.documentElement;
    if (resolvedMode === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    root.setAttribute('data-theme', preset);
  }, [resolvedMode, preset]);

  const setMode = (nextMode) => {
    const safe = nextMode === 'dark' || nextMode === 'system' ? nextMode : 'light';
    setModeState(safe);
    try {
      localStorage.setItem(MODE_STORAGE_KEY, safe);
    } catch {
      // Ignore storage errors
    }
  };

  const setPreset = (nextPreset) => {
    setPresetState(nextPreset || 'maritime');
    try {
      localStorage.setItem(PRESET_STORAGE_KEY, nextPreset || 'maritime');
    } catch {
      // Ignore storage errors
    }
  };

  const value = useMemo(
    () => ({
      mode,
      resolvedMode,
      preset,
      setMode,
      setPreset,
      modes: THEME_MODES,
      presets: THEME_PRESETS,
    }),
    [mode, resolvedMode, preset]
  );

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
};

export const useTheme = () => {
  const ctx = useContext(ThemeContext);
  if (!ctx) {
    throw new Error('useTheme must be used within ThemeProvider');
  }
  return ctx;
};
