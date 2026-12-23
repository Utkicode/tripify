import React, { useState, useEffect, useMemo, useCallback } from 'react';
import { ArrowRight, Plus, LocateFixed, X, Loader2, Sparkles } from 'lucide-react';
import { useProfile } from '../context/ProfileContext';
import { getCurrencySymbol } from '../utils/currency';
import { EMPTY_STATE_MESSAGES } from './dashboard/SmartExamples';

import NBAWidget from './dashboard/NBAWidget';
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

    const { totalBudget, totalSpent } = useMemo(() => calculateGlobalStats(tripsList), [tripsList]);

    const processedTripsList = useMemo(() => {
        return tripsList.map((trip) => {
            const baseName = trip.tripName || trip.destination || 'Untitled Trip';
            if (baseName === 'Untitled Trip' || baseName === 'New Trip') return trip;

            const duplicates = tripsList.filter((t) => {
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

    const enrichedTrips = useMemo(() => {
        return processedTripsList.map((trip) => {
            const stats = calculateTripStats(trip);
            return { ...trip, ...stats, totalCost: stats.spent };
        });
    }, [processedTripsList]);

    const nextWeatherTrip = useMemo(() => {
        const candidates = processedTripsList
            .filter((t) => !t.isArchived && !t.isCompleted && t.destination)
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
            .then((data) => {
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
            .then((data) => {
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
        () => enrichedTrips.filter((t) => !t.isArchived && !t.isCompleted),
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

    const activeHeroTrip = enrichedTrips.find((t) => !t.isArchived && !t.isCompleted) || enrichedTrips[0] || null;
    const heroBudget = activeHeroTrip ? (activeHeroTrip.budget || totalBudget) : totalBudget;
    const heroSpent = activeHeroTrip ? (activeHeroTrip.spent || 0) : totalSpent;
    const heroRemaining = heroBudget > 0 ? heroBudget - heroSpent : null;
    const heroPct = heroBudget > 0 ? Math.min(100, Math.round((heroSpent / heroBudget) * 100)) : 0;
    const heroOver = heroRemaining !== null && heroRemaining < 0;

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

    const formatMoney = (amount) => `${currencySymbol}${(amount || 0).toLocaleString()}`;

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
        <div className="space-y-6 pb-4 overflow-x-hidden text-left">
            {/* Greeting & Weather Header */}
            <header className="space-y-3">
                <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3">
                    <div className="text-left min-w-0 space-y-1.5">
                        <div className="flex items-center flex-wrap gap-2 text-xs">
                            {localWeather ? (
                                <button
                                    type="button"
                                    onClick={() => setShowLocationPicker((v) => !v)}
                                    title={`${homeLocation?.label || 'Local'} · ${localWeather.label}${localWeather.isDay && localWeather.uvIndex !== null ? ` · UV ${localWeather.uvIndex}` : ''}. Click to change location.`}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-line text-ink font-medium hover:border-line-strong transition-colors tabular-nums"
                                >
                                    <WeatherIcon kind={localWeather.kind} size={13} strokeWidth={1.85} className="text-primary-ink" />
                                    <span>{localWeather.temperature}°C</span>
                                    {homeLocation?.label && (
                                        <span className="text-ink-muted">· {homeLocation.label}</span>
                                    )}
                                    {localWeather.isDay && localWeather.uvIndex !== null && (
                                        <span className={localUvRisk?.isHigh ? 'text-gold-ink font-semibold' : 'text-ink-muted'}>
                                            · UV {localWeather.uvIndex}
                                        </span>
                                    )}
                                </button>
                            ) : localWeatherLoading ? (
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-surface border border-line text-ink-muted text-[11px]">
                                    Loading weather…
                                </span>
                            ) : (
                                <button
                                    type="button"
                                    onClick={() => setShowLocationPicker((v) => !v)}
                                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-primary-soft text-primary-ink text-[11px] font-semibold hover:opacity-90 transition-opacity"
                                >
                                    {homeLocation ? `${homeLocation.label} · Retry weather` : '+ Local Weather'}
                                </button>
                            )}
                            <span className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                {greeting}
                            </span>
                        </div>
                        <h1 className="text-2xl sm:text-3xl font-bold text-ink tracking-tight leading-tight truncate">
                            Hello, {firstName}.
                        </h1>
                    </div>

                    <button
                        type="button"
                        onClick={createNewTrip}
                        className="btn-primary min-h-11 px-5 text-sm shrink-0 self-start sm:self-auto"
                    >
                        <Plus size={16} strokeWidth={2} />
                        <span>New Trip</span>
                    </button>
                </div>

                {showLocationPicker && (
                    <div className="bg-surface border border-line rounded-2xl p-4 space-y-3 max-w-md text-left">
                        <div className="flex items-center justify-between gap-2">
                            <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted">
                                {homeLocation ? `Local Weather · ${homeLocation.label}` : 'Set Local Weather City'}
                            </p>
                            <button
                                type="button"
                                onClick={() => { setShowLocationPicker(false); setLocationError(''); }}
                                className="text-ink-muted hover:text-ink p-1 rounded-full"
                                aria-label="Close location picker"
                            >
                                <X size={15} strokeWidth={1.75} />
                            </button>
                        </div>

                        <form onSubmit={handleSaveCityLocation} className="flex items-center gap-2">
                            <input
                                type="text"
                                value={cityInput}
                                onChange={(e) => setCityInput(e.target.value)}
                                placeholder="Enter city (e.g. Bengaluru)"
                                className="input-field min-h-10 py-2 text-xs flex-1 min-w-0"
                            />
                            <button
                                type="submit"
                                disabled={locationBusy || !cityInput.trim()}
                                className="btn-primary min-h-10 px-4 py-2 text-xs shrink-0"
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
                                <LocateFixed size={13} strokeWidth={1.85} />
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

            {/* Main Responsive 12-Col Layout (8/4 on Desktop, stacked on Mobile) */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                {/* Left Column: Hero Budget Card + Your Adventures */}
                <div className="lg:col-span-8 space-y-6 min-w-0">
                    {/* Active Trip Budget Hero Card */}
                    <section aria-label="Active trip budget summary" className="bg-surface border border-line rounded-2xl p-5 sm:p-6 space-y-5">
                        <div className="flex items-start justify-between gap-3">
                            <div className="text-left min-w-0">
                                <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1 truncate">
                                    {activeHeroTrip ? `Active Trip · ${activeHeroTrip.tripName || activeHeroTrip.destination || 'Untitled'}` : 'Total Budget Overview'}
                                </p>
                                <div className="flex items-baseline flex-wrap gap-2.5">
                                    <p className="text-3xl sm:text-4xl font-mono font-bold text-ink tabular-nums tracking-tight leading-none">
                                        {formatMoney(heroSpent)}
                                    </p>
                                    {heroBudget > 0 && (
                                        <span className="text-xs font-mono text-ink-muted tabular-nums">
                                            of {formatMoney(heroBudget)}
                                        </span>
                                    )}
                                </div>
                            </div>

                            {activeHeroTrip && (
                                <button
                                    type="button"
                                    onClick={() => { setTargetTab('expenses'); setCurrentTripId(activeHeroTrip.id); }}
                                    className="btn-secondary min-h-10 px-4 py-2 text-xs shrink-0"
                                >
                                    <span>Wallet</span>
                                    <ArrowRight size={13} strokeWidth={2} />
                                </button>
                            )}
                        </div>

                        {heroBudget > 0 ? (
                            <div className="space-y-2">
                                <div className="flex items-center justify-between gap-2 text-xs">
                                    <span className="font-mono font-semibold text-ink-muted tabular-nums">
                                        {heroPct}% of budget used
                                    </span>
                                    {heroRemaining !== null && (
                                        <span
                                            className={`px-2.5 py-0.5 rounded-full text-[11px] font-mono font-semibold tabular-nums ${
                                                heroOver
                                                    ? 'bg-danger-soft text-danger-ink'
                                                    : 'bg-secondary-soft text-secondary-ink'
                                            }`}
                                        >
                                            {heroOver
                                                ? `${formatMoney(Math.abs(heroRemaining))} over`
                                                : `${formatMoney(heroRemaining)} left`}
                                        </span>
                                    )}
                                </div>
                                <div className="w-full h-2.5 bg-surface-muted rounded-full overflow-hidden">
                                    <div
                                        className={`h-full rounded-full transition-all duration-300 ${heroOver ? 'bg-danger' : 'bg-primary'}`}
                                        style={{ width: `${heroPct}%` }}
                                    />
                                </div>
                            </div>
                        ) : (
                            <p className="text-xs text-ink-muted">No budget limit set yet.</p>
                        )}

                        {/* 3-Column KPI Strip */}
                        <div className="grid grid-cols-3 gap-3 pt-4 border-t border-line">
                            <div className="space-y-0.5">
                                <p className="text-[11px] font-medium text-ink-muted">Active Trips</p>
                                <p className="text-lg sm:text-xl font-mono font-bold text-ink tabular-nums">{totalTrips}</p>
                                <p className="text-[11px] text-secondary font-medium hidden sm:block">Planned adventures</p>
                            </div>
                            <div className="border-l border-line pl-3 space-y-0.5">
                                <p className="text-[11px] font-medium text-ink-muted">Total Budget</p>
                                <p className="text-lg sm:text-xl font-mono font-bold text-ink tabular-nums truncate">{formatMoney(totalBudget)}</p>
                                <p className="text-[11px] text-ink-muted hidden sm:block">Across all trips</p>
                            </div>
                            <div className="border-l border-line pl-3 space-y-0.5">
                                <p className="text-[11px] font-medium text-ink-muted">Actual Spent</p>
                                <p className={`text-lg sm:text-xl font-mono font-bold tabular-nums truncate ${totalSpent > totalBudget && totalBudget > 0 ? 'text-danger-ink' : 'text-ink'}`}>
                                    {formatMoney(totalSpent)}
                                </p>
                                <p className={`text-[11px] font-semibold hidden sm:block ${totalSpent > totalBudget && totalBudget > 0 ? 'text-danger-ink' : 'text-secondary'}`}>
                                    {totalSpent > totalBudget && totalBudget > 0 ? 'Over Budget' : 'Under Budget'}
                                </p>
                            </div>
                        </div>
                    </section>

                    {/* Your Adventures */}
                    <section className="space-y-3">
                        <div className="flex justify-between items-center gap-2">
                            <div className="text-left min-w-0">
                                <h2 className="text-base sm:text-lg font-bold text-ink tracking-tight">
                                    Your Adventures
                                </h2>
                                <p className="text-[11px] font-mono font-medium uppercase tracking-wider text-ink-muted tabular-nums">
                                    {activeBucket.length} active · {upcomingBucket.length} upcoming · {completedBucket.length} completed
                                </p>
                            </div>
                            {tripsList.length > 0 && (
                                <button
                                    type="button"
                                    onClick={() => setCurrentView('trips')}
                                    className="min-h-10 px-3 rounded-full font-semibold text-primary-ink hover:bg-primary-soft inline-flex items-center gap-1 text-xs shrink-0 transition-colors"
                                >
                                    <span>View All</span>
                                    <ArrowRight size={14} strokeWidth={2} />
                                </button>
                            )}
                        </div>

                        {upcomingTrips.length === 0 ? (
                            <div className="bg-surface border border-dashed border-line rounded-2xl p-6 text-left space-y-3">
                                <div>
                                    <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-muted mb-1">
                                        No Trips Planned
                                    </p>
                                    <h3 className="text-base font-bold text-ink">
                                        {EMPTY_STATE_MESSAGES.no_trips.headline}
                                    </h3>
                                    <p className="text-ink-muted mt-1 leading-relaxed text-sm">
                                        {EMPTY_STATE_MESSAGES.no_trips.subhead}
                                    </p>
                                </div>
                                <button
                                    type="button"
                                    onClick={createNewTrip}
                                    className="btn-primary min-h-11 px-5 text-sm"
                                >
                                    {EMPTY_STATE_MESSAGES.no_trips.cta}
                                </button>
                            </div>
                        ) : (
                            <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                                {upcomingTrips.map((trip) => (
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

                {/* Right Column: NBA Card + Tip of the Day */}
                <aside className="lg:col-span-4 space-y-4 min-w-0">
                    <NBAWidget
                        trips={enrichedTrips}
                        user={user}
                        onActionClick={handleNBAAction}
                    />

                    <div className="bg-surface border border-line rounded-2xl p-4 sm:p-5 space-y-3">
                        <div className="flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2 min-w-0">
                                <Sparkles size={15} className="text-gold-ink shrink-0" />
                                <h2 className="text-sm font-bold text-ink tracking-tight truncate">
                                    Tip of the Day
                                </h2>
                                {!proTipsQuota?.isPro && (
                                    <span className="text-[10px] font-mono font-semibold px-2 py-0.5 rounded-full bg-surface-soft border border-line text-ink-muted tabular-nums shrink-0">
                                        {proTipsQuota?.remaining ?? FREE_DAILY_AI_LIMIT}/{FREE_DAILY_AI_LIMIT} AI
                                    </span>
                                )}
                            </div>
                            <button
                                type="button"
                                onClick={() => setCurrentView('protips')}
                                className="text-xs font-semibold text-primary-ink hover:underline inline-flex items-center gap-0.5 shrink-0"
                            >
                                <span>All</span>
                                <ArrowRight size={12} strokeWidth={2} />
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
                    </div>
                </aside>
            </div>
        </div>
    );
};

export default Dashboard;
