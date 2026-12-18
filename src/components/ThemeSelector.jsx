import React, { useState, useRef, useEffect } from 'react';
import { Sun, Moon, Monitor, Check, Palette, X } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const MODE_ICONS = {
    light: Sun,
    dark: Moon,
    system: Monitor,
};

/**
 * Shared appearance controls for switching Light/Dark/System mode and color presets.
 */
const ThemeSelector = ({ compact = false, onSelectPreset }) => {
    const { mode, resolvedMode, preset, setMode, setPreset, modes, presets } = useTheme();

    return (
        <div className={compact ? 'space-y-3' : 'space-y-4'}>
            {/* Light / Dark / System Segmented Control */}
            <div className="space-y-1.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    Mode
                </p>
                <div className="grid grid-cols-3 gap-1 p-1 bg-surface-soft border border-line rounded-xl">
                    {modes.map((m) => {
                        const Icon = MODE_ICONS[m.id] || Sun;
                        const active = mode === m.id;
                        return (
                            <button
                                key={m.id}
                                type="button"
                                onClick={() => setMode(m.id)}
                                className={`min-h-10 px-2.5 py-1.5 rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${active
                                    ? 'bg-surface text-ink border border-line'
                                    : 'text-ink-muted hover:text-ink border border-transparent'
                                    }`}
                                aria-pressed={active}
                            >
                                <Icon size={14} strokeWidth={1.75} className={active ? 'text-primary-ink' : ''} />
                                <span>{m.label}</span>
                            </button>
                        );
                    })}
                </div>
            </div>

            {/* Color Presets */}
            <div className="space-y-1.5">
                <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                    Color Theme
                </p>
                <div className={compact ? 'grid grid-cols-1 gap-1.5' : 'grid grid-cols-1 sm:grid-cols-2 gap-2'}>
                    {presets.map((p) => {
                        const active = preset === p.id;
                        const swatch = p.swatches[resolvedMode] || p.swatches.light;
                        return (
                            <button
                                key={p.id}
                                type="button"
                                onClick={() => {
                                    setPreset(p.id);
                                    onSelectPreset?.(p.id);
                                }}
                                className={`w-full min-h-11 px-3 py-2 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 ${active
                                    ? 'border-primary bg-primary/10'
                                    : 'border-line bg-surface hover:border-line-strong'
                                    }`}
                                aria-pressed={active}
                            >
                                <div className="flex items-center gap-2.5 min-w-0">
                                    <span
                                        aria-hidden="true"
                                        className="w-6 h-6 rounded-full border border-line flex items-center justify-center shrink-0 overflow-hidden"
                                        style={{ backgroundColor: swatch.bg }}
                                    >
                                        <span
                                            className="w-3.5 h-3.5 rounded-full"
                                            style={{ backgroundColor: swatch.primary }}
                                        />
                                    </span>
                                    <div className="min-w-0">
                                        <p className={`text-xs font-semibold leading-tight truncate ${active ? 'text-primary-ink' : 'text-ink'}`}>
                                            {p.name}
                                        </p>
                                        {!compact && (
                                            <p className="text-[11px] text-ink-muted truncate mt-0.5">
                                                {p.description}
                                            </p>
                                        )}
                                    </div>
                                </div>

                                <div className="flex items-center gap-1.5 shrink-0">
                                    <span
                                        aria-hidden="true"
                                        className="w-2.5 h-2.5 rounded-full"
                                        style={{ backgroundColor: swatch.accent }}
                                    />
                                    {active && (
                                        <span className="w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center">
                                            <Check size={12} strokeWidth={2.5} />
                                        </span>
                                    )}
                                </div>
                            </button>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};

/**
 * Compact header button + popover for quick theme & mode switching anywhere.
 */
export const ThemeMenuButton = ({ onOpen }) => {
    const [open, setOpen] = useState(false);
    const menuRef = useRef(null);

    useEffect(() => {
        if (!open) return;
        const handleOutside = (e) => {
            if (menuRef.current && !menuRef.current.contains(e.target)) {
                setOpen(false);
            }
        };
        const handleEsc = (e) => {
            if (e.key === 'Escape') setOpen(false);
        };
        document.addEventListener('mousedown', handleOutside);
        document.addEventListener('keydown', handleEsc);
        return () => {
            document.removeEventListener('mousedown', handleOutside);
            document.removeEventListener('keydown', handleEsc);
        };
    }, [open]);

    return (
        <div className="relative z-50" ref={menuRef}>
            <button
                type="button"
                onClick={() => {
                    const next = !open;
                    setOpen(next);
                    if (next) onOpen?.();
                }}
                className={`min-w-11 min-h-11 flex items-center justify-center rounded-lg transition-colors ${open ? 'text-primary-ink bg-surface-soft' : 'text-ink-muted hover:text-ink'
                    }`}
                aria-label="Theme and appearance"
                title="Theme & Appearance"
                aria-expanded={open}
            >
                <Palette size={18} strokeWidth={1.75} />
            </button>

            {open && (
                <div className="fixed top-14 inset-x-0 z-50 px-4">
                    <div className="max-w-md mx-auto flex justify-end">
                        <div className="w-72 bg-surface border border-line rounded-2xl p-3.5 text-left shadow-sm">
                            <div className="flex items-center justify-between gap-2 pb-2 mb-2.5 border-b border-line">
                                <span className="text-xs font-bold text-ink">Appearance</span>
                                <button
                                    type="button"
                                    onClick={() => setOpen(false)}
                                    className="w-7 h-7 flex items-center justify-center rounded-lg text-ink-muted hover:text-ink"
                                    aria-label="Close theme menu"
                                >
                                    <X size={14} strokeWidth={1.75} />
                                </button>
                            </div>
                            <ThemeSelector compact />
                        </div>
                    </div>
                </div>
            )}
        </div>
    );
};

export default ThemeSelector;
