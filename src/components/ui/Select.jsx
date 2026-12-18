import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const Select = ({ label, icon: Icon, options = [], className = '', error, ...props }) => {
    const [isFocused, setIsFocused] = useState(false);

    return (
        <div className={`relative ${className}`}>
            {label && (
                <label className={`block text-[11px] font-medium uppercase tracking-wider mb-1.5 transition-colors ${isFocused ? 'text-primary-ink' : 'text-ink-muted'}`}>
                    {label}
                </label>
            )}
            <div className="relative">
                {Icon && (
                    <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${isFocused ? 'text-primary-ink' : 'text-ink-muted'}`}>
                        <Icon size={17} strokeWidth={1.75} />
                    </div>
                )}

                <select
                    {...props}
                    onFocus={(e) => {
                        setIsFocused(true);
                        props.onFocus && props.onFocus(e);
                    }}
                    onBlur={(e) => {
                        setIsFocused(false);
                        props.onBlur && props.onBlur(e);
                    }}
                    className={`
            w-full min-h-11 bg-surface-soft text-ink appearance-none
            border rounded-lg py-2.5
            ${Icon ? 'pl-10' : 'pl-3.5'} pr-10
            text-base font-medium
            transition-colors outline-none cursor-pointer
            ${error
                            ? 'border-danger'
                            : isFocused
                                ? 'border-primary bg-surface'
                                : 'border-line'
                        }
          `}
                >
                    {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>

                <div className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${isFocused ? 'text-primary-ink' : 'text-ink-muted'}`}>
                    <ChevronDown size={16} strokeWidth={1.75} />
                </div>
            </div>
            {error && <p className="mt-1 text-xs text-danger-ink">{error}</p>}
        </div>
    );
};

export default Select;
