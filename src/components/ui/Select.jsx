import React, { useState } from 'react';
import { ChevronDown } from 'lucide-react';

const Select = ({ label, icon: Icon, options = [], className = '', error, ...props }) => {
    const [isFocused, setIsFocused] = useState(false);

    return (
        <div className={`relative ${className}`}>
            {label && (
                <label className={`block text-[11px] font-medium uppercase tracking-wider mb-1.5 transition-colors ${isFocused ? 'text-[#0B4F6C]' : 'text-[#475569]'}`}>
                    {label}
                </label>
            )}
            <div className="relative">
                {Icon && (
                    <div className={`absolute left-3 top-1/2 -translate-y-1/2 transition-colors ${isFocused ? 'text-[#0B4F6C]' : 'text-[#475569]'}`}>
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
            w-full min-h-11 bg-[#F1F5F9] text-[#0F172A] appearance-none
            border rounded-lg py-2.5
            ${Icon ? 'pl-10' : 'pl-3.5'} pr-10
            text-base font-medium
            transition-colors outline-none cursor-pointer
            ${error
                            ? 'border-[#DC2626]'
                            : isFocused
                                ? 'border-[#0B4F6C] bg-[#FFFFFF]'
                                : 'border-[#E2E8F0]'
                        }
          `}
                >
                    {options.map((opt) => (
                        <option key={opt.value} value={opt.value}>
                            {opt.label}
                        </option>
                    ))}
                </select>

                <div className={`absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none transition-colors ${isFocused ? 'text-[#0B4F6C]' : 'text-[#475569]'}`}>
                    <ChevronDown size={16} strokeWidth={1.75} />
                </div>
            </div>
            {error && <p className="mt-1 text-xs text-[#DC2626]">{error}</p>}
        </div>
    );
};

export default Select;
