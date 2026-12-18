import React, { useState, useRef, useEffect } from 'react';
import { ChevronDown, Check } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

const CustomSelect = ({ label, icon: Icon, value, onChange, options = [], className = '', placeholder = "Select...", error }) => {
    const [isOpen, setIsOpen] = useState(false);
    const containerRef = useRef(null);

    useEffect(() => {
        const handleClickOutside = (event) => {
            if (containerRef.current && !containerRef.current.contains(event.target)) {
                setIsOpen(false);
            }
        };
        document.addEventListener('mousedown', handleClickOutside);
        return () => document.removeEventListener('mousedown', handleClickOutside);
    }, []);

    const selectedOption = options.find(opt => opt.value === value);

    return (
        <div className={`relative ${className}`} ref={containerRef}>
            {label && (
                <label className="block text-[11px] font-medium uppercase tracking-wider mb-1.5 text-ink-muted">
                    {label}
                </label>
            )}

            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`
          w-full min-h-11 bg-surface-soft text-ink
          border rounded-lg py-2.5
          ${Icon ? 'pl-10' : 'pl-3.5'} pr-10
          text-base font-medium text-left
          transition-colors outline-none cursor-pointer relative
          flex items-center
          ${error
                        ? 'border-danger'
                        : isOpen
                            ? 'border-primary bg-surface'
                            : 'border-line'
                    }
        `}
            >
                {Icon && (
                    <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${isOpen ? 'text-primary-ink' : 'text-ink-muted'}`}>
                        <Icon size={17} strokeWidth={1.75} />
                    </div>
                )}

                {selectedOption ? (
                    <div className="flex items-center gap-2">
                        {selectedOption.icon && <selectedOption.icon size={16} style={{ color: selectedOption.color }} />}
                        <span className="truncate">{selectedOption.label}</span>
                    </div>
                ) : (
                    <span className="text-ink-muted">{placeholder}</span>
                )}

                <div className={`absolute right-3 top-1/2 -translate-y-1/2 transition-transform duration-150 ${isOpen ? 'rotate-180 text-primary-ink' : 'text-ink-muted'}`}>
                    <ChevronDown size={16} strokeWidth={1.75} />
                </div>
            </button>

            {error && <p className="mt-1 text-xs text-danger-ink">{error}</p>}

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.12 }}
                        className="absolute z-50 w-full mt-1.5 bg-surface rounded-lg border border-line overflow-hidden"
                    >
                        <div className="px-3.5 py-2 border-b border-line text-[11px] font-medium text-ink-muted uppercase tracking-wider">
                            Select option
                        </div>

                        <div className="max-h-60 overflow-y-auto divide-y divide-line">
                            {options.map((opt) => (
                                <button
                                    type="button"
                                    key={opt.value}
                                    onClick={() => {
                                        onChange({ target: { value: opt.value } });
                                        setIsOpen(false);
                                    }}
                                    className={`w-full min-h-11 px-3.5 py-2.5 cursor-pointer flex items-center justify-between text-left transition-colors ${
                                        value === opt.value ? 'text-primary-ink bg-surface-soft/60' : 'text-ink hover:bg-app'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        {opt.icon && <opt.icon size={16} style={{ color: opt.color }} />}
                                        <span className="text-sm font-medium">{opt.label}</span>
                                    </div>
                                    {value === opt.value && <Check size={16} strokeWidth={1.75} className="text-primary-ink" />}
                                </button>
                            ))}
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </div>
    );
};

export default CustomSelect;
