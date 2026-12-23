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
    const isCritical = topAction.type === 'critical';

    return (
        <AnimatePresence mode="wait">
            <motion.div
                key={topAction.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                className={`rounded-2xl border p-4 sm:p-5 text-left ${
                    isCritical
                        ? 'bg-danger-soft/55 border-danger/25'
                        : 'bg-gold-soft/65 border-gold/25'
                }`}
            >
                <div className="flex flex-col gap-3.5">
                    <div className="flex items-start gap-3 min-w-0">
                        <div className={`w-10 h-10 rounded-full bg-surface border border-line flex items-center justify-center shrink-0 ${isCritical ? 'text-danger-ink' : 'text-gold-ink'}`}>
                            <Icon size={18} strokeWidth={1.85} />
                        </div>
                        <div className="min-w-0 text-left flex-1">
                            <p className={`text-[10px] font-semibold uppercase tracking-wider mb-0.5 ${isCritical ? 'text-danger-ink' : 'text-gold-ink'}`}>
                                Recommended Next Step
                            </p>
                            <h2 className="text-sm font-bold tracking-tight text-ink leading-snug">
                                {topAction.title}
                            </h2>
                            <p className="text-xs text-ink-muted leading-relaxed mt-1">
                                {topAction.message}
                            </p>
                        </div>
                    </div>

                    <button
                        type="button"
                        onClick={() => onActionClick(topAction)}
                        className="btn-primary min-h-10 w-full text-xs"
                    >
                        <span>{topAction.cta}</span>
                        <ArrowRight size={14} strokeWidth={2} />
                    </button>
                </div>
            </motion.div>
        </AnimatePresence>
    );
};

export default NBAWidget;
