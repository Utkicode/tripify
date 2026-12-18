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
    const [mode, setMode] = useState('ai'); // 'ai' | 'weather' | 'smart'
    const [isVisible, setIsVisible] = useState(true);

    useEffect(() => {
        const randomStart = Math.floor(Math.random() * SMART_TIPS.length);
        setRandomIndex(randomStart);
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
            className="border-b border-line py-4 relative text-left"
        >
            <button
                onClick={() => setIsVisible(false)}
                className="absolute top-2 right-0 min-w-11 min-h-11 flex items-center justify-center text-ink-muted hover:text-ink transition-colors"
                aria-label="Dismiss tip"
            >
                <X size={16} strokeWidth={1.75} />
            </button>

            <div className="flex items-start gap-3 pr-11">
                <div
                    className={`w-9 h-9 rounded-lg border border-line bg-surface-soft shrink-0 flex items-center justify-center ${
                        isAi ? 'text-gold-ink' : isWeather ? 'text-gold-ink' : 'text-primary-ink'
                    }`}
                >
                    {isAi ? (
                        <Sparkles size={18} strokeWidth={1.75} />
                    ) : isWeather ? (
                        <WeatherIcon kind={tip.kind} size={18} strokeWidth={1.75} />
                    ) : (
                        <Lightbulb size={18} strokeWidth={1.75} />
                    )}
                </div>

                <div className="min-w-0 flex-1 text-left">
                    <div className="flex items-center flex-wrap gap-x-2 gap-y-0.5 mb-0.5">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                            {isAi
                                ? `Tip of the Day · ${tip.category}`
                                : isWeather
                                    ? `Pro Tip · ${tip.category}`
                                    : `Smart Tip · ${tip.category}`}
                        </p>
                        {isAi && (
                            <span className="text-[10px] font-semibold uppercase tracking-wider px-1.5 py-0.5 rounded bg-surface-soft border border-line text-primary-ink">
                                {aiSource === 'gemini' ? 'AI Live' : 'Personalized'}
                            </span>
                        )}
                    </div>

                    {aiTipLoading && !aiTipOfTheDay ? (
                        <p className="text-sm text-ink-muted leading-relaxed">
                            Personalizing today&apos;s tip from your preferences and trips...
                        </p>
                    ) : (
                        <>
                            {tip.title && (
                                <p className="text-sm font-semibold text-ink leading-snug mb-0.5">
                                    {tip.title}
                                </p>
                            )}
                            <p className="text-sm text-ink-muted leading-relaxed">
                                {tip.text}
                            </p>
                            {tip.reason && (
                                <p className="text-[11px] text-ink-muted mt-1">
                                    {tip.reason}
                                </p>
                            )}
                        </>
                    )}

                    <div className="flex items-center flex-wrap gap-x-4 gap-y-1 mt-1">
                        {tip?.action && tip.action !== 'none' && (
                            <button
                                onClick={() => onViewTip(tip.action, tip.tripId)}
                                className="min-h-11 inline-flex items-center text-xs font-semibold text-primary-ink hover:underline underline-offset-4 transition-colors"
                            >
                                {tip.ctaLabel || 'Show me how'}
                            </button>
                        )}
                        {onOpenProTips && (
                            <button
                                type="button"
                                onClick={onOpenProTips}
                                className="min-h-11 inline-flex items-center gap-1 text-xs font-semibold text-ink hover:text-primary-ink transition-colors"
                            >
                                <span>Pro Tips</span>
                                <ArrowRight size={13} strokeWidth={1.75} />
                            </button>
                        )}
                        {onRefreshAiTip && isAi && (
                            <button
                                type="button"
                                onClick={onRefreshAiTip}
                                disabled={aiTipLoading || quota?.isLimitReached}
                                className="min-h-11 inline-flex items-center gap-1 text-xs font-medium text-ink-muted hover:text-primary-ink disabled:opacity-50 transition-colors tabular-nums"
                                title={quota?.isLimitReached ? 'Daily AI limit reached' : 'Generate fresh Tip of the Day'}
                            >
                                <RefreshCw size={12} className={aiTipLoading ? 'animate-spin' : ''} />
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
                            className="min-h-11 inline-flex items-center text-xs font-medium text-ink-muted hover:text-ink transition-colors"
                        >
                            Next tip
                        </button>
                    </div>
                </div>
            </div>
        </motion.div>
    );
};

export default SmartTipWidget;
