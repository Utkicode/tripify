import React from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Sparkles, ArrowRight, AlertTriangle, Map, Wallet, CheckSquare } from 'lucide-react';
import { getNextBestActions } from '../../utils/intelligence';

const NBAWidget = ({ trips, user, onActionClick }) => {
    const actions = React.useMemo(() => getNextBestActions(trips, user), [trips, user]);
    const topAction = actions.length > 0 ? actions[0] : null;

    if (!topAction) return null;

    const getIcon = () => {
        if (topAction.id.includes('dest')) return Map;
        if (topAction.id.includes('budget')) return Wallet;
        if (topAction.id.includes('plan')) return CheckSquare;
        if (topAction.type === 'critical') return AlertTriangle;
        return Sparkles;
    };

    const Icon = getIcon();

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={topAction.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className="border-b border-[#E2E8F0] py-4 text-left"
            >
                <div className="flex flex-col gap-3">
                    <div className="flex items-start gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-lg border border-[#E2E8F0] bg-[#F1F5F9] flex items-center justify-center shrink-0 text-[#0B4F6C]">
                            <Icon size={18} strokeWidth={1.75} />
                        </div>
                        <div className="min-w-0 text-left flex-1">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-[#475569] mb-0.5">
                                Recommended Next Step
                            </p>
                            <h2 className="text-sm font-bold tracking-tight text-[#0F172A] leading-snug">
                                {topAction.title}
                            </h2>
                            <p className="text-xs text-[#475569] leading-relaxed mt-0.5">
                                {topAction.message}
                            </p>
                        </div>
                    </div>

                    <button
                        onClick={() => onActionClick(topAction)}
                        className="btn-primary min-h-11 w-full rounded-lg px-4 py-2.5 text-sm"
                    >
                        {topAction.cta} <ArrowRight size={16} strokeWidth={1.75} />
                    </button>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default NBAWidget;
