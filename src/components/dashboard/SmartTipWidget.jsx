import React, { useState, useEffect, useMemo } from 'react';
import { motion } from 'motion/react';
import { Lightbulb, Sparkles, X, RefreshCw, ArrowRight } from 'lucide-react';
import { SMART_TIPS } from './SmartExamples';
import WeatherIcon from '../ui/WeatherIcon';

const SmartTipWidget = ({
    onViewTip,
    weatherTip = null,
    aiTipOfTheDay = null,
    aiTipLoading = false,
    aiSource = null,
    quota = null,
    onRefreshAiTip = null,
    onOpenProTips = null
}) => {
    const [randomIndex, setRandomIndex] = useState(0);
    const [mode, setMode] = useState('ai');
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        setRandomIndex(Math.floor(Math.random() * SMART_TIPS.length));
    }, []);

    useEffect(() => {
        if (aiTipOfTheDay) {
            setMode('ai');
        } else if (weatherTip) {
            setMode('weather');
        } else {
            setMode('smart');
        }
    }, [aiTipOfTheDay?.title, weatherTip?.id]);

    const tip = useMemo(() => {
        if (mode === 'ai' && aiTipOfTheDay) {
            return {
                id: 'ai_tip_of_day',
                category: aiTipOfTheDay.category || 'Planning',
                title: aiTipOfTheDay.title,
                text: aiTipOfTheDay.tip,
                reason: aiTipOfTheDay.reason,
                action: aiTipOfTheDay.action || 'none',
                ctaLabel: aiTipOfTheDay.ctaLabel || 'Open trip',
                tripId: aiTipOfTheDay.tripId || null,
                isAi: true
            };
        }
        if (mode === 'weather' && weatherTip) {
            return { ...weatherTip, isWeather: true };
        }
        return SMART_TIPS[randomIndex];
    }, [mode, aiTipOfTheDay, weatherTip, randomIndex]);

    if (!isVisible || (!tip && !aiTipLoading)) return null;

    const handleNextTip = () => {
        if (mode === 'ai' && weatherTip) {
            setMode('weather');
        } else if (mode === 'ai' || mode === 'weather') {
            setMode('smart');
        } else {
            setRandomIndex((prev) => (prev + 1) % SMART_TIPS.length);
        }
    };

    const isAi = Boolean(tip?.isAi);
    const isWeather = Boolean(tip?.isWeather);

    return (
        <motion.div
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.16, ease: 'easeOut' }}
            className="pt-2 border-t border-line relative text-left space-y-2.5"
        >
            <button
                type="button"
                onClick={() => setIsVisible(false)}
                className="absolute top-1.5 right-0 w-8 h-8 rounded-full flex items-center justify-center text-ink-muted hover:text-ink hover:bg-surface-soft transition-colors"
                aria-label="Dismiss tip"
            >
                <X size={14} strokeWidth={1.75} />
            </button>

            <div className="flex items-start gap-2.5 pr-8">
                <div
                    className={`w-8 h-8 rounded-full shrink-0 flex items-center justify-center ${
                        isAi || isWeather ? 'bg-gold-soft text-gold-ink' : 'bg-primary-soft text-primary-ink'
                    }`}
                >
                    {isAi ? (
                        <Sparkles size={15} strokeWidth={1.85} />
                    ) : isWeather ? (
                        <WeatherIcon kind={tip.kind} size={15} strokeWidth={1.85} />
                    ) : (
                        <Lightbulb size={15} strokeWidth={1.85} />
                    )}
                </div>

                <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center flex-wrap gap-1.5 mb-1">
                        <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-soft text-primary-ink">
                            {isAi
                                ? `${aiSource === 'gemini' ? 'Gemini Live' : 'Personalized'} · ${tip.category}`
                                : isWeather
                                    ? `Weather · ${tip.category}`
                                    : `Smart Tip · ${tip.category}`}
                        </span>
                    </div>

                    {aiTipLoading && !aiTipOfTheDay ? (
                        <p className="text-xs text-ink-muted leading-relaxed">
                            Personalizing today&apos;s tip from your preferences and trips...
                        </p>
                    ) : (
                        <>
                            {tip.title && (
                                <p className="text-sm font-semibold text-ink leading-snug mb-1">
                                    {tip.title}
                                </p>
                            )}
                            <p className="text-xs text-ink-muted leading-relaxed">
                                {tip.text}
                            </p>
                            {tip.reason && (
                                <p className="text-[11px] text-ink-muted/80 mt-1 italic">
                                    {tip.reason}
                                </p>
                            )}
                        </>
                    )}
                </div>
            </div>

            <div className="flex items-center flex-wrap gap-2 pt-1">
                {tip?.action && tip.action !== 'none' && (
                    <button
                        type="button"
                        onClick={() => onViewTip(tip.action, tip.tripId)}
                        className="min-h-8 px-3 rounded-full bg-primary-soft text-primary-ink text-xs font-semibold hover:opacity-90 transition-opacity"
                    >
                        {tip.ctaLabel || 'Show me how'}
                    </button>
                )}
                {onOpenProTips && (
                    <button
                        type="button"
                        onClick={onOpenProTips}
                        className="min-h-8 px-2.5 rounded-full text-xs font-semibold text-ink hover:text-primary-ink inline-flex items-center gap-1 transition-colors"
                    >
                        <span>All Pro Tips</span>
                        <ArrowRight size={12} strokeWidth={2} />
                    </button>
                )}
                {onRefreshAiTip && isAi && (
                    <button
                        type="button"
                        onClick={onRefreshAiTip}
                        disabled={aiTipLoading || quota?.isLimitReached}
                        className="min-h-8 px-2.5 rounded-full bg-surface-soft text-xs font-medium text-ink-muted hover:text-primary-ink disabled:opacity-50 inline-flex items-center gap-1 transition-colors tabular-nums"
                        title={quota?.isLimitReached ? 'Daily AI limit reached' : 'Generate fresh Tip of the Day'}
                    >
                        <RefreshCw size={11} className={aiTipLoading ? 'animate-spin' : ''} />
                        <span>
                            {quota?.isLimitReached
                                ? '0 left today'
                                : quota?.isPro
                                    ? 'Refresh'
                                    : `Refresh (${quota?.remaining ?? 3} left)`}
                        </span>
                    </button>
                )}
                <button
                    type="button"
                    onClick={handleNextTip}
                    className="min-h-8 px-2.5 rounded-full text-xs font-medium text-ink-muted hover:text-ink transition-colors ml-auto"
                >
                    Next tip
                </button>
            </div>
        </motion.div>
    );
};

export default SmartTipWidget;
