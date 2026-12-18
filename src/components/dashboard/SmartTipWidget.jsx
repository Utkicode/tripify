import React, { useState, useEffect } from 'react';
import { motion } from 'motion/react';
import { Lightbulb, X } from 'lucide-react';
import { SMART_TIPS } from './SmartExamples';

const SmartTipWidget = ({ onViewTip }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        const randomStart = Math.floor(Math.random() * SMART_TIPS.length);
        setCurrentIndex(randomStart);
    }, []);

    const tip = SMART_TIPS[currentIndex];

    if (!isVisible) return null;

    return (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="border-b border-[#E2E8F0] py-4 relative text-left"
        >
            <button
                onClick={() => setIsVisible(false)}
                className="absolute top-2 right-0 min-w-11 min-h-11 flex items-center justify-center text-[#475569] hover:text-[#0F172A] transition-colors"
                aria-label="Dismiss tip"
            >
                <X size={16} strokeWidth={1.75} />
            </button>

            <div className="flex items-start gap-3 pr-11">
                <div className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] shrink-0 flex items-center justify-center text-[#0B4F6C]">
                    <Lightbulb size={18} strokeWidth={1.75} />
                </div>
                <div className="min-w-0 text-left">
                    <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-0.5">
                        Smart Tip · {tip.category}
                    </p>
                    <p className="text-sm text-[#0F172A] leading-relaxed">
                        {tip.text}
                    </p>
                    {tip.action !== 'none' && (
                        <button
                            onClick={() => onViewTip(tip.action)}
                            className="min-h-11 inline-flex items-center text-xs font-semibold text-[#0B4F6C] hover:underline underline-offset-4 transition-colors mt-0.5"
                        >
                            Show me how
                        </button>
                    )}
                </div>
            </div>
        </motion.div>
    );
};

export default SmartTipWidget;
