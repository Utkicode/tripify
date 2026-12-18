import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ArrowRight, Plus, LocateFixed, X, Loader2, Sparkles } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';
import { getCurrencySymbol } from '../utils/currency';
import { EMPTY_STATE_MESSAGES } from './dashboard/SmartExamples';

import NBAWidget from './dashboard/NBAWidget';
import InsightCard from './dashboard/InsightCard';
import TripStoryCard from './dashboard/TripStoryCard';
import SmartTipWidget from './dashboard/SmartTipWidget';
import WeatherIcon from './ui/WeatherIcon';
import { calculateGlobalStats, calculateTripStats } from '../utils/analytics';
import { partitionTrips } from '../utils/tripStatus';
import {
    getSavedHomeLocation,
    saveHomeLocation,
    clearHomeLocation,
    requestBrowserLocation,
    geocodeLocation,
    fetchCurrentWeather,
    fetchTripWeather,
    buildWeatherProTip,
    getUvRisk
} from '../services/weatherService';
import {
    FREE_DAILY_AI_LIMIT,
    fetchPersonalizedProTips,
    getQuotaStatus
} from '../services/proTipsService';

import { DashboardSkeleton } from './common/LoadingSkeleton';

const Dashboard = ({ tripsList, setCurrentTripId, createNewTrip, setCurrentView, setTargetTab, isLoading }) => {
    const { profile, user, updateProfile } = useProfile();

    const currencyCode = profile?.behavior?.defaultCurrency || 'INR';
    const currencySymbol = getCurrencySymbol(currencyCode);
    const displayName = profile?.identity?.displayName || user?.displayName || 'Traveler';
    const firstName = displayName.split(' ')[0];

    const [homeLocation, setHomeLocation] = useState(() => getSavedHomeLocation());
    const [localWeather, setLocalWeather] = useState(null);
    const [localWeatherLoading, setLocalWeatherLoading] = useState(false);
    const [upcomingTripWeather, setUpcomingTripWeather] = useState(null);
    const [showLocationPicker, setShowLocationPicker] = useState(false);
    const [cityInput, setCityInput] = useState('');
    const [locationBusy, setLocationBusy] = useState(false);
    const [locationError, setLocationError] = useState('');
    const [aiProTipsData, setAiProTipsData] = useState(null);
    const [aiTipLoading, setAiTipLoading] = useState(false);
    const [proTipsQuota, setProTipsQuota] = useState(() => getQuotaStatus(profile, user?.uid));

    const { totalBudget, totalSpent } = React.useMemo(() => calculateGlobalStats(tripsList), [tripsList]);

    const processedTripsList = React.useMemo(() => {
        return tripsList.map(trip => {
            const baseName = trip.tripName || trip.destination || 'Untitled Trip';
            if (baseName === 'Untitled Trip' || baseName === 'New Trip') return trip;

            const duplicates = tripsList.filter(t => {
                const tName = t.tripName || t.destination || 'Untitled Trip';
                return tName.toLowerCase() === baseName.toLowerCase();
            });

            if (duplicates.length > 1) {
                const dateTag = trip.startDate
                    ? new Date(trip.startDate).toLocaleDateString('en-US', { month: 'short', year: 'numeric' })
                    : 'Draft';
                return {
                    ...trip,
                    tripName: trip.tripName ? `${trip.tripName} (${dateTag})` : trip.tripName,
                    destination: trip.destination ? `${trip.destination} (${dateTag})` : trip.destination
                };
            }
            return trip;
        });
    }, [tripsList]);

    const enrichedTrips = React.useMemo(() => {
        return processedTripsList.map(trip => {
            const stats = calculateTripStats(trip);
            return { ...trip, ...stats, totalCost: stats.spent };
        });
    }, [processedTripsList]);

    const nextWeatherTrip = useMemo(() => {
        const candidates = processedTripsList
            .filter(t => !t.isArchived && !t.isCompleted && t.destination)
            .sort((a, b) => (a.startDate || '9999-12-31').localeCompare(b.startDate || '9999-12-31'));
        return candidates[0] || null;
    }, [processedTripsList]);

    useEffect(() => {
        let active = true;
        if (!homeLocation) {
            setLocalWeather(null);
            setLocalWeatherLoading(false);
            return;
        }
        setLocalWeatherLoading(true);
        fetchCurrentWeather(homeLocation.lat, homeLocation.lon)
            .then(data => {
                if (active) setLocalWeather(data || null);
            })
            .catch((err) => {
                console.warn('Local weather fetch failed:', err);
            })
            .finally(() => {
                if (active) setLocalWeatherLoading(false);
            });
        return () => { active = false; };
    }, [homeLocation]);

    useEffect(() => {
        let active = true;
        if (!nextWeatherTrip?.destination) {
            setUpcomingTripWeather(null);
            return;
        }
        fetchTripWeather({
            destination: nextWeatherTrip.destination,
            startDate: nextWeatherTrip.startDate,
            endDate: nextWeatherTrip.endDate
        })
            .then(data => {
                if (active) setUpcomingTripWeather(data);
            })
            .catch(() => {
                if (active) setUpcomingTripWeather(null);
            });
        return () => { active = false; };
    }, [nextWeatherTrip?.id, nextWeatherTrip?.destination, nextWeatherTrip?.startDate, nextWeatherTrip?.endDate]);

    const weatherTip = useMemo(() => buildWeatherProTip({
        trip: nextWeatherTrip,
        tripWeather: upcomingTripWeather,
        localWeather
    }), [nextWeatherTrip, upcomingTripWeather, localWeather]);

    useEffect(() => {
        if (user?.uid) {
            setProTipsQuota(getQuotaStatus(profile, user.uid));
        }
    }, [profile, user?.uid]);

    const activeTripsForTips = useMemo(
        () => enrichedTrips.filter(t => !t.isArchived && !t.isCompleted),
        [enrichedTrips]
    );

    const loadDashboardProTip = useCallback(async ({ forceRefresh = false } = {}) => {
        if (!user?.uid || isLoading) return;
        setAiTipLoading(true);
        try {
            const result = await fetchPersonalizedProTips({
                userId: user.uid,
                profile,
                updateProfile,
                tripsList: activeTripsForTips,
                selectedTripId: 'all',
                tripWeather: upcomingTripWeather,
                localWeather,
                forceRefresh
            });
            setAiProTipsData(result.data);
            setProTipsQuota(result.quota);
        } finally {
            setAiTipLoading(false);
        }
    }, [user?.uid, isLoading, profile, updateProfile, activeTripsForTips, upcomingTripWeather, localWeather]);

    useEffect(() => {
        if (!user?.uid || isLoading) return;
        const timer = setTimeout(() => {
            loadDashboardProTip({ forceRefresh: false });
        }, 650);
        return () => clearTimeout(timer);
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [
        user?.uid,
        isLoading,
        activeTripsForTips.length,
        nextWeatherTrip?.id,
        profile?.preferences?.travelPace,
        profile?.preferences?.transportPreference,
        profile?.preferences?.dayStartTime,
        profile?.behavior?.dailyBudgetSoftLimit
    ]);

    const handleUseBrowserLocation = async () => {
        setLocationBusy(true);
        setLocationError('');
        try {
            const loc = await requestBrowserLocation();
            const weather = await fetchCurrentWeather(loc.lat, loc.lon);
            const saved = saveHomeLocation(loc);
            setHomeLocation(saved);
            if (weather) setLocalWeather(weather);
            setShowLocationPicker(false);
        } catch (err) {
            setLocationError(err?.message || 'Could not detect location. Enter a city instead.');
        } finally {
            setLocationBusy(false);
        }
    };

    const handleSaveCityLocation = async (e) => {
        e.preventDefault();
        if (!cityInput.trim()) return;
        setLocationBusy(true);
        setLocationError('');
        try {
            const geo = await geocodeLocation(cityInput);
            if (!geo) {
                setLocationError('City not found. Try adding country or state.');
                return;
            }
            const weather = await fetchCurrentWeather(geo.lat, geo.lon);
            const saved = saveHomeLocation(geo);
            setHomeLocation(saved);
            if (weather) setLocalWeather(weather);
            setCityInput('');
            setShowLocationPicker(false);
        } catch (err) {
            setLocationError(err?.message || 'Could not fetch weather for that city right now.');
        } finally {
            setLocationBusy(false);
        }
    };

    const handleClearHomeLocation = () => {
        clearHomeLocation();
        setHomeLocation(null);
        setLocalWeather(null);
        setShowLocationPicker(false);
    };

    if (isLoading) return <DashboardSkeleton />;

    const totalTrips = processedTripsList.length;

    const { active: activeBucket, upcoming: upcomingBucket, completed: completedBucket } = partitionTrips(processedTripsList);
    const upcomingTrips = [...activeBucket, ...upcomingBucket, ...completedBucket].slice(0, 3);

    const activeHeroTrip = enrichedTrips.find(t => !t.isArchived && !t.isCompleted) || enrichedTrips[0] || null;
    const heroBudget = activeHeroTrip ? (activeHeroTrip.budget || totalBudget) : totalBudget;
    const heroSpent = activeHeroTrip ? (activeHeroTrip.spent || 0) : totalSpent;
    const heroRemaining = heroBudget > 0 ? heroBudget - heroSpent : null;

    const handleNBAAction = (action) => {
        if (action.action === 'create_trip') {
            createNewTrip();
        } else if (action.id && action.id.startsWith('add_dest_')) {
            createNewTrip(action.tripId);
        } else if (action.tripId) {
            setCurrentTripId(action.tripId);
            if (action.action === 'view_trip_expenses') setTargetTab('expenses');
            if (action.action === 'view_trip_itinerary') setTargetTab('itinerary');
        }
    };

    const handleTipAction = (action, overrideTripId = null) => {
        const fallbackActive = activeTripsForTips[0] || null;
        const tripId = overrideTripId || fallbackActive?.id;
        if (!tripId) {
            createNewTrip();
            return;
        }
        let tab = 'itinerary';

        switch (action) {
            case 'view_expenses': tab = 'expenses'; break;
            case 'view_files': tab = 'files'; break;
            case 'open_checklist': tab = 'itinerary'; break;
            case 'view_itinerary': tab = 'itinerary'; break;
            default: return;
        }

        setTargetTab(tab);
        setCurrentTripId(tripId);
    };

    const formatMoney = (amount) => {
        return `${currencySymbol}${(amount || 0).toLocaleString()}`;
    };

    const greeting = (() => {
        const hours = new Date().getHours();
        if (hours < 5 || hours >= 22) return 'Good Night';
        if (hours < 12) return 'Good Morning';
        if (hours < 18) return 'Good Afternoon';
        return 'Good Evening';
    })();

    const localUvRisk = localWeather?.uvIndex !== null && localWeather?.uvIndex !== undefined
        ? getUvRisk(localWeather.uvIndex)
        : null;

    return (
        <div className="space-y-6 pb-8 overflow-x-hidden text-left">
            {/* 1. Left-aligned Header */}
            <header className="space-y-2.5">
                <div className="flex items-end justify-between gap-3">
                    <div className="text-left min-w-0">
                        <div className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-0.5 flex items-center flex-wrap gap-x-1.5 gap-y-0.5 tabular-nums">
                            <span>{greeting}</span>
                            {localWeather ? (
                                <>
                                    <span>·</span>
                                    <button
                                        type="button"
                                        onClick={() => setShowLocationPicker(v => !v)}
                                        title={`${homeLocation?.label || 'Local'} · ${localWeather.label}${localWeather.isDay && localWeather.uvIndex !== null ? ` · UV ${localWeather.uvIndex}` : ''}. Click to change location.`}
                                        className="inline-flex items-center gap-1 text-ink hover:text-primary-ink transition-colors"
                                    >
                                        <WeatherIcon kind={localWeather.kind} size={12} strokeWidth={1.75} className="text-primary-ink" />
                                        <span>{localWeather.temperature}°C</span>
                                        {localWeather.isDay && localWeather.uvIndex !== null && (
                                            <span className={localUvRisk?.isHigh ? 'text-gold-ink font-semibold' : 'text-ink-muted'}>
                                                · UV {localWeather.uvIndex}
                                            </span>
                                        )}
                                    </button>
                                </>
                            ) : localWeatherLoading ? (
                                <>
                                    <span>·</span>
                                    <span className="text-ink-muted">Loading weather…</span>
                                </>
                            ) : (
                                <>
                                    <span>·</span>
                                    <button
                                        type="button"
                                        onClick={() => setShowLocationPicker(v => !v)}
                                        className="text-primary-ink hover:underline font-semibold"
                                    >
                                        {homeLocation ? `${homeLocation.label} · Retry weather` : '+ Local Weather'}
                                    </button>
                                </>
                            )}
                        </div>
                        <h1 className="text-2xl font-bold text-ink tracking-tight leading-tight truncate">
                            Hello, {firstName}.
                        </h1>
                    </div>

                    <button
                        onClick={createNewTrip}
                        className="btn-primary min-h-11 px-4 py-2.5 rounded-lg flex items-center gap-1.5 shrink-0 text-sm"
                    >
                        <Plus size={16} strokeWidth={1.75} />
                        <span>New Trip</span>
                    </button>
                </div>

                {showLocationPicker && (
                    <div className="bg-surface border border-line rounded-xl p-3 space-y-2.5 text-left">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted">
                                {homeLocation ? `Local Weather · ${homeLocation.label}` : 'Set Local Weather'}
                            </p>
                            <button
                                type="button"
                                onClick={() => { setShowLocationPicker(false); setLocationError(''); }}
                                className="text-ink-muted hover:text-ink p-1"
                                aria-label="Close location picker"
                            >
                                <X size={14} strokeWidth={1.75} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveCityLocation} className="flex items-center gap-2">
                            <input
                                type="text"
                                value={cityInput}
                                onChange={(e) => setCityInput(e.target.value)}
                                placeholder="Enter city (e.g. Bengaluru)"
                                className="flex-1 min-w-0 px-3 py-2 bg-app border border-line rounded-lg text-xs text-ink placeholder:text-ink-muted focus:outline-none focus:border-primary"
                            />
                            <button
                                type="submit"
                                disabled={locationBusy || !cityInput.trim()}
                                className="min-h-9 px-3 py-1.5 rounded-lg bg-primary text-white text-xs font-semibold disabled:opacity-50 shrink-0"
                            >
                                {locationBusy ? <Loader2 size={14} className="animate-spin" /> : 'Save'}
                            </button>
                        </form>

                        <div className="flex items-center justify-between gap-2 flex-wrap">
                            <button
                                type="button"
                                onClick={handleUseBrowserLocation}
                                disabled={locationBusy}
                                className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary-ink hover:underline disabled:opacity-50"
                            >
                                <LocateFixed size={13} strokeWidth={1.75} />
                                <span>Use current location</span>
                            </button>
                            {homeLocation && (
                                <button
                                    type="button"
                                    onClick={handleClearHomeLocation}
                                    className="text-xs font-medium text-ink-muted hover:text-danger-ink"
                                >
                                    Clear
                                </button>
                            )}
                        </div>

                        {locationError && (
                            <p className="text-xs text-danger-ink">{locationError}</p>
                        )}
                    </div>
                )}
            </header>

            {/* 2. Single Hero Summary Card (bg-surface ONLY for this summary card) */}
            <section aria-label="Active trip budget summary" className="bg-surface border border-line rounded-2xl p-4 text-left">
                <div className="flex items-start justify-between gap-3 pb-4 border-b border-line">
                    <div className="text-left min-w-0">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1 truncate">
                            {activeHeroTrip ? `Active Trip · ${activeHeroTrip.tripName || activeHeroTrip.destination || 'Untitled'}` : 'Total Budget Overview'}
                        </p>
                        <p className="text-3xl font-bold text-ink tabular-nums tracking-tight leading-none">
                            {formatMoney(heroSpent)}
                        </p>
                        <p className="text-xs text-ink-muted mt-1.5 tabular-nums">
                            {heroBudget > 0 ? (
                                <>
                                    of {formatMoney(heroBudget)} budgeted
                                    {heroRemaining !== null && (
                                        <span className={heroRemaining >= 0 ? ' text-primary-ink font-medium' : ' text-danger-ink font-medium'}>
                                            {' '}· {heroRemaining >= 0 ? `${formatMoney(heroRemaining)} left` : `${formatMoney(Math.abs(heroRemaining))} over`}
                                        </span>
                                    )}
                                </>
                            ) : (
                                'No budget limit set yet'
                            )}
                        </p>
                    </div>

                    {activeHeroTrip && (
                        <button
                            onClick={() => { setTargetTab('expenses'); setCurrentTripId(activeHeroTrip.id); }}
                            className="min-h-11 px-3 py-2 rounded-lg bg-surface-soft border border-line text-xs font-semibold text-ink hover:border-primary inline-flex items-center gap-1 shrink-0"
                        >
                            Wallet <ArrowRight size={13} strokeWidth={1.75} />
                        </button>
                    )}
                </div>

                {/* Divider-separated metric strip */}
                <div className="pt-3 divide-y divide-line">
                    <InsightCard
                        label="Active Trips"
                        value={totalTrips}
                        subtext="Planned adventures"
                        trend="up"
                        trendLabel="+1"
                    />
                    <InsightCard
                        label="Total Budget"
                        value={formatMoney(totalBudget)}
                        subtext="Across all trips"
                    />
                    <InsightCard
                        label="Actual Spent"
                        value={formatMoney(totalSpent)}
                        subtext="Recorded spend"
                        trend={totalSpent > totalBudget ? 'down' : 'up'}
                        trendLabel={totalSpent > totalBudget ? 'Over Budget' : 'Under Budget'}
                    />
                </div>
            </section>

            {/* 3. Flat Recommendations & Pro Tips Section */}
            <section className="border-t border-line">
                <NBAWidget
                    trips={enrichedTrips}
                    user={user}
                    onActionClick={handleNBAAction}
                />
                <div className="pt-4 pb-1 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                        <Sparkles size={14} className="text-gold-ink shrink-0" />
                        <h2 className="text-sm font-bold text-ink tracking-tight truncate">
                            Pro Tips &amp; Tip of the Day
                        </h2>
                        {!proTipsQuota?.isPro && (
                            <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-surface-soft border border-line text-ink-muted tabular-nums shrink-0">
                                {proTipsQuota?.remaining ?? FREE_DAILY_AI_LIMIT}/{FREE_DAILY_AI_LIMIT} AI
                            </span>
                        )}
                    </div>
                    <button
                        type="button"
                        onClick={() => setCurrentView('protips')}
                        className="min-h-9 px-2 font-semibold text-primary-ink hover:underline inline-flex items-center gap-1 text-xs shrink-0"
                    >
                        <span>All Pro Tips</span>
                        <ArrowRight size={13} strokeWidth={1.75} />
                    </button>
                </div>
                <SmartTipWidget
                    onViewTip={(action, tipTripId) => handleTipAction(action, tipTripId || nextWeatherTrip?.id)}
                    weatherTip={weatherTip}
                    aiTipOfTheDay={aiProTipsData?.tipOfTheDay || null}
                    aiTipLoading={aiTipLoading}
                    aiSource={aiProTipsData?.source || null}
                    quota={proTipsQuota}
                    onRefreshAiTip={() => loadDashboardProTip({ forceRefresh: true })}
                    onOpenProTips={() => setCurrentView('protips')}
                />
            </section>

            {/* 4. Full-Bleed Trips List (1px bottom borders) */}
            <section className="space-y-2">
                <div className="flex justify-between items-center">
                    <div className="text-left">
                        <h2 className="text-base font-bold text-ink tracking-tight">
                            Your Adventures
                        </h2>
                        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted tabular-nums">
                            {activeBucket.length} active · {upcomingBucket.length} upcoming · {completedBucket.length} completed
                        </p>
                    </div>
                    {tripsList.length > 0 && (
                        <button
                            onClick={() => setCurrentView('trips')}
                            className="min-h-11 px-2 font-semibold text-primary-ink hover:underline inline-flex items-center gap-1 text-xs shrink-0"
                        >
                            View All <ArrowRight size={14} strokeWidth={1.75} />
                        </button>
                    )}
                </div>

                {upcomingTrips.length === 0 ? (
                    <div className="border-y border-line py-6 text-left">
                        <p className="text-[11px] font-medium uppercase tracking-wider text-ink-muted mb-1">
                            No Trips Planned
                        </p>
                        <h3 className="text-base font-bold text-ink mb-1">
                            {EMPTY_STATE_MESSAGES.no_trips.headline}
                        </h3>
                        <p className="text-ink-muted mb-4 leading-relaxed text-sm">
                            {EMPTY_STATE_MESSAGES.no_trips.subhead}
                        </p>
                        <button
                            onClick={createNewTrip}
                            className="btn-primary min-h-11 px-5 py-2.5 rounded-lg text-sm"
                        >
                            {EMPTY_STATE_MESSAGES.no_trips.cta}
                        </button>
                    </div>
                ) : (
                    <div className="border-y border-line">
                        {upcomingTrips.map(trip => (
                            <TripStoryCard
                                key={trip.id}
                                trip={trip}
                                onClick={setCurrentTripId}
                            />
                        ))}
                    </div>
                )}
            </section>
        </div>
    );
};

export default Dashboard;
