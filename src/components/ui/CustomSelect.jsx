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
                <label className="block text-[11px] font-medium uppercase tracking-wider mb-1.5 text-[#475569]">
                    {label}
                </label>
            )}

            <button
                type="button"
                onClick={() => setIsOpen(!isOpen)}
                className={`
          w-full min-h-11 bg-[#F1F5F9] text-[#0F172A]
          border rounded-lg py-2.5
          ${Icon ? 'pl-10' : 'pl-3.5'} pr-10
          text-base font-medium text-left
          transition-colors outline-none cursor-pointer relative
          flex items-center
          ${error
                        ? 'border-[#DC2626]'
                        : isOpen
                            ? 'border-[#0B4F6C] bg-[#FFFFFF]'
                            : 'border-[#E2E8F0]'
                    }
        `}
            >
                {Icon && (
                    <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${isOpen ? 'text-[#0B4F6C]' : 'text-[#475569]'}`}>
                        <Icon size={17} strokeWidth={1.75} />
                    </div>
                )}

                {selectedOption ? (
                    <div className="flex items-center gap-2">
                        {selectedOption.icon && <selectedOption.icon size={16} style={{ color: selectedOption.color }} />}
                        <span className="truncate">{selectedOption.label}</span>
                    </div>
                ) : (
                    <span className="text-[#475569]">{placeholder}</span>
                )}

                <div className={`absolute right-3 top-1/2 -translate-y-1/2 transition-transform duration-150 ${isOpen ? 'rotate-180 text-[#0B4F6C]' : 'text-[#475569]'}`}>
                    <ChevronDown size={16} strokeWidth={1.75} />
                </div>
            </button>

            {error && <p className="mt-1 text-xs text-[#DC2626]">{error}</p>}

            <AnimatePresence>
                {isOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: 4 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: 4 }}
                        transition={{ duration: 0.12 }}
                        className="absolute z-50 w-full mt-1.5 bg-[#FFFFFF] rounded-lg border border-[#E2E8F0] overflow-hidden"
                    >
                        <div className="px-3.5 py-2 border-b border-[#E2E8F0] text-[11px] font-medium text-[#475569] uppercase tracking-wider">
                            Select option
                        </div>

                        <div className="max-h-60 overflow-y-auto divide-y divide-[#E2E8F0]">
                            {options.map((opt) => (
                                <button
                                    type="button"
                                    key={opt.value}
                                    onClick={() => {
                                        onChange({ target: { value: opt.value } });
                                        setIsOpen(false);
                                    }}
                                    className={`w-full min-h-11 px-3.5 py-2.5 cursor-pointer flex items-center justify-between text-left transition-colors ${
                                        value === opt.value ? 'text-[#0B4F6C] bg-[#F1F5F9]/60' : 'text-[#0F172A] hover:bg-[#F8F9FA]'
                                    }`}
                                >
                                    <div className="flex items-center gap-2.5">
                                        {opt.icon && <opt.icon size={16} style={{ color: opt.color }} />}
                                        <span className="text-sm font-medium">{opt.label}</span>
                                    </div>
                                    {value === opt.value && <Check size={16} strokeWidth={1.75} className="text-[#0B4F6C]" />}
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
