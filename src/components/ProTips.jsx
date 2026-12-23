import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { motion } from 'motion/react';
import { Sparkles, RefreshCw, SlidersHorizontal, ArrowRight, Lock, AlertCircle } from 'lucide-react';
import SEO from './common/SEO';
import { SITE_URL } from '../constants';
import { useProfile } from '../context/ProfileContext';
import { fetchTripWeather } from '../services/weatherService';
import {
    FREE_DAILY_AI_LIMIT,
    PRO_TIP_CATEGORIES,
    fetchPersonalizedProTips,
    getQuotaStatus,
    isProTipsApiConfigured
} from '../services/proTipsService';
import ProTipsPlanModal from './ProTipsPlanModal';

const STATIC_FIELD_GUIDE = [
    {
        id: 1,
        num: '01',
        category: 'Money',
        title: 'Log it while the bill is still on the table.',
        content: 'Waiting until night is why group totals break. Open Expenses, type the amount and two words—category and Trip Day auto-fill—and save in under 10 seconds.'
    },
    {
        id: 2,
        num: '02',
        category: 'Money',
        title: 'Keep itinerary estimates separate from real spend.',
        content: 'Use Planned Est. in your Itinerary while researching, then log only actual payments in Expenses. That way your Plan vs. Reality view tells you exactly where you over- or under-estimated.'
    },
    {
        id: 3,
        num: '03',
        category: 'Planning',
        title: 'Pin your stops on the Map before you leave WiFi.',
        content: 'Pinning hotels, stations, and key sights into each day lets you check route order at a glance and launch Google Maps directions in one tap when data is spotty.'
    },
    {
        id: 4,
        num: '04',
        category: 'Planning',
        title: 'Tag flights and stays under Pre-Trip.',
        content: 'Advance bookings paid weeks before Day 1 shouldn’t clutter Day 1’s daily food and cab spend. Log them under Pre-Trip so your daily burn rate stays accurate.'
    },
    {
        id: 5,
        num: '05',
        category: 'Groups',
        title: 'Collect phone numbers, dietary notes, and UPI IDs upfront.',
        content: 'Adding everyone’s dietary preferences and UPI handles in the Travelers tab once saves ten group-chat messages when booking restaurants or settling up at checkout.'
    },
    {
        id: 6,
        num: '06',
        category: 'Groups',
        title: 'Settle once at the end using the Settlement Plan.',
        content: 'Don’t transfer money after every cab ride. Let TravelCFO net out who paid what, then use Mark Paid in the Settlement Plan to clear everyone’s balance cleanly.'
    },
    {
        id: 7,
        num: '07',
        category: 'On the Road',
        title: 'Download offline maps and keep one digital ID backup.',
        content: 'Save your destination area for offline use in Google Maps on hotel WiFi, and keep basic travel insurance handy—a small upfront habit that prevents expensive surprises.'
    }
];

const PACE_DISPLAY = {
    RELAXED: 'Relaxed pace',
    MODERATE: 'Moderate pace',
    PACKED: 'Packed pace'
};

const TRANSPORT_DISPLAY = {
    PUBLIC: 'Public transit',
    PRIVATE: 'Private / Taxi',
    WALKING: 'Walking-heavy'
};

const ProTips = ({ user = null, tripsList = [], setCurrentView = null, setCurrentTripId = null }) => {
    const { profile, updateProfile } = useProfile() || {};
    const [selectedCategory, setSelectedCategory] = useState('All');
    const [selectedTripId, setSelectedTripId] = useState('all');
    const [aiData, setAiData] = useState(null);
    const [quota, setQuota] = useState(() => getQuotaStatus(profile, user?.uid));
    const [loadingAi, setLoadingAi] = useState(false);
    const [statusNotice, setStatusNotice] = useState('');
    const [isPlanModalOpen, setIsPlanModalOpen] = useState(false);

    const activeTrips = useMemo(() => {
        return (tripsList || [])
            .filter((t) => !t.isArchived && !t.isCompleted)
            .sort((a, b) => (a.startDate || '9999-12-31').localeCompare(b.startDate || '9999-12-31'));
    }, [tripsList]);

    const hasOnlyCompletedTrips = useMemo(() => {
        const nonArchived = (tripsList || []).filter((t) => !t.isArchived);
        return nonArchived.length > 0 && activeTrips.length === 0;
    }, [tripsList, activeTrips.length]);

    const focusedTrip = useMemo(() => {
        if (selectedTripId !== 'all') {
            return activeTrips.find((t) => t.id === selectedTripId) || null;
        }
        return activeTrips[0] || null;
    }, [activeTrips, selectedTripId]);

    useEffect(() => {
        if (selectedTripId !== 'all' && !activeTrips.some((t) => t.id === selectedTripId)) {
            setSelectedTripId('all');
        }
    }, [selectedTripId, activeTrips]);

    useEffect(() => {
        if (user?.uid) {
            setQuota(getQuotaStatus(profile, user.uid));
        }
    }, [profile, user?.uid]);

    const loadProTips = useCallback(async ({ forceRefresh = false } = {}) => {
        if (!user?.uid) return;
        setLoadingAi(true);
        setStatusNotice('');

        try {
            let tripWeather = null;
            if (focusedTrip?.destination) {
                tripWeather = await fetchTripWeather({
                    destination: focusedTrip.destination,
                    startDate: focusedTrip.startDate,
                    endDate: focusedTrip.endDate
                }).catch(() => null);
            }

            const result = await fetchPersonalizedProTips({
                userId: user.uid,
                profile,
                updateProfile,
                tripsList: activeTrips,
                selectedTripId,
                tripWeather,
                forceRefresh
            });

            setAiData(result.data);
            setQuota(result.quota);

            if (result.limitBlocked) {
                setStatusNotice('Daily AI refresh limit reached on the Free plan. Showing your latest cached/saved tips.');
            } else if (result.error) {
                setStatusNotice(`Live AI check paused (${result.error}). Showing preference-matched tips.`);
            }
        } finally {
            setLoadingAi(false);
        }
    }, [user?.uid, profile, updateProfile, activeTrips, selectedTripId, focusedTrip]);

    // Trigger load when user, selectedTripId, or key profile/trip inputs change
    useEffect(() => {
        if (!user?.uid) return;
        loadProTips({ forceRefresh: false });
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        user?.uid,
        selectedTripId,
        profile?.preferences?.travelPace,
        profile?.preferences?.transportPreference,
        profile?.preferences?.dayStartTime,
        profile?.behavior?.dailyBudgetSoftLimit,
        activeTrips.length
    ]);

    const handleRefreshClick = () => {
        if (quota?.isLimitReached) {
            setIsPlanModalOpen(true);
            return;
        }
        loadProTips({ forceRefresh: true });
    };

    const categories = ['All', ...PRO_TIP_CATEGORIES];

    const displayedAiTips = useMemo(() => {
        const list = aiData?.proTips || [];
        if (selectedCategory === 'All') return list;
        return list.filter((t) => t.category === selectedCategory);
    }, [aiData, selectedCategory]);

    const filteredFieldGuide = useMemo(() => {
        if (selectedCategory === 'All') return STATIC_FIELD_GUIDE;
        return STATIC_FIELD_GUIDE.filter((t) => t.category === selectedCategory);
    }, [selectedCategory]);

    const apiConfigured = isProTipsApiConfigured();
    const prefs = profile?.preferences || {};
    const behavior = profile?.behavior || {};
    const tipOfTheDay = aiData?.tipOfTheDay || null;

    return (
        <div className="bg-app text-left overflow-x-hidden pb-6 space-y-5">
            <SEO
                title="Travel Pro Tips — Personalized AI & Daily Advice | TravelCFO"
                description="Real-time AI Pro Tips and Tip of the Day tailored to your saved travel preferences, active trips, and budgets."
                canonical={`${SITE_URL}/?view=protips`}
            />

            {/* Header */}
            <motion.div
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.2 }}
                className="pt-2 pb-4 border-b border-line space-y-3"
            >
                <div className="flex items-start justify-between gap-3">
                    <div>
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-gold-ink mb-1">
                            Pro Tips · Real-Time Intelligence
                        </p>
                        <h1 className="text-2xl font-bold text-ink tracking-tight leading-tight">
                            Smart advice for your trips.
                        </h1>
                    </div>
                    {user && (
                        <button
                            type="button"
                            onClick={() => setIsPlanModalOpen(true)}
                            className="min-h-9 px-2.5 py-1 rounded-full bg-surface border border-line hover:border-primary text-[11px] font-semibold text-ink inline-flex items-center gap-1.5 shrink-0 tabular-nums transition-colors"
                        >
                            <Sparkles size={12} className="text-gold-ink" />
                            <span>
                                {quota?.isPro
                                    ? 'Pro'
                                    : `Free · ${quota?.remaining ?? FREE_DAILY_AI_LIMIT}/${FREE_DAILY_AI_LIMIT}`}
                            </span>
                        </button>
                    )}
                </div>

                <p className="text-sm text-ink-muted leading-relaxed">
                    Personalized Tip of the Day and trip tips built from your saved preferences, budgets, and live destination conditions.
                </p>

                {/* Freemium Usage Meter (Authenticated) */}
                {user && !quota?.isPro && (
                    <div className="bg-surface border border-line rounded-xl p-3 space-y-2">
                        <div className="flex items-center justify-between gap-2 text-xs">
                            <span className="font-medium text-ink-muted">
                                Daily AI generations ({quota.used} of {FREE_DAILY_AI_LIMIT} used)
                            </span>
                            <button
                                type="button"
                                onClick={() => setIsPlanModalOpen(true)}
                                className="font-semibold text-primary-ink hover:underline shrink-0"
                            >
                                View limits
                            </button>
                        </div>
                        <div className="w-full h-1.5 bg-surface-soft rounded-full overflow-hidden">
                            <div
                                className={`h-full transition-all duration-300 ${
                                    quota.isLimitReached ? 'bg-gold' : 'bg-primary'
                                }`}
                                style={{ width: `${Math.min(100, (quota.used / FREE_DAILY_AI_LIMIT) * 100)}%` }}
                            />
                        </div>
                    </div>
                )}
            </motion.div>

            {/* Unauthenticated Banner */}
            {!user && (
                <div className="bg-surface border border-line border-l-4 border-l-primary rounded-2xl p-4 space-y-2">
                    <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-primary-ink">
                        <Sparkles size={14} className="text-gold-ink" />
                        <span>Personalized AI Pro Tips</span>
                    </div>
                    <p className="text-sm text-ink font-semibold">
                        Sign in to unlock your real-time Tip of the Day &amp; trip-specific Pro Tips.
                    </p>
                    <p className="text-xs text-ink-muted leading-relaxed">
                        Free accounts include {FREE_DAILY_AI_LIMIT} daily AI tip refreshes tailored to your travel pace, transport style, daily budget limit, and active trips.
                    </p>
                </div>
            )}

            {/* Authenticated Personalization & Trip Controls */}
            {user && (
                <div className="space-y-3">
                    {/* Trip Focus Selector */}
                    {activeTrips.length > 0 ? (
                        <div className="space-y-1.5">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                                Trip Context
                            </p>
                            <div className="flex gap-2 overflow-x-auto flex-nowrap pb-0.5 scrollbar-hide">
                                <button
                                    type="button"
                                    onClick={() => setSelectedTripId('all')}
                                    className={`min-h-10 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                                        selectedTripId === 'all'
                                            ? 'bg-primary text-white border-primary'
                                            : 'bg-surface text-ink-muted border-line hover:text-ink'
                                    }`}
                                >
                                    All Active Trips
                                </button>
                                {activeTrips.map((trip) => (
                                    <button
                                        key={trip.id}
                                        type="button"
                                        onClick={() => setSelectedTripId(trip.id)}
                                        className={`min-h-10 px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                                            selectedTripId === trip.id
                                                ? 'bg-primary text-white border-primary'
                                                : 'bg-surface text-ink-muted border-line hover:text-ink'
                                        }`}
                                    >
                                        {trip.tripName || trip.destination || 'Untitled Trip'}
                                    </button>
                                ))}
                            </div>
                        </div>
                    ) : hasOnlyCompletedTrips ? (
                        <p className="text-xs text-ink-muted bg-surface border border-line rounded-xl px-3.5 py-2.5">
                            Completed trips are excluded from Pro Tips. Showing advice based on your saved preferences.
                        </p>
                    ) : null}

                    {/* Active Preferences Summary + Refresh Action */}
                    <div className="bg-surface border border-line rounded-xl p-3.5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <span className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                                Using your saved preferences
                            </span>
                            {setCurrentView && (
                                <button
                                    type="button"
                                    onClick={() => setCurrentView('profile')}
                                    className="inline-flex items-center gap-1 text-xs font-semibold text-primary-ink hover:underline"
                                >
                                    <SlidersHorizontal size={12} />
                                    <span>Edit</span>
                                </button>
                            )}
                        </div>

                        <div className="flex flex-wrap gap-1.5">
                            <span className="px-2.5 py-1 rounded-md bg-surface-soft border border-line text-[11px] font-medium text-ink">
                                {PACE_DISPLAY[prefs.travelPace] || 'Moderate pace'}
                            </span>
                            <span className="px-2.5 py-1 rounded-md bg-surface-soft border border-line text-[11px] font-medium text-ink">
                                {TRANSPORT_DISPLAY[prefs.transportPreference] || 'Public transit'}
                            </span>
                            <span className="px-2.5 py-1 rounded-md bg-surface-soft border border-line text-[11px] font-medium text-ink tabular-nums">
                                Starts {prefs.dayStartTime || '09:00'}
                            </span>
                            {Number(behavior.dailyBudgetSoftLimit) > 0 && (
                                <span className="px-2.5 py-1 rounded-md bg-surface-soft border border-line text-[11px] font-medium text-ink tabular-nums">
                                    Cap {behavior.defaultCurrency || 'INR'} {Number(behavior.dailyBudgetSoftLimit).toLocaleString()}/day
                                </span>
                            )}
                        </div>

                        <div className="pt-1 flex items-center justify-between gap-2 flex-wrap border-t border-line">
                            <span className="text-[11px] text-ink-muted">
                                {aiData?.source === 'gemini'
                                    ? 'Live Gemini AI · Cached for today'
                                    : apiConfigured
                                        ? 'Ready for live Gemini generation'
                                        : 'Add VITE_GEMINI_API_KEY in .env for live AI'}
                            </span>
                            <button
                                type="button"
                                onClick={handleRefreshClick}
                                disabled={loadingAi}
                                className={`min-h-10 px-3.5 py-2 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors ${
                                    quota?.isLimitReached
                                        ? 'bg-surface-soft text-ink-muted border border-line'
                                        : 'bg-primary text-white hover:bg-primary-hover'
                                }`}
                            >
                                {quota?.isLimitReached ? (
                                    <>
                                        <Lock size={13} />
                                        <span>Daily Limit Reached</span>
                                    </>
                                ) : (
                                    <>
                                        <RefreshCw size={13} className={loadingAi ? 'animate-spin' : ''} />
                                        <span>{loadingAi ? 'Generating...' : 'Refresh AI Tips'}</span>
                                    </>
                                )}
                            </button>
                        </div>
                    </div>

                    {statusNotice && (
                        <div className="flex items-start gap-2 p-3 rounded-xl bg-surface-soft border border-line text-xs text-ink-muted">
                            <AlertCircle size={15} className="text-gold-ink shrink-0 mt-0.5" />
                            <span>{statusNotice}</span>
                        </div>
                    )}

                    {/* Tip of the Day Hero Card */}
                    {tipOfTheDay && (
                        <div className="bg-surface border border-line border-l-4 border-l-gold rounded-2xl p-5 space-y-2.5">
                            <div className="flex items-center justify-between gap-2 flex-wrap">
                                <div className="flex items-center gap-2">
                                    <Sparkles size={14} className="text-gold-ink" />
                                    <span className="text-[11px] font-bold uppercase tracking-wider text-gold-ink">
                                        Tip of the Day
                                    </span>
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-ink">
                                        · {tipOfTheDay.category}
                                    </span>
                                </div>
                                <span className="text-[10px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-full bg-surface-soft border border-line text-ink-muted">
                                    {aiData?.source === 'gemini' ? 'Gemini Live' : 'Smart Match'}
                                </span>
                            </div>

                            <h2 className="text-lg font-bold text-ink tracking-tight leading-snug">
                                {tipOfTheDay.title}
                            </h2>
                            <p className="text-sm text-ink-muted leading-relaxed">
                                {tipOfTheDay.tip}
                            </p>

                            <div className="pt-1 flex items-center justify-between gap-3 flex-wrap">
                                <span className="text-[11px] text-ink-muted">
                                    {tipOfTheDay.reason}
                                </span>
                                {tipOfTheDay.tripId && setCurrentTripId && (
                                    <button
                                        type="button"
                                        onClick={() => setCurrentTripId(tipOfTheDay.tripId)}
                                        className="min-h-9 inline-flex items-center gap-1 text-xs font-semibold text-primary-ink hover:underline"
                                    >
                                        <span>{tipOfTheDay.ctaLabel || 'Open trip'}</span>
                                        <ArrowRight size={13} />
                                    </button>
                                )}
                            </div>
                        </div>
                    )}
                </div>
            )}

            {/* Category Filter Pills */}
            <div className="flex gap-2 overflow-x-auto flex-nowrap pb-0.5 scrollbar-hide">
                {categories.map((cat) => (
                    <button
                        key={cat}
                        type="button"
                        onClick={() => setSelectedCategory(cat)}
                        className={`min-h-[44px] px-3.5 py-2 rounded-full text-xs font-semibold whitespace-nowrap border transition-colors shrink-0 ${
                            selectedCategory === cat
                                ? 'bg-primary text-white border-primary'
                                : 'bg-surface text-ink-muted border-line hover:text-ink'
                        }`}
                    >
                        {cat}
                    </button>
                ))}
            </div>

            {/* Personalized AI Pro Tips List */}
            {user && displayedAiTips.length > 0 && (
                <section className="space-y-2.5">
                    <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                            Personalized Pro Tips
                        </p>
                        <span className="text-[11px] text-ink-muted tabular-nums">
                            {displayedAiTips.length} {displayedAiTips.length === 1 ? 'tip' : 'tips'}
                        </span>
                    </div>
                    <div className="divide-y divide-line border-y border-line bg-surface rounded-2xl px-4">
                        {displayedAiTips.map((tip, index) => (
                            <div key={tip.id || index} className="py-4">
                                <div className="flex items-center justify-between gap-2 mb-1.5">
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-primary-ink">
                                        {tip.category}
                                    </span>
                                    {tip.tag && (
                                        <span className="text-[10px] font-medium px-2 py-0.5 rounded-full bg-surface-soft border border-line text-ink-muted">
                                            {tip.tag}
                                        </span>
                                    )}
                                </div>
                                <h3 className="text-base font-semibold text-ink tracking-tight mb-1">
                                    {tip.title}
                                </h3>
                                <p className="text-sm text-ink-muted leading-relaxed">
                                    {tip.content}
                                </p>
                            </div>
                        ))}
                    </div>
                </section>
            )}

            {/* Evergreen Field Guide */}
            <section className="space-y-2.5 pt-1">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                    Essential Field Guide
                </p>
                {filteredFieldGuide.length > 0 && (
                    <div className="divide-y divide-line border-y border-line">
                        {filteredFieldGuide.map((tip) => (
                            <div key={tip.id} className="py-4">
                                <div className="flex items-center gap-2.5 mb-1.5">
                                    <span className="font-mono text-[11px] font-bold text-gold-ink tabular-nums">{tip.num}</span>
                                    <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">{tip.category}</span>
                                </div>
                                <h3 className="text-base font-semibold text-ink tracking-tight mb-1">{tip.title}</h3>
                                <p className="text-sm text-ink-muted leading-relaxed">{tip.content}</p>
                            </div>
                        ))}
                    </div>
                )}
            </section>

            {/* Footer Note */}
            <div className="pt-2">
                <p className="text-xs text-ink-muted leading-relaxed">
                    Got a travel or budgeting habit that saved your trip?{' '}
                    <a
                        href="mailto:support@travelcfo.app"
                        className="inline-flex items-center min-h-[44px] text-primary-ink font-semibold underline underline-offset-2"
                    >
                        Send it our way.
                    </a>
                </p>
            </div>

            <ProTipsPlanModal
                isOpen={isPlanModalOpen}
                onClose={() => setIsPlanModalOpen(false)}
                quota={quota}
            />
        </div>
    );
};

export default ProTips;
